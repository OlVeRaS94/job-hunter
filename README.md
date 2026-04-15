# JobHunter 🎯

App de escritorio para Windows que automatiza tu búsqueda de empleo.

## ¿Qué hace?

- **Scraping automático** de InfoJobs, Indeed y Tecnoempleo
- **Kanban** de candidaturas con drag & drop (Guardada → Aplicada → Entrevista → Oferta)
- **CV adaptado por IA** — pega la oferta, Claude adapta tu CV y genera la carta
- **Analíticas** — tasa de respuesta, embudo, stacks más pedidos, fuentes
- **Notificaciones** de Windows cuando hay nuevas ofertas

## Instalación

### Requisitos

- **Node.js** 18+ → [nodejs.org](https://nodejs.org)
- **Git** → [git-scm.com](https://git-scm.com)
- **Claude API Key** (opcional, para generar CVs) → [console.anthropic.com](https://console.anthropic.com)

### Pasos

```bash
# 1. Clona el repo
git clone <tu-repo>/jobhunter.git
cd jobhunter

# 2. Instala dependencias
npm install

# 3. Arranca la app
npm start
```

### Primera vez

1. Abre la app
2. Ve a **⚙️ Configuración**
3. Añade tu Claude API Key (para CV con IA)
4. Ajusta los filtros (salario mínimo, remoto, stacks)
5. Pulsa **↻ Sincronizar** en la barra superior

## Build para distribución

```bash
# Genera un instalador .exe
npm run build
# El .exe aparece en dist/
```

## Estructura del proyecto

```
jobhunter/
├── main.js              # Proceso principal Electron
├── preload.js           # Bridge IPC seguro
├── package.json
└── src/
    ├── index.html       # Ventana principal
    ├── app.js           # Controlador principal
    ├── styles/
    │   ├── main.css     # Design system
    │   └── views.css    # Estilos por vista
    ├── services/
    │   ├── db.js        # SQLite (ofertas, candidaturas, CVs)
    │   ├── scraper.js   # Web scraping
    │   └── ai.js        # Claude API
    └── views/
        ├── ofertas.js   # Lista de ofertas
        ├── kanban.js    # Tablero kanban
        ├── cv.js        # Generador CV+carta
        ├── stats.js     # Analíticas
        └── config.js    # Configuración
```

## Stack

| Tecnología | Uso |
|------------|-----|
| Electron 29 | Shell de escritorio Windows |
| JavaScript (vanilla) | Renderer sin bundler |
| CSS Variables | Design system dark theme |
| SQLite (better-sqlite3) | Persistencia local |
| Claude API (claude-opus-4-5) | Adaptación de CVs |
| DM Sans + DM Mono | Tipografía |

## Próximas features

- [ ] Export CV a PDF/DOCX
- [ ] Integración LinkedIn (OAuth)
- [ ] Recordatorios de seguimiento
- [ ] Sync con Google Calendar para entrevistas
- [ ] Dark/light mode toggle
- [ ] Exportar candidaturas a Excel

## Contribuir

```bash
# Dev mode (con DevTools)
npm run dev
```

---

Hecho por **Toni Oliveira García** — [GitHub](https://github.com/OlVeRaS94) · [LinkedIn](https://linkedin.com/in/tonioliveiragarcia)
