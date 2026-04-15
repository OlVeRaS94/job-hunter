// src/services/db.js
// SQLite database layer — all persistence logic lives here

let db = null

function getDb() {
  if (db) return db
  try {
    const Database = require('better-sqlite3')
    const dbPath = window._dbPath || ':memory:'
    db = new Database(dbPath)
    db.pragma('journal_mode = WAL')
    initSchema(db)
    return db
  } catch (e) {
    console.warn('SQLite no disponible, usando memoria:', e.message)
    return null
  }
}

function initSchema(db) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS ofertas (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      titulo      TEXT NOT NULL,
      empresa     TEXT,
      ubicacion   TEXT,
      salario_min INTEGER,
      salario_max INTEGER,
      remoto      INTEGER DEFAULT 0,
      tags        TEXT,
      url         TEXT UNIQUE,
      fuente      TEXT,
      descripcion TEXT,
      fecha_pub   TEXT,
      fecha_scrap TEXT DEFAULT (datetime('now')),
      guardada    INTEGER DEFAULT 0,
      vista       INTEGER DEFAULT 0
    );

    CREATE TABLE IF NOT EXISTS candidaturas (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      oferta_id   INTEGER REFERENCES ofertas(id),
      titulo      TEXT NOT NULL,
      empresa     TEXT,
      estado      TEXT DEFAULT 'guardada',
      notas       TEXT,
      tags        TEXT,
      fecha_add   TEXT DEFAULT (datetime('now')),
      fecha_upd   TEXT DEFAULT (datetime('now')),
      fecha_entrevista TEXT,
      contacto    TEXT,
      url         TEXT
    );

    CREATE TABLE IF NOT EXISTS cv_generados (
      id          INTEGER PRIMARY KEY AUTOINCREMENT,
      candidatura_id INTEGER REFERENCES candidaturas(id),
      oferta_texto TEXT,
      cv_base     TEXT,
      cv_adaptado TEXT,
      carta       TEXT,
      fecha       TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_ofertas_fuente ON ofertas(fuente);
    CREATE INDEX IF NOT EXISTS idx_ofertas_remoto ON ofertas(remoto);
    CREATE INDEX IF NOT EXISTS idx_candidaturas_estado ON candidaturas(estado);
  `)
}

// ─── OFERTAS ─────────────────────────────────────────────────────────────────
const Ofertas = {
  getAll(filters = {}) {
    const d = getDb()
    if (!d) return []
    let sql = 'SELECT * FROM ofertas WHERE 1=1'
    const params = []
    if (filters.remoto) { sql += ' AND remoto = 1'; }
    if (filters.salarioMin) { sql += ' AND (salario_min >= ? OR salario_min IS NULL)'; params.push(filters.salarioMin) }
    if (filters.stack) { sql += ' AND tags LIKE ?'; params.push(`%${filters.stack}%`) }
    if (filters.search) { sql += ' AND (titulo LIKE ? OR empresa LIKE ? OR tags LIKE ?)'; params.push(`%${filters.search}%`, `%${filters.search}%`, `%${filters.search}%`) }
    sql += ' ORDER BY fecha_scrap DESC LIMIT 200'
    return d.prepare(sql).all(...params)
  },

  insert(o) {
    const d = getDb()
    if (!d) return null
    try {
      return d.prepare(`
        INSERT OR IGNORE INTO ofertas (titulo,empresa,ubicacion,salario_min,salario_max,remoto,tags,url,fuente,descripcion,fecha_pub)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)
      `).run(o.titulo, o.empresa, o.ubicacion, o.salarioMin, o.salarioMax, o.remoto ? 1 : 0, JSON.stringify(o.tags || []), o.url, o.fuente, o.descripcion, o.fechaPub)
    } catch (e) { return null }
  },

  markVista(id) {
    const d = getDb()
    if (d) d.prepare('UPDATE ofertas SET vista=1 WHERE id=?').run(id)
  },

  toggleGuardada(id) {
    const d = getDb()
    if (d) d.prepare('UPDATE ofertas SET guardada = 1 - guardada WHERE id=?').run(id)
  },

  count() {
    const d = getDb()
    return d ? d.prepare('SELECT COUNT(*) as n FROM ofertas').get().n : 0
  }
}

// ─── CANDIDATURAS ────────────────────────────────────────────────────────────
const Candidaturas = {
  getAll() {
    const d = getDb()
    return d ? d.prepare('SELECT * FROM candidaturas ORDER BY fecha_upd DESC').all() : []
  },

  getByEstado(estado) {
    const d = getDb()
    return d ? d.prepare('SELECT * FROM candidaturas WHERE estado=? ORDER BY fecha_upd DESC').all(estado) : []
  },

  insert(c) {
    const d = getDb()
    if (!d) return null
    return d.prepare(`
      INSERT INTO candidaturas (oferta_id,titulo,empresa,estado,notas,tags,url)
      VALUES (?,?,?,?,?,?,?)
    `).run(c.ofertaId || null, c.titulo, c.empresa, c.estado || 'guardada', c.notas || '', JSON.stringify(c.tags || []), c.url || '')
  },

  updateEstado(id, estado) {
    const d = getDb()
    if (d) d.prepare("UPDATE candidaturas SET estado=?, fecha_upd=datetime('now') WHERE id=?").run(estado, id)
  },

  updateNotas(id, notas) {
    const d = getDb()
    if (d) d.prepare("UPDATE candidaturas SET notas=?, fecha_upd=datetime('now') WHERE id=?").run(notas, id)
  },

  delete(id) {
    const d = getDb()
    if (d) d.prepare('DELETE FROM candidaturas WHERE id=?').run(id)
  },

  stats() {
    const d = getDb()
    if (!d) return {}
    const rows = d.prepare('SELECT estado, COUNT(*) as n FROM candidaturas GROUP BY estado').all()
    return Object.fromEntries(rows.map(r => [r.estado, r.n]))
  }
}

// ─── CV GENERADOS ─────────────────────────────────────────────────────────────
const CVGenerados = {
  save(data) {
    const d = getDb()
    if (!d) return null
    return d.prepare(`
      INSERT INTO cv_generados (candidatura_id, oferta_texto, cv_base, cv_adaptado, carta)
      VALUES (?,?,?,?,?)
    `).run(data.candidaturaId || null, data.ofertaTexto, data.cvBase, data.cvAdaptado, data.carta)
  },

  getLast(n = 10) {
    const d = getDb()
    return d ? d.prepare('SELECT * FROM cv_generados ORDER BY fecha DESC LIMIT ?').all(n) : []
  }
}

// Export como módulo simple (no ES modules para compatibilidad Electron renderer)
window.DB = { Ofertas, Candidaturas, CVGenerados }
