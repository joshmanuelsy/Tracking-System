const { app, BrowserWindow, ipcMain, dialog, shell } = require('electron');
const path = require('path');
const fs = require('fs').promises;


// --- Configuration ---
const HISTORY_FILE = path.join(app.getPath('userData'), 'history.json');
const REQUESTS_DIR = path.join(app.getPath('userData'), 'requests');   // HTML metadata files
const ATTACHMENTS_DIR = path.join(app.getPath('userData'), 'attachments');


async function ensureDirectories() {
  await fs.mkdir(REQUESTS_DIR, { recursive: true });
  await fs.mkdir(ATTACHMENTS_DIR, { recursive: true });
}

// --- History Store (JSON file) ---
async function readHistory() {
  try {
    const data = await fs.readFile(HISTORY_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    return []; 
  }
}

async function writeHistory(history) {
  await fs.writeFile(HISTORY_FILE, JSON.stringify(history, null, 2), 'utf8');
}

// --- Generate HTML file for a request ---
async function generateRequestHtml(request) {
  const attachmentsList = (request.attachments || [])
    .map(a => `<li>${a.name} (${(a.size / 1024).toFixed(1)} KB)</li>`)
    .join('');

  const arrivalInfo = request.arrivalDate
    ? `<p><strong>Arrived:</strong> ${new Date(request.arrivalDate + 'T' + (request.arrivalTime || '00:00')).toLocaleString()}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8">
  <title>Request #${request.trackingNumber || request.id}</title>
  <style>
    body { font-family: 'Segoe UI', system-ui, sans-serif; background: #f4f7fb; margin: 0; padding: 20px; }
    .container { max-width: 700px; margin: 0 auto; background: white; border-radius: 16px; box-shadow: 0 10px 30px rgba(0,0,0,0.1); padding: 30px; }
    h1 { color: #0f172a; border-bottom: 2px solid #e2e8f0; padding-bottom: 10px; margin-top: 0; font-size: 1.8rem; }
    h1 i { color: #0fd4b4; margin-right: 10px; }
    .section { margin-bottom: 24px; }
    .section h2 { font-size: 1.1rem; color: #334155; text-transform: uppercase; letter-spacing: 0.5px; border-left: 4px solid #0fd4b4; padding-left: 12px; margin-bottom: 16px; }
    .field { display: flex; margin-bottom: 10px; }
    .field .label { width: 140px; font-weight: 600; color: #475569; }
    .field .value { flex: 1; color: #0f172a; }
    .attachments { list-style: none; padding: 0; }
    .attachments li { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 8px 12px; margin-bottom: 6px; font-family: monospace; }
    .amount { font-size: 1.3rem; font-weight: 700; color: #22c55e; }
    .footer { margin-top: 30px; font-size: 0.85rem; color: #94a3b8; text-align: center; border-top: 1px solid #e2e8f0; padding-top: 16px; }
  </style>
</head>
<body>
  <div class="container">
    <h1><i class="fas fa-file-alt"></i> Request #${request.trackingNumber || request.id}</h1>
    
    <div class="section">
      <h2>Request Information</h2>
      <div class="field"><span class="label">Tracking Number:</span><span class="value">${request.trackingNumber || '—'}</span></div>
      <div class="field"><span class="label">Type:</span><span class="value">${request.requestType || '—'}</span></div>
      <div class="field"><span class="label">Status:</span><span class="value">${request.status || 'Pending'}</span></div>
      <div class="field"><span class="label">Date Created:</span><span class="value">${new Date(request.timestamp || request.date).toLocaleDateString()}</span></div>
    </div>

    <div class="section">
      <h2>Requester Details</h2>
      <div class="field"><span class="label">Requested By:</span><span class="value">${request.requestedBy || '—'}</span></div>
      <div class="field"><span class="label">Amount:</span><span class="value amount">₱${parseFloat(request.amount || 0).toFixed(2)}</span></div>
      <div class="field"><span class="label">Fund Source:</span><span class="value">${request.fundSource || '—'}</span></div>
    </div>

    <div class="section">
      <h2>Details</h2>
      <div class="value" style="background:#f8fafc; padding:12px; border-radius:8px;">${(request.requestDetails || request.details || 'No details provided').replace(/\n/g, '<br>')}</div>
    </div>

    ${request.remarks && request.remarks !== 'None' ? `
    <div class="section">
      <h2>Remarks</h2>
      <div class="value">${request.remarks}</div>
    </div>` : ''}

    ${request.transportationVehicle ? `
    <div class="section">
      <h2>Transportation</h2>
      <div class="field"><span class="label">Vehicle:</span><span class="value">${request.transportationVehicle}</span></div>
      <div class="field"><span class="label">Date Rode:</span><span class="value">${new Date(request.transportationDate + 'T' + (request.transportationTime || '00:00')).toLocaleString()}</span></div>
      ${arrivalInfo}
    </div>` : ''}

    ${request.attachments && request.attachments.length ? `
    <div class="section">
      <h2>Attachments (${request.attachments.length})</h2>
      <ul class="attachments">
        ${attachmentsList}
      </ul>
    </div>` : ''}

    <div class="footer">
      Generated by Request Tracking System on ${new Date().toLocaleString()}
    </div>
  </div>
</body>
</html>`;
  return html;
}


ipcMain.handle('add-to-history', async (event, entry) => {
  const history = await readHistory();
  
  if (!entry.id) entry.id = Date.now();
  history.push(entry);
  await writeHistory(history);

  // Generate and save HTML file
  const htmlContent = await generateRequestHtml(entry);
  const htmlPath = path.join(REQUESTS_DIR, `request_${entry.id}.html`);
  await fs.writeFile(htmlPath, htmlContent, 'utf8');

  return entry;
});

ipcMain.handle('update-history', async (event, updatedEntry) => {
  const history = await readHistory();
  const index = history.findIndex(e => e.id === updatedEntry.id);
  if (index !== -1) {
    history[index] = updatedEntry;
    await writeHistory(history);

    // Update the HTML file
    const htmlContent = await generateRequestHtml(updatedEntry);
    const htmlPath = path.join(REQUESTS_DIR, `request_${updatedEntry.id}.html`);
    await fs.writeFile(htmlPath, htmlContent, 'utf8');
  }
  return updatedEntry;
});

ipcMain.handle('get-history', async () => {
  return await readHistory();
});

ipcMain.handle('clear-history', async () => {
  const history = await readHistory();

  
  for (const entry of history) {
    // Delete attachment files
    if (Array.isArray(entry.attachments)) {
      for (const att of entry.attachments) {
        if (att.path) {
          try { await fs.unlink(att.path); } catch (e) { console.warn('Failed to delete attachment:', att.path); }
        }
      }
    }
    
    const htmlPath = path.join(REQUESTS_DIR, `request_${entry.id}.html`);
    try { await fs.unlink(htmlPath); } catch (e) { /* file may not exist */ }
  }

 
  await writeHistory([]);
  return { success: true };
});

ipcMain.handle('save-attachment', async (event, { entryId, fileName, buffer }) => {
  
  const ext = path.extname(fileName);
  const base = path.basename(fileName, ext);
  const safeName = `${base}_${Date.now()}${ext}`;
  const destPath = path.join(ATTACHMENTS_DIR, safeName);
  await fs.writeFile(destPath, Buffer.from(buffer));
  return destPath; // return the full path to store in the request
});

ipcMain.handle('select-file', async () => {
  const result = await dialog.showOpenDialog({
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'All Files', extensions: ['*'] },
      { name: 'Documents', extensions: ['pdf', 'docx', 'xlsx', 'txt'] },
      { name: 'Images', extensions: ['jpg', 'jpeg', 'png', 'gif'] }
    ]
  });
  return result.filePaths;
});

