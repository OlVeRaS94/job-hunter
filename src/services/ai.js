// src/services/ai.js
// Integración con la API de Claude para adaptar CVs y generar cartas

const AI_MODEL = 'claude-opus-4-5'

async function callClaude(apiKey, messages, systemPrompt = '', maxTokens = 1500) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01'
    },
    body: JSON.stringify({
      model: AI_MODEL,
      max_tokens: maxTokens,
      system: systemPrompt,
      messages
    })
  })

  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.error?.message || `HTTP ${res.status}`)
  }

  const data = await res.json()
  return data.content?.map(c => c.text || '').join('') || ''
}

// Adapta el CV al puesto y genera carta de presentación
async function adaptarCV(apiKey, cvBase, ofertaTexto, onStream) {
  if (!apiKey) throw new Error('API key no configurada')

  const systemPrompt = `Eres un experto en recursos humanos y redacción de CVs en España. 
Tu tarea es adaptar el CV del candidato para que encaje perfectamente con la oferta de trabajo.
Responde SOLO con JSON válido, sin backticks, sin texto extra.`

  const userMsg = `CV del candidato:
---
${cvBase}
---

Oferta de trabajo:
---
${ofertaTexto}
---

Responde con este JSON exacto:
{
  "cv_adaptado": "El CV reescrito y optimizado para esta oferta. Destaca las skills que pide la oferta. Formato limpio con secciones claras. En español.",
  "carta": "Carta de presentación profesional y personalizada de 3 párrafos. Menciona la empresa por nombre. Conecta la experiencia del candidato con lo que piden. Tono cercano pero profesional. En español.",
  "match_score": 85,
  "keywords_match": ["Angular", "TypeScript"],
  "keywords_missing": ["RxJS"],
  "tips": ["Añade proyectos con RxJS", "Menciona experiencia en e-commerce"]
}`

  const raw = await callClaude(apiKey, [{ role: 'user', content: userMsg }], systemPrompt, 2000)
  const clean = raw.replace(/```json|```/g, '').trim()
  return JSON.parse(clean)
}

// Analiza una oferta y extrae información estructurada
async function analizarOferta(apiKey, textoOferta) {
  if (!apiKey) return null

  const systemPrompt = 'Extrae información de ofertas de trabajo. Responde SOLO JSON válido sin backticks.'

  const raw = await callClaude(apiKey, [{
    role: 'user',
    content: `Analiza esta oferta y extrae: {"empresa":"","titulo":"","salario_min":0,"salario_max":0,"remoto":false,"tags":[],"requisitos":[],"nice_to_have":[],"descripcion_breve":""}\n\n${textoOferta}`
  }], systemPrompt, 500)

  return JSON.parse(raw.replace(/```json|```/g, '').trim())
}

// Resume ejecutivo de todas las candidaturas para el dashboard
async function generarResumenSemanal(apiKey, stats) {
  if (!apiKey) return null

  const raw = await callClaude(apiKey, [{
    role: 'user',
    content: `Basándote en estas estadísticas de búsqueda de empleo: ${JSON.stringify(stats)}, 
    dame 3 consejos concretos y accionables para mejorar la tasa de respuesta. 
    Responde como array JSON: ["consejo1","consejo2","consejo3"]`
  }], '', 400)

  return JSON.parse(raw.replace(/```json|```/g, '').trim())
}

// Fallback demo cuando no hay API key
function demoAdaptarCV(cvBase, ofertaTexto) {
  const empresa = ofertaTexto.match(/en\s+([A-Z][^\n,]+)/)?.[1] || 'la empresa'
  const stacks = ['Angular', 'React', 'TypeScript', 'Node.js', 'Vue', 'Docker', 'MongoDB', 'Python']
  const found = stacks.filter(s => ofertaTexto.includes(s))

  return {
    cv_adaptado: `${cvBase}

[CV adaptado para ${empresa}]
Skills destacadas para esta oferta: ${found.join(', ')}

PROYECTOS RELEVANTES
• Shopify store (trabajo actual) — coincide con requisitos de e-commerce
• App con IA adaptativa — demuestra capacidad de aprendizaje rápido
• Pipeline Big Data — experiencia con stack moderno`,

    carta: `Estimado equipo de ${empresa},

Me dirijo a vosotros con gran interés por la posición anunciada. Actualmente trabajo como desarrollador frontend donde he ganado experiencia práctica con ${found.slice(0, 2).join(' y ')}, stack que coincide directamente con lo que buscáis.

A lo largo de mi formación he desarrollado proyectos desafiantes: desde una app de juego con IA adaptativa hasta una pipeline completa de Big Data, lo que me ha dado una visión amplia del desarrollo moderno. Me adapto rápido a nuevas tecnologías y disfruto trabajando en equipo con metodologías ágiles.

Estaré encantado de realizar una prueba técnica o ampliar cualquier punto. Muchas gracias por vuestra consideración.

Un saludo,
Antonio Oliveira García`,

    match_score: 75,
    keywords_match: found,
    keywords_missing: stacks.filter(s => !found.includes(s) && ofertaTexto.includes(s)),
    tips: [
      'Añade más proyectos personales con el stack pedido',
      'Incluye links a GitHub para demostrar código real',
      'Menciona experiencias concretas de trabajo en equipo'
    ]
  }
}

window.AI = { adaptarCV, analizarOferta, generarResumenSemanal, demoAdaptarCV }
