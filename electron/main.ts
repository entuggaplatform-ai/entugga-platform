import { app, BrowserWindow, shell, session, protocol, net } from 'electron';
import path from 'path';
import { pathToFileURL } from 'url';
import { autoUpdater } from 'electron-updater';

// Register scheme as privileged before app is ready
// This is critical for Next.js 16 to handle relative paths and fetch calls correctly
protocol.registerSchemesAsPrivileged([
  { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);

export default class Main {
  static mainWindow: BrowserWindow | null = null;
  static application: Electron.App;
  static BrowserWindow: typeof BrowserWindow;

  private static onWindowAllClosed() {
    if (process.platform !== 'darwin') {
      Main.application.quit();
    }
  }

  private static onClose() {
    Main.mainWindow = null;
  }

  private static async onReady() {
    // ─── CORS & Firebase Fix: Spoof Headers ───
    // Firebase Auth and other Google APIs require a valid web origin.
    // We spoof the Origin and Referer to 'http://localhost:3000' (which should be in your Firebase Authorized Domains)
    // to allow the packaged app to authenticate correctly.
    session.defaultSession.webRequest.onBeforeSendHeaders(
      {
        urls: [
          'https://*.googleapis.com/*',
          'https://*.firebaseio.com/*',
          'https://*.firebaseapp.com/*',
          'https://*.firebase.com/*',
          'https://identitytoolkit.googleapis.com/*',
          'https://securetoken.googleapis.com/*',
        ],
      },
      (details, callback) => {
        // Force the origin to an authorized domain
        details.requestHeaders['Origin'] = 'http://localhost:3000';
        details.requestHeaders['Referer'] = 'http://localhost:3000/';
        callback({ requestHeaders: details.requestHeaders });
      }
    );

    session.defaultSession.webRequest.onHeadersReceived(
      {
        urls: [
          'https://*.googleapis.com/*',
          'https://*.gstatic.com/*',
          'https://firebasestorage.googleapis.com/*',
          'https://storage.googleapis.com/*',
          'https://*.firebaseio.com/*',
          'https://*.firebaseapp.com/*',
          'https://identitytoolkit.googleapis.com/*',
          'https://securetoken.googleapis.com/*',
        ],
      },
      (details, callback) => {
        const responseHeaders = { ...details.responseHeaders };
        
        // Ensure CORS headers are present and permissive
        responseHeaders['Access-Control-Allow-Origin'] = ['*'];
        responseHeaders['Access-Control-Allow-Methods'] = ['GET, HEAD, OPTIONS, POST, PUT, DELETE'];
        responseHeaders['Access-Control-Allow-Headers'] = ['*'];
        responseHeaders['Access-Control-Expose-Headers'] = ['*'];

        // Remove CSP headers that might block Firebase if present
        delete responseHeaders['content-security-policy'];
        delete responseHeaders['content-security-policy-report-only'];

        callback({ responseHeaders });
      }
    );

    // ─── Protocol Handler: Serve Next.js static files ───
    // This replaces registerFileProtocol with the modern protocol.handle API (Electron 25+)
    protocol.handle('app', async (request) => {
      const url = new URL(request.url);
      
      // Clean up the URL: Next.js often uses app://-/path
      let decodedUrl = decodeURIComponent(url.pathname);
      if (decodedUrl.startsWith('/-')) decodedUrl = decodedUrl.substring(2);
      if (decodedUrl === '/' || decodedUrl === '') decodedUrl = '/index.html';
      
      // Determine the base directory for the 'out' folder
      const baseDir = path.join(app.getAppPath(), 'out');
        
      let absolutePath = path.join(baseDir, decodedUrl);
      
      // Next.js static export routing: append .html if no extension exists
      if (!path.extname(absolutePath)) {
        absolutePath += '.html';
      }
      
      return net.fetch(pathToFileURL(absolutePath).toString());
    });

    Main.createWindow();

    // Auto-updater
    if (app.isPackaged) {
      autoUpdater.checkForUpdatesAndNotify();
    }
  }

  private static createWindow() {
    Main.mainWindow = new Main.BrowserWindow({
      width: 1280,
      height: 800,
      minWidth: 800,
      minHeight: 600,
      icon: path.join(app.getAppPath(), 'assets', 'icons', 'icon.ico'),
      webPreferences: {
        preload: path.join(app.getAppPath(), 'dist-electron', 'preload.js'),
        contextIsolation: true,
        nodeIntegration: false,
        nativeWindowOpen: true,
      } as any,
      show: false,
    });

    const isDev = !app.isPackaged;
    if (isDev) {
      Main.mainWindow.loadURL('http://localhost:3000');
      Main.mainWindow.webContents.openDevTools();
    } else {
      Main.mainWindow.loadURL('app://index.html');
    }

    Main.mainWindow.once('ready-to-show', () => {
      Main.mainWindow?.show();
    });

    Main.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
      shell.openExternal(url);
      return { action: 'deny' };
    });

    Main.mainWindow.on('closed', Main.onClose);

    // Allow opening DevTools in production for debugging
    Main.mainWindow.webContents.on('before-input-event', (event, input) => {
      if (input.control && input.shift && input.key.toLowerCase() === 'i') {
        Main.mainWindow?.webContents.openDevTools();
        event.preventDefault();
      }
    });
  }

  static main(electronApp: Electron.App, browserWindow: typeof BrowserWindow) {
    Main.application = electronApp;
    Main.BrowserWindow = browserWindow;
    
    Main.application.on('window-all-closed', Main.onWindowAllClosed);
    Main.application.on('ready', Main.onReady);
    
    Main.application.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) Main.createWindow();
    });
  }
}

// Entry point initialization (Pattern from appsetup.md)
Main.main(app, BrowserWindow);
