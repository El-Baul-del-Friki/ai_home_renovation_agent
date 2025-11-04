// electron.cjs

const { app, BrowserWindow } = require('electron/main');
const path = require('node:path');

// 1. Determina si estamos en modo de desarrollo
// Usaremos la variable de entorno NODE_ENV
const isDev = process.env.NODE_ENV === 'development';

function createWindow() {
  const win = new BrowserWindow({
    width: 1000,
    height: 700,
    webPreferences: {
      // Necesario para Node.js y Electron API en el proceso Renderer
      contextIsolation: false,
      nodeIntegration: true,
      preload: path.join(__dirname, 'preload.js') // Si tienes un archivo preload
    },
  });

  if (isDev) {
    // 💡 MODO DESARROLLO: Carga la URL del servidor Vite (típicamente 5173)
    // Se asume que Vite está corriendo en http://localhost:5173
    win.loadURL('http://localhost:5173');

    // Opcional: Abre DevTools para el debugging
    win.webContents.openDevTools();

  } else {
    // 📦 MODO PRODUCCIÓN: Carga el archivo HTML compilado en 'dist'
    // Asegúrate de que tu script 'build' compile Svelte a 'dist'
    win.loadFile(path.join(__dirname, 'dist', 'index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});