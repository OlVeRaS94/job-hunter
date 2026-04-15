// src/views/cv.js

Views.CV = (() => {
  const DEFAULT_CV = `Antonio Oliveira García — Junior Frontend Developer
juniortoni16@gmail.com · LinkedIn: tonioliveiragarcia · GitHub: OlVeRaS94
Gandía, Valencia

EXPERIENCIA
• Frontend Developer / Shopify Dev — Empresa en Xeraco (Abril 2025–presente)
  Desarrollo Angular + integración Shopify para marca de ropa.

• Especialista Operaciones Comerciales — LogiRAIL (mar 2025)

• Auxiliar Técnico Telecomunicaciones — NAIRN TELECOM (feb–nov 2023)

• Especialista Informático — Ajuntament Real de Gandia (ago 2017–jul 2018)

FORMACIÓN
• Curso Especialización IA & Big Data — IES Jaume II (oct 2024–jun 2025)
• CFGS Telecomunicaciones e Informática — IES Tirant Lo Blanc (2014–2016)
• Certificación JS/HTML/CSS/TS/Angular/Spring Boot — Urbalab Gandia

PROYECTOS ACADÉMICOS
• App Pokémon con IA adaptativa (Angular + Python, en curso)
• Pipeline Big Data: Node-RED · Kafka · MongoDB · Kibana · Neo4j
• Hackathon análisis fitosanitario agri-food

SKILLS
JavaScript · TypeScript · Angular · HTML5 · CSS/SCSS · Bootstrap
Node.js · Python · Java/Spring Boot · SQL · MongoDB
Git · AWS · Docker · REST APIs · Power BI

IDIOMAS
Español (nativo) · Valenciano (nativo) · Inglés (B2)`

  function render() {
    return `
    <div class="view" id="view-cv">
      <div class="view-header">
        <span class="view-title">CV + Carta con IA</span>
        <span class="view-subtitle">Adapta tu candidatura a cada oferta automáticamente</span>
      </div>
      <div class="cv-layout">

        <!-- Panel izquierdo: Inputs -->
        <div class="cv-panel" style="max-width:320px">
          <div class="panel-header">📋 Tu perfil y la oferta</div>
          <div class="panel-body">
            <div class="field-label">Tu CV base</div>
            <textarea class="input textarea cv-textarea" id="cv-base" placeholder="Pega tu CV aquí...">${DEFAULT_CV}</textarea>

            <div class="field-label">Descripción de la oferta</div>
            <textarea class="input textarea offer-textarea" id="cv-offer" placeholder="Pega aquí la oferta a la que quieres aplicar..."></textarea>

            <button class="generate-btn" id="generate-btn" onclick="Views.CV.generate()">
              ✨ Adaptar CV + Generar carta
            </button>

            <div class="ai-loading-row" id="cv-loading">
              <div class="dot-pulse"><span></span><span></span><span></span></div>
              <span id="cv-loading-text">Analizando oferta...</span>
            </div>

            <div id="match-section" style="display:none" class="match-section">
              <div class="match-header">
                <span>Compatibilidad con la oferta</span>
                <span class="match-score" id="match-score-val">0%</span>
              </div>
              <div class="match-bar-wrap">
                <div class="match-bar" id="match-bar" style="width:0%;background:var(--green)"></div>
              </div>
              <div style="margin-top:10px">
                <div class="field-label">Keywords encontradas</div>
                <div class="keyword-list" id="keywords-match"></div>
              </div>
              <div style="margin-top:8px">
                <div class="field-label">Keywords a añadir</div>
                <div class="keyword-list" id="keywords-missing"></div>
              </div>
              <div style="margin-top:8px" id="tips-wrap">
                <div class="field-label">Sugerencias</div>
                <div class="tip-list" id="tips-list"></div>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel centro: CV adaptado -->
        <div class="cv-panel">
          <div class="panel-header">
            📄 CV adaptado
            <div style="margin-left:auto" id="cv-export-btns" style="display:none"></div>
          </div>
          <div class="panel-body">
            <div id="cv-output">
              <div class="empty-state" style="padding:32px 0">
                <div class="empty-icon">📄</div>
                <span>El CV adaptado aparecerá aquí</span>
              </div>
            </div>
          </div>
        </div>

        <!-- Panel derecho: Carta -->
        <div class="cv-panel">
          <div class="panel-header">
            ✉️ Carta de presentación
            <div style="margin-left:auto" id="carta-export-btns"></div>
          </div>
          <div class="panel-body">
            <div id="carta-output">
              <div class="empty-state" style="padding:32px 0">
                <div class="empty-icon">✉️</div>
                <span>La carta aparecerá aquí</span>
              </div>
            </div>
          </div>
        </div>

      </div>
    </div>`
  }

  function init() {}

  function prefill(oferta) {
    const offerEl = document.getElementById('cv-offer')
    if (!offerEl || !oferta) return
    const tags = Array.isArray(oferta.tags) ? oferta.tags.join(', ') : ''
    offerEl.value = `${oferta.titulo} en ${oferta.empresa || ''}
${oferta.ubicacion || ''}${oferta.remoto ? ' — Remoto' : ''}
${oferta.salarioMin ? `Salario: ${oferta.salarioMin}–${oferta.salarioMax||oferta.salarioMin}€` : ''}

Tecnologías requeridas: ${tags}

${oferta.descripcion || 'Buscamos desarrollador con experiencia en ' + tags}`
  }

  async function generate() {
    const cvBase = document.getElementById('cv-base').value.trim()
    const offerText = document.getElementById('cv-offer').value.trim()

    if (!cvBase || !offerText) {
      App.toast('Rellena tu CV y la oferta primero', 'error')
      return
    }

    const btn = document.getElementById('generate-btn')
    const loading = document.getElementById('cv-loading')
    const loadingText = document.getElementById('cv-loading-text')

    btn.disabled = true
    loading.classList.add('show')
    loadingText.textContent = 'Analizando oferta...'

    try {
      const config = App.getConfig()
      let result

      if (config.claudeApiKey && window.AI) {
        loadingText.textContent = 'Adaptando CV con Claude...'
        result = await window.AI.adaptarCV(config.claudeApiKey, cvBase, offerText)
      } else {
        // Demo fallback
        await new Promise(r => setTimeout(r, 1400))
        result = window.AI?.demoAdaptarCV(cvBase, offerText) || demoResult(cvBase, offerText)
      }

      showResult(result)
      saveToHistory(cvBase, offerText, result)

    } catch (e) {
      App.toast('Error al generar: ' + e.message, 'error')
      const result = demoResult(cvBase, offerText)
      showResult(result)
    }

    btn.disabled = false
    loading.classList.remove('show')
  }

  function showResult(result) {
    // CV adaptado
    const cvOut = document.getElementById('cv-output')
    cvOut.innerHTML = `
      <pre class="cv-output">${result.cv_adaptado}</pre>
      <div class="export-row">
        <button class="btn btn-sm primary" onclick="Views.CV.exportPDF('cv')">⬇ PDF</button>
        <button class="btn btn-sm" onclick="Views.CV.copyText('cv')">📋 Copiar</button>
      </div>`

    // Carta
    const cartaOut = document.getElementById('carta-output')
    cartaOut.innerHTML = `
      <pre class="cv-output">${result.carta}</pre>
      <div class="export-row">
        <button class="btn btn-sm primary" onclick="Views.CV.exportPDF('carta')">⬇ PDF</button>
        <button class="btn btn-sm" onclick="Views.CV.copyText('carta')">📋 Copiar</button>
      </div>`

    // Match score
    const score = result.match_score || 75
    const scoreEl = document.getElementById('match-score-val')
    const barEl = document.getElementById('match-bar')
    if (scoreEl) {
      scoreEl.textContent = `${score}%`
      scoreEl.style.color = score >= 70 ? 'var(--green)' : score >= 50 ? 'var(--amber)' : 'var(--coral)'
    }
    if (barEl) {
      barEl.style.width = `${score}%`
      barEl.style.background = score >= 70 ? 'var(--green)' : score >= 50 ? 'var(--amber)' : 'var(--coral)'
    }

    // Keywords
    const matchEl = document.getElementById('keywords-match')
    const missingEl = document.getElementById('keywords-missing')
    if (matchEl) matchEl.innerHTML = (result.keywords_match || []).map(k => `<span class="keyword match">${k}</span>`).join('')
    if (missingEl) missingEl.innerHTML = (result.keywords_missing || []).map(k => `<span class="keyword missing">${k}</span>`).join('')

    // Tips
    const tipsEl = document.getElementById('tips-list')
    if (tipsEl && result.tips) {
      tipsEl.innerHTML = result.tips.map(t => `<div class="tip">${t}</div>`).join('')
    }

    document.getElementById('match-section').style.display = 'block'
  }

  function exportPDF(type) {
    App.toast('Export a PDF próximamente (requiere Electron)', 'info')
  }

  function copyText(type) {
    const pre = document.querySelector(`#${type === 'cv' ? 'cv' : 'carta'}-output pre`)
    if (pre) {
      navigator.clipboard.writeText(pre.textContent)
      App.toast('Copiado al portapapeles', 'success')
    }
  }

  function saveToHistory(cvBase, ofertaTexto, result) {
    if (window.DB) {
      window.DB.CVGenerados.save({ cvBase, ofertaTexto, cvAdaptado: result.cv_adaptado, carta: result.carta })
    }
  }

  function demoResult(cv, offer) {
    const stacks = ['Angular','React','TypeScript','Node.js','Vue','Python','MongoDB','Docker']
    const found = stacks.filter(s => offer.includes(s))
    const empresa = offer.match(/en\s+([A-Z][^\n,.]+)/)?.[1]?.trim() || 'la empresa'

    return {
      cv_adaptado: cv + `\n\n[Adaptado para ${empresa}]\nSkills destacadas: ${found.join(', ')}`,
      carta: `Estimado equipo de ${empresa},\n\nMe dirijo a vosotros con gran interés por la posición anunciada. Actualmente trabajo como desarrollador frontend donde aplico ${found.slice(0,2).join(' y ')}, stack que coincide directamente con lo que buscáis.\n\nA lo largo de mi formación he desarrollado proyectos desafiantes — desde una app con IA adaptativa hasta pipelines de Big Data — lo que me ha dado visión amplia del desarrollo moderno. Me adapto rápido y disfruto del trabajo en equipo.\n\nEstaré encantado de hacer una prueba técnica. Muchas gracias.\n\nAntonio Oliveira García`,
      match_score: found.length > 2 ? 78 : 55,
      keywords_match: found,
      keywords_missing: stacks.filter(s => !found.includes(s) && s !== 'Vue').slice(0,3),
      tips: ['Añade links a proyectos en GitHub','Cuantifica logros cuando sea posible','Menciona experiencia con metodologías ágiles']
    }
  }

  return { render, init, prefill, generate, exportPDF, copyText }
})()

window.Views = Views
