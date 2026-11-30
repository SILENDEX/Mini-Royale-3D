// Menyediakan window.MRHost ke game (hanya untuk host LAN).
const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('MRHost', {
  start: port => ipcRenderer.invoke('lan:start', port),
  stop: () => ipcRenderer.invoke('lan:stop'),
  ips: () => ipcRenderer.invoke('lan:ips')
});
