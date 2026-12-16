'use strict';
const { contextBridge, ipcRenderer } = require('electron');
const on = channel => callback => { const l = (_e, v) => callback(v); ipcRenderer.on(channel, l); return () => ipcRenderer.removeListener(channel, l); };
contextBridge.exposeInMainWorld('hq', Object.freeze({
  load: () => ipcRenderer.invoke('hq:load'),
  save: data => ipcRenderer.invoke('hq:save', data),
  loadImages: () => ipcRenderer.invoke('hq:images-load'),
  saveImages: map => ipcRenderer.invoke('hq:images-save', map),
  notify: (title, body) => ipcRenderer.invoke('hq:notify', title, body),
  info: () => ipcRenderer.invoke('hq:info'),
  openDataFolder: () => ipcRenderer.invoke('hq:open-data-folder'),
  hideQuick: () => ipcRenderer.invoke('hq:hide-quick'),
  showMain: page => ipcRenderer.invoke('hq:show-main', page),
  startWithWindows: on => ipcRenderer.invoke('hq:start-with-windows', on),
  onChanged: on('hq:changed'),
  onGo: on('hq:go'),
  onQuickOpen: on('hq:quick-open'),
}));
