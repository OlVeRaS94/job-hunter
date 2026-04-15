// app.js — Controlador principal de la aplicación

const App = (() => {
  let config = {}
  let currentView = 'ofertas'
  let syncRunning = false

  // ─── Init ──────────────────────────────────────────────────
  async function init() {
    try {
      config = await window.electron.getConfig()
      const dbPath = await window.electron.getDbPath()
      window._dbPath = dbPath
    } catch (e) {
      config = getDefaultConfig()
    }

    // Render all views safely
    const container = document.getElementById('views-container')
    const safeRender = (fn, name) => {
      try { return fn() } catch(e) { console.error(`Error rendering ${name}:`, e); return `<div class="view" id="view-${name}"><div style="padding:20px;color:red">Error cargando ${name}: ${e.message}</div></div>` }
    }

    container.innerHTML =
      safeRender(() => Views.Ofertas.render(), 'ofertas') +
      safeRender(() => Views.Kanban.render(), 'kanban') +
      safeRender(() => Views.CV.render(), 'cv') +
      safeRender(() => Views.Stats.render(), 'stats') +
      safeRender(() => Views.Config.render(), 'config')

    // Init each view safely
    const safeInit = (fn, name) => { try { fn() } catch(e) { console.error(`Error init ${name}:`, e) } }
    safeInit(() => Views.Ofertas.init(), 'ofertas')
    safeInit(() => Views.Kanban.init(), 'kanban')
    safeInit(() => Views.CV.init(), 'cv')
    safeInit(() => Views.Stats.init(), 'stats')
    safeInit(() => Views.Config.init(config), 'config')

    // Navigate to default
    navigate('ofertas')

    // Auto-sync on start
    setTimeout(() => sync(), 800)

    // Listen for main process sync trigger
    if (window.electron?.onTriggerSync) {
      window.electron.onTriggerSync(() => sync())
    }
  }

  // ─── Navigation ───────────────────────────────────────────
  function navigate(viewName) {
    currentView = viewName
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'))
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'))

    const view = document.getElementById(`view-${viewName}`)
    if (view) view.classList.add('active')

    const navItem = document.querySelector(`[data-view="${viewName}"]`)
    if (navItem) navItem.classList.add('active')

    // Refresh view data
    if (viewName === 'kanban') Views.Kanban.refresh()
    if (viewName === 'stats') Views.Stats.refresh()
  }

  // ─── Sync ─────────────────────────────────────────────────
  async function sync() {
    if (syncRunning) return
    syncRunning = true

    const btn = document.getElementById('sync-btn')
    const status = document.getElementById('sync-status')
    if (btn) btn.style.animation = 'spin 0.8s linear infinite'
    if (status) status.textContent = 'Sincronizando...'

    try {
      let found = []

      // Try real scraping first
      if (window.Scraper) {
        try {
          found = await window.Scraper.scrapeAll(config, ({ done, total, source }) => {
            if (status) status.textContent = `Scrapeando ${source} (${done}/${total})...`
          })
        } catch (e) {
          console.warn('[sync] scrape failed, using demo data')
        }
      }

      // Fallback to demo data
      if (found.length === 0 && window.Scraper) {
        found = window.Scraper.getDemoOfertas()
      }

      // Save to DB
      let saved = 0
      if (window.DB && found.length > 0) {
        found.forEach(o => {
          const res = window.DB.Ofertas.insert(o)
          if (res?.changes > 0) saved++
        })
      }

      // Update UI
      const newCount = found.length
      const badge = document.getElementById('new-offers-badge')
      const navBadge = document.getElementById('nav-badge-ofertas')

      if (newCount > 0) {
        if (badge) { badge.style.display = 'inline-flex'; badge.textContent = `${newCount} nuevas` }
        if (navBadge) navBadge.textContent = newCount

        // Refresh offers list if on that view
        if (currentView === 'ofertas') Views.Ofertas.loadOfertas(found)

        // Windows notification
        if (config.notifications?.nuevasOfertas && window.electron) {
          window.electron.showNotification({
            title: 'JobHunter — Nuevas ofertas',
            body: `${newCount} ofertas nuevas encontradas`
          })
        }
        toast(`${newCount} ofertas encontradas`, 'success')
      } else {
        toast('Sin nuevas ofertas', 'info')
      }

    } catch (e) {
      toast('Error al sincronizar', 'error')
      console.error('[sync]', e)
    }

    if (btn) btn.style.animation = ''
    if (status) status.textContent = `Última sync: ${new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}`
    syncRunning = false
  }

  // ─── Toast ────────────────────────────────────────────────
  function toast(msg, type = 'info', duration = 3000) {
    const container = document.getElementById('toast-container')
    const el = document.createElement('div')
    el.className = `toast ${type}`
    el.textContent = msg
    container.appendChild(el)
    setTimeout(() => el.remove(), duration)
  }

  // ─── Modal ────────────────────────────────────────────────
  function openModal(html) {
    document.getElementById('modal-content').innerHTML = html
    document.getElementById('modal-overlay').classList.remove('hidden')
  }
  function closeModal() {
    document.getElementById('modal-overlay').classList.add('hidden')
  }

  // ─── Config ───────────────────────────────────────────────
  function getConfig() { return config }
  async function updateConfig(newConfig) {
    config = { ...config, ...newConfig }
    if (window.electron) await window.electron.saveConfig(config)
  }

  function getDefaultConfig() {
    return {
      claudeApiKey: '',
      sources: { infojobs: true, linkedin: false, indeed: true, tecnoempleo: true },
      filters: { salarioMin: 18000, soloRemoto: false, soloJunior: true, stacks: 'Angular, React, TypeScript, Node.js' },
      notifications: { nuevasOfertas: true, recordatorios: true, resumenDiario: false },
      perfil: { nombre: 'Antonio Oliveira García', cv: '', busqueda: 'desarrollador angular junior', linkedin: 'tonioliveiragarcia', github: 'OlVeRaS94' },
      syncInterval: 60
    }
  }

  // ─── Navigate to CV with pre-filled offer ─────────────────
  function goToCV(oferta) {
    navigate('cv')
    if (Views.CV.prefill) Views.CV.prefill(oferta)
  }

  return { init, navigate, sync, toast, openModal, closeModal, getConfig, updateConfig, goToCV }
})()

// Boot
document.addEventListener('DOMContentLoaded', () => App.init())
