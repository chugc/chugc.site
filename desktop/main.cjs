'use strict';
const { app, BrowserWindow, shell, session } = require('electron');
const path = require('node:path');
const { HOME, classify } = require('./policy.cjs');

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
    const fallback = `<!doctype html><html lang="bn"><meta name="viewport" content="width=device-width,initial-scale=1"><body style="font-family:sans-serif;padding:24px;line-height:1.6"><h1>পেজ খোলা যায়নি</h1><p>প্রথমবার ইন্টারনেট দিয়ে অ্যাপ খুলুন। অফলাইন কপি না থাকলে সংযোগ চালু করে আবার চেষ্টা করুন।</p><p><a href="${HOME}">আবার চেষ্টা করুন</a></p></body></html>`;
    win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(fallback));
  });
  if (process.env.CHUGC_SMOKE === '1') {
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
  session.defaultSession.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  session.defaultSession.on('will-download', (event, item) => { event.preventDefault(); if (classify(item.getURL()) !== 'block') shell.openExternal(item.getURL()).catch(() => {}); });
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
