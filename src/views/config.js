// src/views/config.js

Views.Config = (() => {
  let cfg = {}

  function render() {
    return `<div class="view" id="view-config">
      <div class="view-header">
        <span class="view-title">Configuración</span>
      </div>
      <div class="config-body" id="config-body">
        <div class="empty-state"><div class="dot-pulse"><span></span><span></span><span></span></div></div>
      </div>
    </div>`
  }

  function init(config) {
    cfg = config || {}
    renderForm()
  }

  function renderForm() {
    const body = document.getElementById('config-body')
    if (!body) return

    const s = cfg.sources || {}
    const f = cfg.filters || {}
    const n = cfg.notifications || {}
    const p = cfg.perfil || {}

    body.innerHTML = `
      <!-- API Keys -->
      <div class="config-section">
        <h3>Integración IA</h3>
        <div class="config-row">
          <div class="config-label">
            Claude API Key
            <div style="font-size:10px;color:var(--text3);margin-top:2px">Necesaria para adaptar CVs y generar cartas. <a href="https://console.anthropic.com" target="_blank">Obtener key →</a></div>
          </div>
          <input class="input config-input" type="password" id="cfg-apikey" value="${cfg.claudeApiKey||''}" placeholder="sk-ant-api03-..." />
        </div>
        <div id="apikey-test" style="font-size:11px;color:var(--text3);margin-left:auto;text-align:right;padding-bottom:8px"></div>
      </div>

      <!-- Tu perfil -->
      <div class="config-section">
        <h3>Tu perfil de búsqueda</h3>
        <div class="config-row">
          <div class="config-label">Nombre completo</div>
          <input class="input config-input" id="cfg-nombre" value="${p.nombre||''}" placeholder="Tu nombre" />
        </div>
        <div class="config-row">
          <div class="config-label">Búsqueda principal</div>
          <input class="input config-input" id="cfg-busqueda" value="${p.busqueda||'desarrollador angular junior'}" placeholder="p.ej: desarrollador angular junior" />
        </div>
        <div class="config-row">
          <div class="config-label">LinkedIn</div>
          <input class="input config-input" id="cfg-linkedin" value="${p.linkedin||''}" placeholder="usuario" />
        </div>
        <div class="config-row">
          <div class="config-label">GitHub</div>
          <input class="input config-input" id="cfg-github" value="${p.github||''}" placeholder="usuario" />
        </div>
      </div>

      <!-- Fuentes de scraping -->
      <div class="config-section">
        <h3>Fuentes de scraping</h3>
        <div class="sources-grid">
          ${['infojobs','linkedin','indeed','tecnoempleo'].map(src => `
            <div class="source-card">
              <div class="toggle ${s[src] !== false ? 'on' : ''}" id="src-${src}" onclick="this.classList.toggle('on')">
                <div class="toggle-thumb"></div>
              </div>
              <span class="source-name">${src.charAt(0).toUpperCase()+src.slice(1)}</span>
              <span class="source-status" style="color:${s[src]!==false ? 'var(--green)' : 'var(--text3)'}">● ${s[src]!==false ? 'Activo' : 'Inactivo'}</span>
            </div>`).join('')}
        </div>
      </div>

      <!-- Filtros -->
      <div class="config-section">
        <h3>Filtros por defecto</h3>
        <div class="config-row">
          <div class="config-label">Salario mínimo (€/año)</div>
          <input class="input config-input" type="number" id="cfg-sal-min" value="${f.salarioMin||18000}" />
        </div>
        <div class="config-row">
          <div class="config-label">Solo remoto / híbrido</div>
          <div class="toggle ${f.soloRemoto ? 'on' : ''}" id="cfg-remoto" onclick="this.classList.toggle('on')"><div class="toggle-thumb"></div></div>
        </div>
        <div class="config-row">
          <div class="config-label">Solo Junior / Mid</div>
          <div class="toggle ${f.soloJunior !== false ? 'on' : ''}" id="cfg-junior" onclick="this.classList.toggle('on')"><div class="toggle-thumb"></div></div>
        </div>
        <div class="config-row">
          <div class="config-label">
            Stacks de interés
            <div style="font-size:10px;color:var(--text3);margin-top:2px">Separados por comas</div>
          </div>
          <input class="input config-input" id="cfg-stacks" value="${f.stacks||'Angular, React, TypeScript, Node.js'}" style="width:260px" />
        </div>
      </div>

      <!-- Notificaciones -->
      <div class="config-section">
        <h3>Notificaciones</h3>
        <div class="config-row">
          <div class="config-label">Alertas de nuevas ofertas</div>
          <div class="toggle ${n.nuevasOfertas !== false ? 'on' : ''}" id="cfg-notif-nuevas" onclick="this.classList.toggle('on')"><div class="toggle-thumb"></div></div>
        </div>
        <div class="config-row">
          <div class="config-label">Recordatorio de entrevistas</div>
          <div class="toggle ${n.recordatorios !== false ? 'on' : ''}" id="cfg-notif-record" onclick="this.classList.toggle('on')"><div class="toggle-thumb"></div></div>
        </div>
        <div class="config-row">
          <div class="config-label">Resumen diario</div>
          <div class="toggle ${n.resumenDiario ? 'on' : ''}" id="cfg-notif-resumen" onclick="this.classList.toggle('on')"><div class="toggle-thumb"></div></div>
        </div>
        <div class="config-row">
          <div class="config-label">Intervalo de sync (minutos)</div>
          <input class="input config-input" type="number" id="cfg-interval" value="${cfg.syncInterval||60}" min="15" max="480" />
        </div>
      </div>

      <button class="save-config-btn" onclick="Views.Config.save()">💾 Guardar configuración</button>
      <div id="save-msg" style="font-size:11px;color:var(--green);margin-top:8px;display:none">✓ Guardado correctamente</div>
    `
  }

  async function save() {
    const newCfg = {
      claudeApiKey: document.getElementById('cfg-apikey')?.value || '',
      sources: {
        infojobs:    document.getElementById('src-infojobs')?.classList.contains('on') ?? true,
        linkedin:    document.getElementById('src-linkedin')?.classList.contains('on') ?? false,
        indeed:      document.getElementById('src-indeed')?.classList.contains('on') ?? true,
        tecnoempleo: document.getElementById('src-tecnoempleo')?.classList.contains('on') ?? true,
      },
      filters: {
        salarioMin:  parseInt(document.getElementById('cfg-sal-min')?.value) || 18000,
        soloRemoto:  document.getElementById('cfg-remoto')?.classList.contains('on') ?? false,
        soloJunior:  document.getElementById('cfg-junior')?.classList.contains('on') ?? true,
        stacks:      document.getElementById('cfg-stacks')?.value || '',
      },
      notifications: {
        nuevasOfertas: document.getElementById('cfg-notif-nuevas')?.classList.contains('on') ?? true,
        recordatorios: document.getElementById('cfg-notif-record')?.classList.contains('on') ?? true,
        resumenDiario: document.getElementById('cfg-notif-resumen')?.classList.contains('on') ?? false,
      },
      perfil: {
        nombre:   document.getElementById('cfg-nombre')?.value || '',
        busqueda: document.getElementById('cfg-busqueda')?.value || '',
        linkedin: document.getElementById('cfg-linkedin')?.value || '',
        github:   document.getElementById('cfg-github')?.value || '',
        cv: cfg.perfil?.cv || ''
      },
      syncInterval: parseInt(document.getElementById('cfg-interval')?.value) || 60
    }

    await App.updateConfig(newCfg)
    cfg = { ...cfg, ...newCfg }

    const msg = document.getElementById('save-msg')
    if (msg) { msg.style.display = 'block'; setTimeout(() => msg.style.display = 'none', 2500) }
    App.toast('Configuración guardada', 'success')
  }

  return { render, init, save }
})()

window.Views = Views
