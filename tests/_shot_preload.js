// 仅用于离屏截图：给 renderer.js 提供最小可用的 window.pet 桩
const { contextBridge, ipcRenderer } = require('electron');
const noop = () => Promise.resolve();
contextBridge.exposeInMainWorld('pet', {
  init: () => Promise.resolve({ scale: 0.7 }),
  scale: () => Promise.resolve(0.7),
  hover: noop,
  menu: noop,
  dragStart: noop,
  dragEnd: noop,
  rememberForm: (f) => ipcRenderer.send('test:remember', f),
  onDragging: noop,
  onCmd: noop,
  onScale: noop,
  log: noop,
  quit: noop,
  setIgnore: noop,
  hit: noop,
});
