// src/services/scraper.js
// Web scraping con Playwright — corre en el proceso renderer via IPC
// En producción esto debería ir en el main process para evitar bloquear UI

const SOURCES = {
  infojobs: {
    name: 'InfoJobs',
    buildUrl: (query, filters) => {
      const base = 'https://www.infojobs.net/ofertas-trabajo'
      const params = new URLSearchParams()
      if (query) params.set('keyword', query)
      if (filters.remoto) params.set('teleworking', '1')
      return `${base}?${params.toString()}`
    },
    parseCards: (doc) => {
      const cards = doc.querySelectorAll('[data-testid="offer-list-item"], .ij-OfferCardContent, li[data-id]')
      return Array.from(cards).slice(0, 20).map(card => ({
        titulo: card.querySelector('h2, .ij-OfferCardContent-title, [class*="title"]')?.textContent?.trim() || '',
        empresa: card.querySelector('[class*="company"], [class*="employer"]')?.textContent?.trim() || '',
        ubicacion: card.querySelector('[class*="location"], [class*="city"]')?.textContent?.trim() || '',
        salario: card.querySelector('[class*="salary"], [class*="salario"]')?.textContent?.trim() || '',
        url: card.querySelector('a')?.href || '',
        tags: Array.from(card.querySelectorAll('[class*="tag"], [class*="skill"]')).map(t => t.textContent.trim()).filter(Boolean),
        fuente: 'InfoJobs'
      })).filter(o => o.titulo)
    }
  },

  indeed: {
    name: 'Indeed',
    buildUrl: (query, filters) => {
      const params = new URLSearchParams({ q: query || 'desarrollador junior', l: 'España' })
      if (filters.remoto) params.set('remotejob', '1')
      return `https://es.indeed.com/jobs?${params.toString()}`
    },
    parseCards: (doc) => {
      const cards = doc.querySelectorAll('.job_seen_beacon, [data-testid="slider_item"], .resultContent')
      return Array.from(cards).slice(0, 20).map(card => ({
        titulo: card.querySelector('[data-testid="jobTitle"] span, .jobTitle span, h2 a span')?.textContent?.trim() || '',
        empresa: card.querySelector('[data-testid="company-name"], .companyName')?.textContent?.trim() || '',
        ubicacion: card.querySelector('[data-testid="text-location"], .companyLocation')?.textContent?.trim() || '',
        salario: card.querySelector('[data-testid="attribute_snippet_testid"], .salary-snippet')?.textContent?.trim() || '',
        url: (() => { const a = card.querySelector('a[id^="job_"]'); return a ? 'https://es.indeed.com' + a.getAttribute('href') : '' })(),
        tags: [],
        fuente: 'Indeed'
      })).filter(o => o.titulo)
    }
  },

  tecnoempleo: {
    name: 'Tecnoempleo',
    buildUrl: (query) => `https://www.tecnoempleo.com/busqueda-empleo.php?te=${encodeURIComponent(query || 'javascript junior')}`,
    parseCards: (doc) => {
      const cards = doc.querySelectorAll('.oferta, .job-offer, article.offer')
      return Array.from(cards).slice(0, 20).map(card => ({
        titulo: card.querySelector('h2, h3, .job-title, .oferta-title')?.textContent?.trim() || '',
        empresa: card.querySelector('.empresa, .company, .employer')?.textContent?.trim() || '',
        ubicacion: card.querySelector('.ubicacion, .location, .city')?.textContent?.trim() || '',
        salario: card.querySelector('.salario, .salary')?.textContent?.trim() || '',
        url: (() => { const a = card.querySelector('a'); return a?.href ? (a.href.startsWith('http') ? a.href : 'https://www.tecnoempleo.com' + a.getAttribute('href')) : '' })(),
        tags: Array.from(card.querySelectorAll('.tecnologia, .tag, .skill, .tech')).map(t => t.textContent.trim()).filter(Boolean),
        fuente: 'Tecnoempleo'
      })).filter(o => o.titulo)
    }
  }
}

// Parsea salario de texto a rango numérico
function parseSalario(texto) {
  if (!texto) return { min: null, max: null }
  const nums = texto.match(/\d[\d.]*(?:\.\d+)?/g)?.map(n => parseInt(n.replace('.', ''))) || []
  if (nums.length >= 2) return { min: Math.min(...nums), max: Math.max(...nums) }
  if (nums.length === 1) return { min: nums[0], max: nums[0] }
  return { min: null, max: null }
}

// Detecta si es remoto
function isRemoto(texto = '') {
  return /remoto|teletrabajo|remote|home|desde casa/i.test(texto)
}

