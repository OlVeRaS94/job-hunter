// src/views/kanban.js

Views.Kanban = (() => {
  const COLUMNS = [
    { id: 'guardada',   label: 'Guardada',       color: '#8888a8' },
    { id: 'aplicada',   label: 'Aplicada',        color: '#60a5fa' },
    { id: 'entrevista', label: 'Entrevista',       color: '#f5a623' },
    { id: 'oferta',     label: 'Oferta recibida', color: '#4ade80' },
    { id: 'descartada', label: 'Descartada',      color: '#f06b6b' },
  ]

  // In-memory store (syncs with DB when available)
  let cards = {
    guardada:   [],
    aplicada:   [{ id: 1, titulo: 'Junior Full Stack', empresa: 'Novabyte Solutions', tags: ['React','Node'], date: 'hace 1 día' }, { id: 2, titulo: 'Dev Angular Mid', empresa: 'Fintech Corp', tags: ['Angular','TypeScript'], date: 'hace 3 días' }],
    entrevista: [{ id: 3, titulo: 'Frontend Developer', empresa: 'Shopify Agency', tags: ['Angular','Liquid'], date: '📅 Entrevista mañana 10:00', dateColor: '#f5a623' }, { id: 4, titulo: 'Junior Dev TypeScript', empresa: 'Datalab AI', tags: ['TypeScript'], date: 'Prueba técnica pendiente' }],
    oferta:     [{ id: 5, titulo: 'Frontend Dev — Xeraco', empresa: 'Tu empresa actual 🎉', tags: ['Angular','Shopify'], date: '✓ Empezando el 14 de Abril', dateColor: '#4ade80', cardStyle: 'border-color:#4ade8050' }],
    descartada: [{ id: 6, titulo: 'Senior React Dev', empresa: 'TechCorp SA', tags: ['React'], date: 'Requisitos no cumplidos', dateColor: '#f06b6b', cardStyle: 'opacity:0.55' }]
  }

  let dragCard = null
  let dragFrom = null
  let nextId = 100

  function render() {
    return `<div class="view" id="view-kanban">
      <div class="view-header">
        <span class="view-title">Candidaturas</span>
        <span class="view-subtitle" id="kanban-total">Cargando...</span>
        <div class="header-right">
          <button class="btn btn-sm" onclick="Views.Kanban.addManual()">+ Nueva</button>
        </div>
      </div>
      <div class="kanban-board" id="kanban-board"></div>
    </div>`
  }

  function init() {
    loadFromDB()
  }

  function loadFromDB() {
    if (!window.DB) return
    try {
      const all = window.DB.Candidaturas.getAll()
      if (all.length > 0) {
        COLUMNS.forEach(col => { cards[col.id] = [] })
        all.forEach(c => {
          if (cards[c.estado]) {
            cards[c.estado].push({ id: c.id, titulo: c.titulo, empresa: c.empresa, tags: JSON.parse(c.tags || '[]'), date: formatDate(c.fecha_upd), notas: c.notas })
          }
        })
      }
    } catch (e) {}
  }

  function refresh() {
    loadFromDB()
    renderBoard()
    updateTotal()
  }

  function renderBoard() {
    const board = document.getElementById('kanban-board')
    if (!board) return
    board.innerHTML = COLUMNS.map(col => columnHTML(col)).join('')
    setupDragDrop()
  }

  function columnHTML(col) {
    const colCards = cards[col.id] || []
    return `
    <div class="kanban-col" id="col-${col.id}" data-col="${col.id}">
      <div class="col-header">
        <span class="col-dot" style="background:${col.color}"></span>
        <span class="col-title">${col.label}</span>
        <span class="col-count" id="cnt-${col.id}">${colCards.length}</span>
      </div>
      ${colCards.map(c => cardHTML(c, col.id)).join('')}
      <button class="col-add-btn" onclick="Views.Kanban.addToCol('${col.id}')">+ Añadir</button>
    </div>`
  }

  function cardHTML(c, colId) {
    const tags = (c.tags || []).slice(0, 3).map(t => `<span class="k-tag">${t}</span>`).join('')
    const dateStyle = c.dateColor ? `color:${c.dateColor}` : ''
    return `
    <div class="k-card" draggable="true" data-id="${c.id}" data-col="${colId}" style="${c.cardStyle||''}"
         ondragstart="Views.Kanban.onDragStart(event,${c.id},'${colId}')"
         ondragend="Views.Kanban.onDragEnd(event)"
         onclick="Views.Kanban.openCard(${c.id},'${colId}')">
      <div class="k-title">${c.titulo}</div>
      <div class="k-company">${c.empresa}</div>
      ${tags ? `<div class="k-tags">${tags}</div>` : ''}
      <div class="k-date" style="${dateStyle}">${c.date||''}</div>
    </div>`
  }

  function setupDragDrop() {
    document.querySelectorAll('.kanban-col').forEach(col => {
      col.addEventListener('dragover', e => { e.preventDefault(); col.classList.add('drop-active') })
      col.addEventListener('dragleave', () => col.classList.remove('drop-active'))
      col.addEventListener('drop', e => {
        e.preventDefault()
        col.classList.remove('drop-active')
        const toCol = col.dataset.col
        if (dragCard !== null && dragFrom !== toCol) {
          moveCard(dragCard, dragFrom, toCol)
        }
      })
    })
  }

  function onDragStart(e, id, col) {
    dragCard = id; dragFrom = col
    e.dataTransfer.effectAllowed = 'move'
    setTimeout(() => { const el = e.target; if (el) el.classList.add('dragging') }, 0)
  }

  function onDragEnd(e) {
    document.querySelectorAll('.k-card').forEach(c => c.classList.remove('dragging'))
  }

  function moveCard(id, fromCol, toCol) {
    const idx = cards[fromCol].findIndex(c => c.id === id)
    if (idx === -1) return
    const [card] = cards[fromCol].splice(idx, 1)
    cards[toCol] = cards[toCol] || []
    cards[toCol].push(card)

    // Persist
    if (window.DB) window.DB.Candidaturas.updateEstado(id, toCol)

    renderBoard()
    updateTotal()
    App.toast(`Movida a "${COLUMNS.find(c => c.id === toCol)?.label}"`, 'success')
  }

  function addToCol(colId) {
    const titulo = prompt('Título del puesto:')
    if (!titulo) return
    const empresa = prompt('Empresa:') || ''

    const card = { id: nextId++, titulo, empresa, tags: [], date: 'Añadida ahora' }
    cards[colId].push(card)

    if (window.DB) window.DB.Candidaturas.insert({ titulo, empresa, estado: colId })

    renderBoard()
    updateTotal()
  }

  function addManual() { addToCol('guardada') }

  function openCard(id, colId) {
    const card = (cards[colId] || []).find(c => c.id === id)
    if (!card) return
    const cols = COLUMNS.map(c => `<option value="${c.id}" ${c.id === colId ? 'selected' : ''}>${c.label}</option>`).join('')
    App.openModal(`
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <h3 style="font-size:14px;font-weight:500">${card.titulo}</h3>
        <button class="btn btn-sm" onclick="App.closeModal()">✕</button>
      </div>
      <div style="color:var(--text2);font-size:12px;margin-bottom:12px">${card.empresa}</div>
      <div style="margin-bottom:10px">
        <div class="field-label">Estado</div>
        <select class="input select" id="card-estado" style="width:100%">${cols}</select>
      </div>
      <div style="margin-bottom:10px">
        <div class="field-label">Notas</div>
        <textarea class="input textarea" id="card-notas" style="width:100%;height:80px">${card.notas||''}</textarea>
      </div>
      <div style="display:flex;gap:8px;margin-top:12px">
        <button class="btn primary" onclick="Views.Kanban.saveCard(${id},'${colId}')">Guardar</button>
        <button class="btn" style="color:var(--coral)" onclick="Views.Kanban.deleteCard(${id},'${colId}')">Eliminar</button>
      </div>
    `)
  }

  function saveCard(id, colId) {
    const newEstado = document.getElementById('card-estado').value
    const notas = document.getElementById('card-notas').value
    const card = (cards[colId] || []).find(c => c.id === id)
    if (card) {
      card.notas = notas
      if (newEstado !== colId) moveCard(id, colId, newEstado)
    }
    if (window.DB) window.DB.Candidaturas.updateNotas(id, notas)
    App.closeModal()
    renderBoard()
  }

  function deleteCard(id, colId) {
    if (!confirm('¿Eliminar esta candidatura?')) return
    cards[colId] = (cards[colId] || []).filter(c => c.id !== id)
    if (window.DB) window.DB.Candidaturas.delete(id)
    App.closeModal()
    renderBoard()
    updateTotal()
  }

  function updateTotal() {
    const total = COLUMNS.reduce((sum, col) => sum + (cards[col.id]?.length || 0), 0)
    const el = document.getElementById('kanban-total')
    if (el) el.textContent = `${total} candidaturas`
  }

  function addCard(oferta) {
    const card = { id: nextId++, titulo: oferta.titulo, empresa: oferta.empresa || '', tags: Array.isArray(oferta.tags) ? oferta.tags : [], date: 'Añadida ahora' }
    cards.guardada.push(card)
    renderBoard()
    updateTotal()
  }

  function formatDate(str) {
    if (!str) return ''
    return 'Actualizada ' + new Date(str).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })
  }

  return { render, init, refresh, renderBoard, onDragStart, onDragEnd, addToCol, addManual, openCard, saveCard, deleteCard, addCard }
})()

window.Views = Views
