// 仅用于自动睡眠离屏测试：window.pet 桩，onCmd 真的能收主进程发来的 pet:cmd
const { contextBridge, ipcRenderer } = require('electron');
const noop = () => Promise.resolve();
contextBridge.exposeInMainWorld('pet', {
  init: () => Promise.resolve({ scale: 0.7, form: 'stand' }),
  hover: noop,
  menu: noop,
  dragStart: noop,
  dragEnd: noop,
  rememberForm: noop,
  onDragging: noop,
  onCmd: (fn) => ipcRenderer.on('pet:cmd', (_e, cmd) => fn(cmd)),
  onScale: noop,
  log: noop,
  quit: noop,
});
