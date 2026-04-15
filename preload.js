const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('electron', {
  // Config
  getConfig: () => ipcRenderer.invoke('get-config'),
  saveConfig: (config) => ipcRenderer.invoke('save-config', config),
  getDbPath: () => ipcRenderer.invoke('get-db-path'),

  // Window controls
  minimize: () => ipcRenderer.invoke('window-minimize'),
  maximize: () => ipcRenderer.invoke('window-maximize'),
  close: () => ipcRenderer.invoke('window-close'),

  // Utilities
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  showNotification: (opts) => ipcRenderer.invoke('show-notification', opts),
  saveFile: (opts) => ipcRenderer.invoke('save-file', opts),

  // Events from main process
  onTriggerSync: (cb) => ipcRenderer.on('trigger-sync', cb),
  removeAllListeners: (ch) => ipcRenderer.removeAllListeners(ch)
})
