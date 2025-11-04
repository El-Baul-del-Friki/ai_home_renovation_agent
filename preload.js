// preload.js

const { contextBridge, ipcRenderer } = require('electron');

// Expone un objeto 'electronAPI' al proceso Renderer (Svelte)
contextBridge.exposeInMainWorld('electronAPI', {
  // 1. Funciones para enviar mensajes al Proceso Main
  // Puedes llamar a esta función en Svelte: window.electronAPI.sendMessage('Hola desde Svelte')
  sendMessage: (message) => ipcRenderer.send('to-main', message),

  // 2. Funciones para obtener información del sistema
  // Puedes llamar a esta función en Svelte: window.electronAPI.getPlatform()
  getPlatform: () => process.platform,

  // 3. Funciones que esperan una respuesta (ej. para abrir un diálogo de archivo)
  // El Proceso Main debe responder usando event.reply('from-main', data)
  invokeMain: (channel, data) => ipcRenderer.invoke(channel, data),

  // 4. Exponer utilidades o versiones
  versions: {
    node: () => process.versions.node,
    chrome: () => process.versions.chrome,
    electron: () => process.versions.electron,
  }
});