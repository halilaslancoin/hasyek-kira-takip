const { app, BrowserWindow, protocol, net } = require('electron');
const path = require('path');
const { pathToFileURL } = require('url');

// Packaged modda dist/ klasörü asar içinde: app.asar/dist
const DIST_DIR = path.join(__dirname, 'dist');
const PROTOCOL = 'hasyek';

// dist dosyalarını gerçek bir origin (hasyek://app) üzerinden sunar.
// file:// ile açılışta Web Worker ve pdf.worker modülü yüklenmez;
// özel protokol bunu çözer ve tarayıcı davranışıyla birebir aynı olur.
function registerAppProtocol() {
  protocol.registerSchemesAsPrivileged([
    {
      scheme: PROTOCOL,
      privileges: {
        standard: true,
        secure: true,
        supportFetchAPI: true,
        stream: true
      }
    }
  ]);
}


// Electron app ready olmadan once cagrilmalidir:
registerAppProtocol();
function createProtocolHandler() {
  protocol.handle(PROTOCOL, (request) => {
    // hasyek://app/<yol>  ->  dist/<yol>
    const url = new URL(request.url);
    const host = url.host || 'app';
    let relPath = decodeURIComponent(url.pathname);
    if (host !== 'app') {
      // Alt origin desteklenmez; ana uygulamaya yönlendir.
      relPath = '/index.html';
    }
    if (relPath === '/' || relPath === '') relPath = '/index.html';

    let filePath = path.normalize(path.join(DIST_DIR, relPath));
    // Dizin dışına kaçışı engelle (path traversal koruması).
    if (!filePath.startsWith(DIST_DIR)) {
      filePath = path.join(DIST_DIR, 'index.html');
    }
    return net.fetch(pathToFileURL(filePath).toString());
  });
}

function createWindow() {
  const mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 960,
    minHeight: 600,
    title: 'HasYek Kira Takip',
    backgroundColor: '#f8fafc',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    },
    icon: path.join(__dirname, 'build', 'icon.png')
  });

  // Uygulama içi yenileme (F5/Ctrl+R) ve geliştirici araçları.
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.type === 'keyDown') {
      const ctrl = input.control || input.meta;
      if (ctrl && input.key.toLowerCase() === 'r') {
        mainWindow.webContents.reload();
        event.preventDefault();
      } else if (ctrl && input.shift && input.key.toLowerCase() === 'i') {
        mainWindow.webContents.toggleDevTools();
        event.preventDefault();
      }
    }
  });

  if (!app.isPackaged) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadURL(`${PROTOCOL}://app/index.html`);
  }
}

app.whenReady().then(() => {
  createProtocolHandler();
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});