ipcMain.handle('read-file', async (event, filePath) => {
  const buffer = await fs.readFile(filePath);
  return Array.from(new Uint8Array(buffer)); // send as array
});

ipcMain.handle('open-file', async (event, filePath) => {
  return shell.openPath(filePath);
});

ipcMain.handle('download-file', async (event, data) => {
  // Not implemented in your current code, but we can keep a stub
  return { success: false, message: 'Not implemented' };
});

// --- Window management handlers ---
ipcMain.handle('open-send-window', () => {
  createWindow('send.html', 700, 850);
});
ipcMain.handle('open-update-window', () => {
  createWindow('update.html', 1100, 700);
});
ipcMain.handle('open-history-window', () => {
  createWindow('request_history.html', 1200, 700);
});
ipcMain.on('close-window', (event) => {
  BrowserWindow.getFocusedWindow()?.close();
});
ipcMain.on('reload-main-window', () => {
  const main = BrowserWindow.getAllWindows().find(w => !w.isDestroyed() && w.webContents.getURL().includes('index.html'));
  if (main) main.webContents.reload();
});

// --- Helper to create windows ---
function createWindow(htmlFile, width, height) {
  const win = new BrowserWindow({
    width, height,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    },
    backgroundColor: '#080d12',
    show: false
  });
  win.loadFile(htmlFile);
  win.once('ready-to-show', () => {
    win.show();
    win.maximize();
  });
  return win;
}

// --- App lifecycle ---
app.whenReady().then(async () => {
  await ensureDirectories();
  createWindow('index.html', 1200, 800);
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});