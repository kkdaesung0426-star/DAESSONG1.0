const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('pet', {
  init: () => ipcRenderer.invoke('pet:init'),
  hover: (over) => ipcRenderer.send('pet:hover', over),
  menu: () => ipcRenderer.send('pet:menu'),
  dragStart: () => ipcRenderer.send('pet:drag-start'),
  dragMove: (dx, dy) => ipcRenderer.send('pet:drag-move', dx, dy),
  dragEnd: () => ipcRenderer.send('pet:drag-end'),
  rememberForm: (f) => ipcRenderer.send('pet:remember-form', f),
  quit: () => ipcRenderer.send('pet:quit'),
  log: (m) => ipcRenderer.send('pet:log', m),
  onCmd: (fn) => ipcRenderer.on('pet:cmd', (_e, cmd) => fn(cmd)),
  onScale: (fn) => ipcRenderer.on('pet:scale', (_e, s) => fn(s)),
  onDragging: (fn) => ipcRenderer.on('pet:dragging', () => fn()),
});
