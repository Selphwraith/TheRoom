'use strict';
// Hornfall — Electron shell.
// The game itself is the untouched web bundle in www/ (built from
// ../labyrinth.html by scripts/build-www.js). This file only makes a window.
const { app, BrowserWindow, Menu, ipcMain, screen } = require('electron');
const path = require('path');
const fs = require('fs');

// The game was first packaged as "The Labyrinth". Electron keeps localStorage (every
// save, profile and leaderboard) in a folder named after the app, so pin that folder
// to the old name. Without this, renaming the app would start every PC player on an
// empty save. Do not change this string.
app.setPath('userData', path.join(app.getPath('appData'), 'The Labyrinth'));

// LAB_SMOKE=1: boot, probe the game booted correctly, print a verdict, exit.
// Used by automated verification — keep it cheap and side-effect free.
const SMOKE = process.env.LAB_SMOKE === '1';

// Where the window was last time: size, place, maximised, fullscreen. Kept beside the saves.
const STATE_FILE = () => path.join(app.getPath('userData'), 'window-state.json');
function readState() {
  try { const o = JSON.parse(fs.readFileSync(STATE_FILE(), 'utf8')); return (o && typeof o === 'object') ? o : {}; }
  catch (e) { return {}; }
}
function writeState(win) {
  try {
    const st = { maximized: win.isMaximized(), fullscreen: win.isFullScreen(), bounds: win.getNormalBounds() };
    fs.writeFileSync(STATE_FILE(), JSON.stringify(st));
  } catch (e) { /* a lost window size is not worth a crash */ }
}
// A saved place counts only if it is still on a screen that is plugged in.
function boundsOnScreen(b) {
  if (!b || !(b.width > 300) || !(b.height > 300)) return false;
  return screen.getAllDisplays().some((d) => {
    const a = d.workArea;
    return b.x < a.x + a.width - 80 && b.x + b.width > a.x + 80 && b.y < a.y + a.height - 80 && b.y >= a.y - 10;
  });
}

function createWindow() {
  const st = readState();
  const area = screen.getPrimaryDisplay().workAreaSize;
  const keep = boundsOnScreen(st.bounds);
  // First run: a window that fits any screen, then maximised. (It used to open 1000 by 1080,
  // taller than a 1080p screen can show under the taskbar.)
  const size = keep ? st.bounds : { width: Math.min(1280, area.width), height: Math.min(800, area.height) };
  const win = new BrowserWindow({
    ...size,
    minWidth: 720,
    minHeight: 620,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: '#0a0806',
    title: 'Hornfall',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });
  Menu.setApplicationMenu(null);

  if (!SMOKE) {
    if (st.maximized !== false) win.maximize();   // maximised unless he chose a smaller window last time
    if (st.fullscreen) win.setFullScreen(true);
    win.show();
  }
  win.on('close', () => { if (!SMOKE) writeState(win); });

  // F11 fullscreen toggle (no menu = no default accelerator). Alt and Enter is handled by the page.
  win.webContents.on('before-input-event', (e, input) => {
    if (input.type === 'keyDown' && input.key === 'F11') {
      win.setFullScreen(!win.isFullScreen());
      e.preventDefault();
    }
  });
  // The page's SETTINGS screen asks for these through preload.js
  const tell = () => { try { win.webContents.send('hf:fullscreen', win.isFullScreen()); } catch (e) {} };
  win.on('enter-full-screen', tell);
  win.on('leave-full-screen', tell);
  ipcMain.on('hf:set-fullscreen', (_e, on) => { win.setFullScreen(!!on); });
  ipcMain.handle('hf:get-fullscreen', () => win.isFullScreen());
  ipcMain.on('hf:quit', () => { app.quit(); });

  win.loadFile(path.join(__dirname, 'www', 'index.html'));

  if (SMOKE) {
    win.webContents.once('did-finish-load', async () => {
      try {
        const probe = await win.webContents.executeJavaScript(
          `({phase: typeof phase!=="undefined"?phase:null,
             boot: typeof initGame==="function" && typeof update==="function",
             profiles: typeof profiles!=="undefined" ? profiles.length : -1,
             bridge: !!(window.hornfallDesktop&&window.hornfallDesktop.isDesktop),
             settings: typeof openSettings==="function"})`);
        const ok = probe.boot && probe.phase === 'MENU' && probe.bridge && probe.settings;
        console.log('SMOKE ' + (ok ? 'OK' : 'FAIL') + ' ' + JSON.stringify(probe));
        app.exit(ok ? 0 : 1);
      } catch (err) {
        console.error('SMOKE FAIL', err);
        app.exit(1);
      }
    });
    win.webContents.on('render-process-gone', (_e, d) => {
      console.error('SMOKE FAIL renderer gone:', d.reason);
      app.exit(1);
    });
  }
}

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
