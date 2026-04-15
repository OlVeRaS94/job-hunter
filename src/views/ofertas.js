// src/views/ofertas.js

Views.Ofertas = (() => {
  let allOfertas = []
  let activeFilter = 'todas'
  let searchQuery = ''

  function render() {
    return `
    <div class="view" id="view-ofertas">
      <div class="view-header">
        <span class="view-title">Ofertas</span>
        <span class="view-subtitle" id="offers-count">Cargando...</span>
        <div class="header-right chips" id="filter-chips">
          <div class="chip active" data-filter="todas" onclick="Views.Ofertas.setFilter('todas',this)">Todas</div>
          <div class="chip" data-filter="remoto" onclick="Views.Ofertas.setFilter('remoto',this)">🌐 Remoto</div>
          <div class="chip" data-filter="angular" onclick="Views.Ofertas.setFilter('angular',this)">Angular</div>
          <div class="chip" data-filter="react" onclick="Views.Ofertas.setFilter('react',this)">React</div>
          <div class="chip" data-filter="node" onclick="Views.Ofertas.setFilter('node',this)">Node.js</div>
        </div>
      </div>
      <div class="search-bar">
        <input class="input" id="offer-search" placeholder="🔎  Buscar por título, empresa, stack..." oninput="Views.Ofertas.onSearch(this.value)" />
        <select class="input select" style="width:160px" onchange="Views.Ofertas.onSort(this.value)">
          <option value="recent">Más recientes</option>
          <option value="salary">Mayor salario</option>
        </select>
      </div>
      <div class="offers-list" id="offers-list">
        <div class="empty-state"><div class="dot-pulse"><span></span><span></span><span></span></div><span>Buscando ofertas...</span></div>
      </div>
    </div>`
  }

  function init() {
    // Nothing needed, data loads via App.sync()
  }

  function loadOfertas(ofertas) {
    allOfertas = ofertas || []
    renderList()
  }

  function setFilter(filter, el) {
    activeFilter = filter
    document.querySelectorAll('#filter-chips .chip').forEach(c => c.classList.remove('active'))
    if (el) el.classList.add('active')
    renderList()
  }

  function onSearch(q) {
    searchQuery = q.toLowerCase()
    renderList()
  }

  function onSort(by) {
    if (by === 'salary') {
      allOfertas.sort((a, b) => (b.salarioMax || 0) - (a.salarioMax || 0))
    } else {
      allOfertas.sort((a, b) => new Date(b.fechaPub || 0) - new Date(a.fechaPub || 0))
    }
    renderList()
  }

  function getFiltered() {
    return allOfertas.filter(o => {
      if (activeFilter === 'remoto' && !o.remoto) return false
      if (activeFilter === 'angular' && !JSON.stringify(o.tags).toLowerCase().includes('angular') && !o.titulo.toLowerCase().includes('angular')) return false
      if (activeFilter === 'react' && !JSON.stringify(o.tags).toLowerCase().includes('react') && !o.titulo.toLowerCase().includes('react')) return false
      if (activeFilter === 'node' && !JSON.stringify(o.tags).toLowerCase().includes('node') && !o.titulo.toLowerCase().includes('node')) return false
      if (searchQuery) {
        const haystack = `${o.titulo} ${o.empresa} ${JSON.stringify(o.tags)}`.toLowerCase()
        if (!haystack.includes(searchQuery)) return false
      }
      return true
    })
  }

  function renderList() {
    const list = document.getElementById('offers-list')
    if (!list) return
    const filtered = getFiltered()

    const countEl = document.getElementById('offers-count')
    if (countEl) countEl.textContent = `${filtered.length} resultados`

    if (filtered.length === 0) {
      list.innerHTML = `<div class="empty-state"><div class="empty-icon">🔍</div><span>Sin ofertas con ese filtro</span></div>`
      return
    }

    list.innerHTML = filtered.map((o, i) => offerCardHTML(o, i)).join('')
  }

  function offerCardHTML(o, i) {
    const tags = Array.isArray(o.tags) ? o.tags : (JSON.parse(o.tags || '[]'))
    const initials = (o.empresa || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase()
    const colors = [['#1a1a4e','#7c6af5'],['#0a2a1a','#3ecfb2'],['#2a1a0a','#f5a623'],['#1a0a2a','#c084fc'],['#0a1a2a','#60a5fa'],['#2a0a0a','#f06b6b']]
    const [bg, fg] = colors[i % colors.length]
    const isNew = i < 3
    const sal = o.salarioMin ? `💰 ${Math.round((o.salarioMin)/1000)}–${Math.round((o.salarioMax||o.salarioMin)/1000)}k` : ''
    const remote = o.remoto ? '<span class="tag green">🌐 Remoto</span>' : ''
    const salTag = sal ? `<span class="tag amber">${sal}</span>` : ''
    const techTags = tags.slice(0, 4).map(t => `<span class="tag">${t}</span>`).join('')
    const age = timeAgo(o.fechaPub)

    return `
    <div class="offer-card ${isNew ? 'is-new' : ''}" data-id="${o.id||i}">
      <div class="offer-source">${isNew ? '<span class="new-dot"></span>' : ''}${o.fuente} · ${age}</div>
      <div class="offer-header">
        <div class="company-logo" style="background:${bg};color:${fg}">${initials}</div>
        <div class="offer-body">
          <div class="offer-title">${o.titulo}</div>
          <div class="offer-company">${o.empresa}${o.ubicacion ? ' · ' + o.ubicacion : ''}</div>
        </div>
      </div>
      <div class="offer-tags">${remote}${salTag}${techTags}</div>
      <div class="offer-actions">
        <button class="btn btn-sm primary" onclick="Views.Ofertas.addToKanban(${i},this)">+ Kanban</button>
        <button class="btn btn-sm" onclick="Views.Ofertas.goCV(${i})">✨ Generar CV</button>
        <button class="btn btn-sm" onclick="${o.url ? `window.electron?.openExternal('${o.url}')` : ''}">🔗 Ver oferta</button>
      </div>
    </div>`
  }

  function addToKanban(idx, btn) {
    const o = getFiltered()[idx]
    if (!o) return

    if (window.DB) {
      window.DB.Candidaturas.insert({
        titulo: o.titulo, empresa: o.empresa,
        estado: 'guardada', tags: Array.isArray(o.tags) ? o.tags : JSON.parse(o.tags || '[]'),
        url: o.url
      })
    }

    btn.textContent = '✓ Añadida'
    btn.style.background = 'var(--teal)'
    btn.style.borderColor = 'var(--teal)'
    btn.disabled = true

    // Update kanban badge
    const badge = document.getElementById('nav-badge-kanban')
    if (badge) badge.textContent = parseInt(badge.textContent || '0') + 1

    App.toast(`"${o.titulo}" añadida al kanban`, 'success')
  }

  function goCV(idx) {
    const o = getFiltered()[idx]
    if (o) App.goToCV(o)
  }

  function timeAgo(dateStr) {
    if (!dateStr) return 'reciente'
    const diff = (Date.now() - new Date(dateStr)) / 1000
    if (diff < 3600) return `hace ${Math.round(diff/60)}m`
    if (diff < 86400) return `hace ${Math.round(diff/3600)}h`
    return `hace ${Math.round(diff/86400)} días`
  }

  return { render, init, loadOfertas, setFilter, onSearch, onSort, addToKanban, goCV }
})()

window.Views = Views
