"use strict";
// preload.js
// Context bridge between Electron main process and renderer (web app)
// Firebase SDK operates entirely in the renderer — no changes needed there.
// Add any Electron-specific APIs here if needed in future.
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('__ELECTRON__', true);
contextBridge.exposeInMainWorld('electronAPI', {
    platform: process.platform,
});
//# sourceMappingURL=preload.js.map