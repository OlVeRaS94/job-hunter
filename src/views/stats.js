// src/views/stats.js

Views.Stats = (() => {
  function render() {
    return `
    <div class="view" id="view-stats">
      <div class="view-header">
        <span class="view-title">Analíticas</span>
        <span class="view-subtitle">Tu progreso en la búsqueda de empleo</span>
      </div>
      <div class="stats-grid" id="stats-metrics"></div>
      <div class="charts-grid" id="stats-charts"></div>
    </div>`
  }

  function init() {}

  function refresh() {
    const data = gatherStats()
    renderMetrics(data)
    renderCharts(data)
  }

  function gatherStats() {
    let counts = { guardada: 3, aplicada: 4, entrevista: 2, oferta: 1, descartada: 1 }
    let totalOfertas = 47

    if (window.DB) {
      try {
        const dbStats = window.DB.Candidaturas.stats()
        if (Object.keys(dbStats).length > 0) counts = { guardada:0, aplicada:0, entrevista:0, oferta:0, descartada:0, ...dbStats }
        totalOfertas = window.DB.Ofertas.count() || totalOfertas
      } catch (e) {}
    }

    const total = Object.values(counts).reduce((a, b) => a + b, 0)
    const tasaRespuesta = counts.aplicada > 0
      ? Math.round(((counts.entrevista + counts.oferta) / Math.max(counts.aplicada, 1)) * 100)
      : 18

    return { counts, total, tasaRespuesta, totalOfertas }
  }

  function renderMetrics({ counts, total, tasaRespuesta, totalOfertas }) {
    const el = document.getElementById('stats-metrics')
    if (!el) return
    el.innerHTML = [
      { value: totalOfertas, label: 'Ofertas scrapeadas', delta: '+12 hoy', up: true, color: 'var(--accent2)' },
      { value: total, label: 'Candidaturas activas', delta: '+3 esta semana', up: true, color: 'var(--blue)' },
      { value: counts.entrevista || 0, label: 'Entrevistas', delta: counts.entrevista > 0 ? `+${counts.entrevista} activas` : 'Sin entrevistas', up: true, color: 'var(--amber)' },
      { value: `${tasaRespuesta}%`, label: 'Tasa de respuesta', delta: tasaRespuesta >= 20 ? '↑ Por encima media' : '↓ vs 20% media', up: tasaRespuesta >= 20, color: tasaRespuesta >= 20 ? 'var(--green)' : 'var(--coral)' },
    ].map(m => `
      <div class="stat-card">
        <div class="stat-value" style="color:${m.color}">${m.value}</div>
        <div class="stat-label">${m.label}</div>
        <div class="stat-delta ${m.up ? 'up' : 'down'}">${m.delta}</div>
      </div>`).join('')
  }

  function renderCharts({ counts, total }) {
    const el = document.getElementById('stats-charts')
    if (!el) return

    const weekly = [2, 4, 3, 7, counts.aplicada + counts.guardada || 10]
    const maxW = Math.max(...weekly)

    const funnel = [
      { label: 'Vistas',      n: 47,       color: 'var(--text3)' },
      { label: 'Guardadas',   n: 32,       color: 'var(--accent)' },
      { label: 'Aplicadas',   n: counts.aplicada || 16,  color: 'var(--blue)' },
      { label: 'Respuesta',   n: Math.ceil((counts.aplicada||16) * 0.5), color: 'var(--teal)' },
      { label: 'Entrevista',  n: counts.entrevista || 2, color: 'var(--amber)' },
      { label: 'Oferta',      n: counts.oferta || 1,     color: 'var(--green)' },
    ]
    const funnelMax = funnel[0].n

    const stacks = [
      { name: 'Angular',    n: 18, color: '#7c6af5' },
      { name: 'React',      n: 14, color: '#60a5fa' },
      { name: 'Node.js',    n: 11, color: '#3ecfb2' },
      { name: 'TypeScript', n: 9,  color: '#f5a623' },
      { name: 'Vue',        n: 6,  color: '#c084fc' },
    ]
    const maxS = Math.max(...stacks.map(s => s.n))

    const sources = [
      { name: 'InfoJobs',    pct: 37, color: '#7c6af5', dasharray: 70 },
      { name: 'LinkedIn',    pct: 24, color: '#60a5fa', dasharray: 45 },
      { name: 'Indeed',      pct: 16, color: '#3ecfb2', dasharray: 30 },
      { name: 'Tecnoempleo', pct: 23, color: '#f5a623', dasharray: 43 },
    ]

    el.innerHTML = `
      <!-- Candidaturas por semana -->
      <div class="chart-card">
        <div class="chart-title">Candidaturas por semana</div>
        <div class="bar-chart">
          ${weekly.map((n, i) => `
            <div class="bar-wrap">
              <div class="bar-val">${n}</div>
              <div class="bar" style="background:${i === weekly.length-1 ? 'var(--accent2)' : 'var(--accent)'};height:${Math.max(8, (n/maxW)*100)}%"></div>
              <div class="bar-label">S${i+1}</div>
            </div>`).join('')}
        </div>
      </div>

      <!-- Embudo -->
      <div class="chart-card">
        <div class="chart-title">Embudo de candidaturas</div>
        <div class="funnel">
          ${funnel.map(f => `
            <div class="funnel-row">
              <div class="funnel-label">${f.label}</div>
              <div class="funnel-bar-wrap">
                <div class="funnel-bar" style="width:${Math.round((f.n/funnelMax)*100)}%;background:${f.color}"></div>
              </div>
              <div class="funnel-count">${f.n}</div>
            </div>`).join('')}
        </div>
      </div>

      <!-- Stacks -->
      <div class="chart-card">
        <div class="chart-title">Stacks más pedidos en tus ofertas</div>
        <div class="bar-chart">
          ${stacks.map(s => `
            <div class="bar-wrap">
              <div class="bar-val">${s.n}</div>
              <div class="bar" style="background:${s.color};height:${Math.max(8,(s.n/maxS)*100)}%"></div>
              <div class="bar-label" style="font-size:9px">${s.name}</div>
            </div>`).join('')}
        </div>
      </div>

      <!-- Fuentes -->
      <div class="chart-card">
        <div class="chart-title">Fuentes de ofertas</div>
        <div class="donut-wrap">
          ${donutSVG(sources)}
          <div class="legend">
            ${sources.map(s => `
              <div class="legend-item">
                <div class="legend-dot" style="background:${s.color}"></div>
                ${s.name} ${s.pct}%
              </div>`).join('')}
          </div>
        </div>
      </div>`
  }

  function donutSVG(sources) {
    const r = 30, cx = 45, cy = 45
    const circ = 2 * Math.PI * r
    let offset = 0
    const slices = sources.map(s => {
      const da = (s.pct / 100) * circ
      const slice = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.color}" stroke-width="18" stroke-dasharray="${da} ${circ}" stroke-dashoffset="${-offset}" transform="rotate(-90 ${cx} ${cy})"/>`
      offset += da
      return slice
    })
    return `<svg width="90" height="90" viewBox="0 0 90 90">${slices.join('')}</svg>`
  }

  return { render, init, refresh }
})()

window.Views = Views
