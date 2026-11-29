'use strict';
const { app, BrowserWindow, shell, session, net } = require('electron');
const path = require('node:path');
const { HOME, classify } = require('./policy.cjs');
const { handler: offlineHandler } = require('./offline.cjs');

function openExternal(url) {
  if (classify(url) === 'external') shell.openExternal(url).catch(() => {});
}
function createWindow() {
  const win = new BrowserWindow({
    width: 1200, height: 820, minWidth: 320, minHeight: 440,
    title: 'cgc', backgroundColor: '#fbfaf6',
    icon: path.join(__dirname, 'icon.png'),
    webPreferences: { nodeIntegration: false, contextIsolation: true, sandbox: true, webviewTag: false },
  });
  win.removeMenu();
  win.on('page-title-updated', (event) => { event.preventDefault(); win.setTitle('cgc'); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (classify(url) === 'internal') win.loadURL(url); else openExternal(url);
    return { action: 'deny' };
  });
  function preventExternalNavigation(event, legacyUrl) {
    const url = event.url || legacyUrl;
    if (classify(url) !== 'internal') { event.preventDefault(); openExternal(url); }
  }
  win.webContents.on('will-navigate', preventExternalNavigation);
  win.webContents.on('will-redirect', preventExternalNavigation);
  win.webContents.on('will-attach-webview', (event) => event.preventDefault());
  win.webContents.on('did-fail-load', (_event, code, _description, url, isMainFrame) => {
    if (!isMainFrame || code === -3 || classify(url) !== 'internal') return;
    const fallback = `<!doctype html><html lang="bn"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.6"><h1>পেজ খোলা যায়নি</h1><p>এই পৃষ্ঠার অফলাইন কপি না থাকলে ইন্টারনেট চালু করে আবার চেষ্টা করুন।</p><p><a href="${HOME}">আবার চেষ্টা করুন</a></p></body></html>`;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(fallback));
  });
  if (process.env.CGC_OFFLINE_SMOKE === '1') {
    const timeout = setTimeout(() => app.exit(1), 30000);
    let phase = 0;
    win.webContents.on('did-finish-load', async () => {
      try {
        const state = await win.webContents.executeJavaScript("({ marked: document.querySelector('#offline-banner')?.getAttribute('data-offline-copy') === 'true', heading: !!document.querySelector('h1'), safe: typeof require === 'undefined' && typeof process === 'undefined' })");
        if (!state.marked || !state.heading || !state.safe) throw new Error('Offline page check failed');
        if (phase++ === 0) return void win.loadURL(HOME + 'teachers/');
        clearTimeout(timeout); app.exit(0);
      } catch (_) { clearTimeout(timeout); app.exit(1); }
    });
    win.loadURL(HOME);
  } else if (process.env.CHUGC_SMOKE === '1') {
    const timeout = setTimeout(() => app.exit(1), 30000);
    win.webContents.once('did-finish-load', async () => {
      try {
        const safe = await win.webContents.executeJavaScript("typeof require === 'undefined' && typeof process === 'undefined'");
        clearTimeout(timeout);
        app.exit(safe ? 0 : 1);
      } catch (_) { clearTimeout(timeout); app.exit(1); }
    });
    win.loadURL('data:text/html;charset=utf-8,%3Ch1%3ECHUGC%20smoke%3C%2Fh1%3E');
  } else win.loadURL(HOME);
}
app.whenReady().then(() => {
  const root = app.isPackaged ? path.join(process.resourcesPath, 'web') : path.resolve(__dirname, '../public');
  session.defaultSession.protocol.handle('https', offlineHandler({
    root,
    cacheRoot: path.join(app.getPath('userData'), 'site-cache'),
    forceOffline: process.env.CGC_OFFLINE_SMOKE === '1',
    fetchNetwork: (request, signal) => net.fetch(request, { bypassCustomProtocolHandlers: true, signal, cache: 'no-store' }),
  }));
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.on('will-download', (event, item) => { event.preventDefault(); if (classify(item.getURL()) !== 'block') shell.openExternal(item.getURL()).catch(() => {}); });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