// Normaliza una oferta cruda al esquema de BD
function normalizeOferta(raw) {
  const sal = parseSalario(raw.salario)
  return {
    titulo: raw.titulo,
    empresa: raw.empresa || 'Desconocida',
    ubicacion: raw.ubicacion || '',
    salarioMin: sal.min,
    salarioMax: sal.max,
    remoto: isRemoto(raw.titulo + ' ' + raw.ubicacion + ' ' + raw.salario),
    tags: Array.isArray(raw.tags) ? raw.tags : [],
    url: raw.url || '',
    fuente: raw.fuente,
    descripcion: raw.descripcion || '',
    fechaPub: raw.fechaPub || new Date().toISOString()
  }
}

// Scraping real via fetch + DOMParser (no Playwright en renderer)
// Nota: en producción mover a main process con Playwright para evitar CORS
async function scrapeSource(sourceKey, query, filters) {
  const source = SOURCES[sourceKey]
  if (!source) return []

  try {
    const url = source.buildUrl(query, filters)
    const res = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Accept-Language': 'es-ES,es;q=0.9'
      }
    })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    const html = await res.text()
    const doc = new DOMParser().parseFromString(html, 'text/html')
    return source.parseCards(doc).map(normalizeOferta)
  } catch (e) {
    console.warn(`[scraper] ${sourceKey} falló:`, e.message)
    return []
  }
}

// Scraping en paralelo de todas las fuentes activas
async function scrapeAll(config, onProgress) {
  const { sources = {}, filters = {}, perfil = {} } = config
  const query = perfil.busqueda || 'desarrollador javascript junior'
  const activeSources = Object.entries(sources).filter(([, v]) => v).map(([k]) => k)

  const results = []
  let done = 0

  await Promise.allSettled(
    activeSources.map(async (key) => {
      const ofertas = await scrapeSource(key, query, filters)
      results.push(...ofertas)
      done++
      if (onProgress) onProgress({ done, total: activeSources.length, source: key, found: ofertas.length })
    })
  )

  // Deduplicar por URL
  const seen = new Set()
  return results.filter(o => {
    if (!o.url || seen.has(o.url)) return !o.url // si no tiene URL, mantener
    seen.add(o.url)
    return true
  })
}

// Datos de demo para cuando el scraping falla (CORS en dev, etc.)
function getDemoOfertas() {
  return [
    { titulo: 'Frontend Developer (Angular)', empresa: 'GreenFuture Tech', ubicacion: 'Valencia', salarioMin: 22000, salarioMax: 28000, remoto: true, tags: ['Angular', 'TypeScript', 'RxJS'], url: 'https://infojobs.net/demo1', fuente: 'InfoJobs', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Junior Full Stack Developer', empresa: 'Novabyte Solutions', ubicacion: 'Barcelona (Híbrido)', salarioMin: 20000, salarioMax: 25000, remoto: false, tags: ['Node.js', 'React', 'MongoDB'], url: 'https://linkedin.com/demo2', fuente: 'LinkedIn', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Desarrollador JavaScript Junior', empresa: 'Conecta360', ubicacion: 'Remoto (España)', salarioMin: 18000, salarioMax: 24000, remoto: true, tags: ['JavaScript', 'Vue.js'], url: 'https://indeed.com/demo3', fuente: 'Indeed', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Frontend Engineer — Angular / React', empresa: 'Devxtra', ubicacion: 'Madrid (Remoto parcial)', salarioMin: 24000, salarioMax: 32000, remoto: false, tags: ['Angular', 'React', 'Jest'], url: 'https://tecnoempleo.com/demo4', fuente: 'Tecnoempleo', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Junior Developer — Microservicios', empresa: 'SkyEdge Labs', ubicacion: 'Valencia', salarioMin: 21000, salarioMax: 27000, remoto: false, tags: ['Node.js', 'Docker', 'Kubernetes'], url: 'https://infojobs.net/demo5', fuente: 'InfoJobs', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Desarrollador Angular Mid', empresa: 'Fintech Corp', ubicacion: 'Madrid', salarioMin: 26000, salarioMax: 34000, remoto: true, tags: ['Angular', 'TypeScript', 'RxJS', 'NgRx'], url: 'https://linkedin.com/demo6', fuente: 'LinkedIn', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'React Developer Junior', empresa: 'Startup XYZ', ubicacion: 'Barcelona', salarioMin: 19000, salarioMax: 23000, remoto: true, tags: ['React', 'Redux', 'TypeScript'], url: 'https://indeed.com/demo7', fuente: 'Indeed', descripcion: '', fechaPub: new Date().toISOString() },
    { titulo: 'Web Developer — Shopify', empresa: 'Agencia E-com', ubicacion: 'Remoto', salarioMin: 20000, salarioMax: 26000, remoto: true, tags: ['Shopify', 'Liquid', 'JavaScript'], url: 'https://tecnoempleo.com/demo8', fuente: 'Tecnoempleo', descripcion: '', fechaPub: new Date().toISOString() },
  ]
}

window.Scraper = { scrapeAll, getDemoOfertas, scrapeSource }
