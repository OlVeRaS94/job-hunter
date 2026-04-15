const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, nativeImage, shell } = require('electron')
const path = require('path')
const fs = require('fs')

const isDev = process.argv.includes('--dev')

let mainWindow
let tray

// ─── DATA DIR ────────────────────────────────────────────────────────────────
const DATA_DIR = path.join(app.getPath('userData'), 'jobhunter-data')
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true })

const CONFIG_PATH = path.join(DATA_DIR, 'config.json')
const DB_PATH = path.join(DATA_DIR, 'jobhunter.db')

function loadConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) return JSON.parse(fs.readFileSync(CONFIG_PATH, 'utf8'))
  } catch (e) {}
  return {
    claudeApiKey: '',
    sources: { infojobs: true, linkedin: true, indeed: true, tecnoempleo: true },
    filters: { salarioMin: 18000, soloRemoto: true, soloJunior: true, stacks: 'Angular, React, TypeScript, Node.js' },
    notifications: { nuevasOfertas: true, recordatorios: true, resumenDiario: false },
    perfil: {
      nombre: 'Antonio Oliveira García',
      cv: '',
      linkedin: 'tonioliveiragarcia',
      github: 'OlVeRaS94'
    },
    syncInterval: 60
  }
}

function saveConfig(config) {
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2))
}

// ─── WINDOW ──────────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    frame: false,
    titleBarStyle: 'hidden',
    backgroundColor: '#0f0f13',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    icon: path.join(__dirname, 'src/assets/icon.png')
  })

  mainWindow.loadFile(path.join(__dirname, 'src/index.html'))

  if (isDev) {
    mainWindow.webContents.openDevTools()
  }

  mainWindow.on('close', (e) => {
    if (!app.isQuiting) {
      e.preventDefault()
      mainWindow.hide()
    }
  })
}

// ─── TRAY ─────────────────────────────────────────────────────────────────────
function createTray() {
  const iconPath = path.join(__dirname, 'src/assets/tray.png')
  const icon = fs.existsSync(iconPath)
    ? nativeImage.createFromPath(iconPath).resize({ width: 16, height: 16 })
    : nativeImage.createEmpty()

  tray = new Tray(icon)
  tray.setToolTip('JobHunter')
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir JobHunter', click: () => mainWindow.show() },
    { label: 'Sincronizar ahora', click: () => mainWindow.webContents.send('trigger-sync') },
    { type: 'separator' },
    { label: 'Salir', click: () => { app.isQuiting = true; app.quit() } }
  ]))
  tray.on('double-click', () => mainWindow.show())
}

// ─── IPC HANDLERS ────────────────────────────────────────────────────────────
ipcMain.handle('get-config', () => loadConfig())
ipcMain.handle('save-config', (_, config) => { saveConfig(config); return true })
ipcMain.handle('get-data-path', () => DATA_DIR)
ipcMain.handle('get-db-path', () => DB_PATH)

ipcMain.handle('open-external', (_, url) => shell.openExternal(url))

ipcMain.handle('show-notification', (_, { title, body }) => {
  if (Notification.isSupported()) {
    new Notification({ title, body }).show()
  }
})

ipcMain.handle('window-minimize', () => mainWindow.minimize())
ipcMain.handle('window-maximize', () => {
  mainWindow.isMaximized() ? mainWindow.unmaximize() : mainWindow.maximize()
})
ipcMain.handle('window-close', () => mainWindow.hide())

ipcMain.handle('save-file', async (_, { content, filename, type }) => {
  const { dialog } = require('electron')
  const result = await dialog.showSaveDialog(mainWindow, {
    defaultPath: filename,
    filters: type === 'pdf'
      ? [{ name: 'PDF', extensions: ['pdf'] }]
      : [{ name: 'Word', extensions: ['docx'] }]
  })
  if (!result.canceled && result.filePath) {
    fs.writeFileSync(result.filePath, content)
    return result.filePath
  }
  return null
})

// ─── APP LIFECYCLE ────────────────────────────────────────────────────────────
app.whenReady().then(() => {
  createWindow()
  createTray()

  // Auto-sync interval
  const config = loadConfig()
  const mins = config.syncInterval || 60
  setInterval(() => {
    if (mainWindow) mainWindow.webContents.send('trigger-sync')
  }, mins * 60 * 1000)
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})
