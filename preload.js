// DeepSeek Trader AI - Preload Script
// This script runs in the renderer process and provides a secure bridge
// between the main process and the renderer process

const { contextBridge, ipcRenderer } = require('electron');

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld('electronAPI', {
    // Example API methods (can be extended as needed)
    sendMessage: (message) => ipcRenderer.send('message', message),
    onMessageReply: (callback) => ipcRenderer.on('message-reply', (_event, value) => callback(value))
});

// You can add more secure APIs here as needed for your application
console.log('Preload script loaded successfully');