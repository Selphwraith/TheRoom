'use strict';
// Hornfall: the one bridge between the game page and the PC app.
// The page stays sandboxed with no Node access. It sees only window.hornfallDesktop,
// and the game checks for that object, so the same page runs in a browser and on a phone.
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('hornfallDesktop', {
  isDesktop: true,
  setFullscreen: (on) => ipcRenderer.send('hf:set-fullscreen', !!on),
  isFullscreen: () => ipcRenderer.invoke('hf:get-fullscreen'),
  onFullscreen: (cb) => { ipcRenderer.on('hf:fullscreen', (_e, v) => { try { cb(!!v); } catch (e) {} }); },
  quit: () => ipcRenderer.send('hf:quit'),
});
