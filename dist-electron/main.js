"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const electron_1 = require("electron");
const path_1 = __importDefault(require("path"));
const url_1 = require("url");
const electron_updater_1 = require("electron-updater");
// Register scheme as privileged before app is ready
// This is critical for Next.js 16 to handle relative paths and fetch calls correctly
electron_1.protocol.registerSchemesAsPrivileged([
    { scheme: 'app', privileges: { standard: true, secure: true, supportFetchAPI: true } }
]);
class Main {
    static onWindowAllClosed() {
        if (process.platform !== 'darwin') {
            Main.application.quit();
        }
    }
    static onClose() {
        Main.mainWindow = null;
    }
    static async onReady() {
        // ─── CORS & Firebase Fix: Spoof Headers ───
        // Firebase Auth and other Google APIs require a valid web origin.
        // We spoof the Origin and Referer to 'http://localhost:3000' (which should be in your Firebase Authorized Domains)
        // to allow the packaged app to authenticate correctly.
        electron_1.session.defaultSession.webRequest.onBeforeSendHeaders({
            urls: [
                'https://*.googleapis.com/*',
                'https://*.firebaseio.com/*',
                'https://*.firebaseapp.com/*',
                'https://*.firebase.com/*',
                'https://identitytoolkit.googleapis.com/*',
                'https://securetoken.googleapis.com/*',
            ],
        }, (details, callback) => {
            // Force the origin to an authorized domain
            details.requestHeaders['Origin'] = 'http://localhost:3000';
            details.requestHeaders['Referer'] = 'http://localhost:3000/';
            callback({ requestHeaders: details.requestHeaders });
        });
        electron_1.session.defaultSession.webRequest.onHeadersReceived({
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
        }, (details, callback) => {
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
        });
        // ─── Protocol Handler: Serve Next.js static files ───
        // This replaces registerFileProtocol with the modern protocol.handle API (Electron 25+)
        electron_1.protocol.handle('app', async (request) => {
            const url = new URL(request.url);
            // Clean up the URL: Next.js often uses app://-/path
            let decodedUrl = decodeURIComponent(url.pathname);
            if (decodedUrl.startsWith('/-'))
                decodedUrl = decodedUrl.substring(2);
            if (decodedUrl === '/' || decodedUrl === '')
                decodedUrl = '/index.html';
            // Determine the base directory for the 'out' folder
            const baseDir = path_1.default.join(electron_1.app.getAppPath(), 'out');
            let absolutePath = path_1.default.join(baseDir, decodedUrl);
            // Next.js static export routing: append .html if no extension exists
            if (!path_1.default.extname(absolutePath)) {
                absolutePath += '.html';
            }
            return electron_1.net.fetch((0, url_1.pathToFileURL)(absolutePath).toString());
        });
        Main.createWindow();
        // Auto-updater
        if (electron_1.app.isPackaged) {
            electron_updater_1.autoUpdater.checkForUpdatesAndNotify();
        }
    }
    static createWindow() {
        Main.mainWindow = new Main.BrowserWindow({
            width: 1280,
            height: 800,
            minWidth: 800,
            minHeight: 600,
            icon: path_1.default.join(electron_1.app.getAppPath(), 'assets', 'icons', 'icon.ico'),
            webPreferences: {
                preload: path_1.default.join(electron_1.app.getAppPath(), 'dist-electron', 'preload.js'),
                contextIsolation: true,
                nodeIntegration: false,
                nativeWindowOpen: true,
            },
            show: false,
        });
        const isDev = !electron_1.app.isPackaged;
        if (isDev) {
            Main.mainWindow.loadURL('http://localhost:3000');
            Main.mainWindow.webContents.openDevTools();
        }
        else {
            Main.mainWindow.loadURL('app://index.html');
        }
        Main.mainWindow.once('ready-to-show', () => {
            Main.mainWindow?.show();
        });
        Main.mainWindow.webContents.setWindowOpenHandler(({ url }) => {
            electron_1.shell.openExternal(url);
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
    static main(electronApp, browserWindow) {
        Main.application = electronApp;
        Main.BrowserWindow = browserWindow;
        Main.application.on('window-all-closed', Main.onWindowAllClosed);
        Main.application.on('ready', Main.onReady);
        Main.application.on('activate', () => {
            if (electron_1.BrowserWindow.getAllWindows().length === 0)
                Main.createWindow();
        });
    }
}
Main.mainWindow = null;
exports.default = Main;
// Entry point initialization (Pattern from appsetup.md)
Main.main(electron_1.app, electron_1.BrowserWindow);
//# sourceMappingURL=main.js.map