const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    // Window management
    openSendWindow: () => ipcRenderer.invoke('open-send-window'),
    openUpdateWindow: () => ipcRenderer.invoke('open-update-window'),
    openHistoryWindow: () => ipcRenderer.invoke('open-history-window'),
    openDetailsWindow: (entryId) => ipcRenderer.invoke('open-details-window', entryId),
    closeWindow: () => ipcRenderer.send('close-window'),
    reloadMainWindow: () => ipcRenderer.send('reload-main-window'),

    // File handling
    selectFile: () => ipcRenderer.invoke('select-file'),
    readFile: (filePath) => ipcRenderer.invoke('read-file', filePath),
    saveAttachment: (data) => ipcRenderer.invoke('save-attachment', data),
    openFile: (filePath) => {
        console.log('Preload: Opening file:', filePath);
        return ipcRenderer.invoke('open-file', filePath);
    },
    downloadFile: (data) => {
        console.log('Preload: Downloading file:', data);
        return ipcRenderer.invoke('download-file', data);
    },

    // History management
    addToHistory: (entry) => ipcRenderer.invoke('add-to-history', entry),
    getHistory: () => ipcRenderer.invoke('get-history'),
    getRequests: () => ipcRenderer.invoke('get-requests'),
    getReceives: () => ipcRenderer.invoke('get-receives'),
    getPendingRequests: () => ipcRenderer.invoke('get-pending-requests'),
    clearHistory: () => ipcRenderer.invoke('clear-history'),
    updateRequestStatus: (trackingNumber, status) => ipcRenderer.invoke('update-request-status', trackingNumber, status),
    updateHistory: (entry) => ipcRenderer.invoke('update-history', entry),

    // Events (listeners)
    onHistoryUpdated: (callback) => {
        ipcRenderer.on('history-updated', callback);
        return () => {
            ipcRenderer.removeListener('history-updated', callback);
        };
    }
});