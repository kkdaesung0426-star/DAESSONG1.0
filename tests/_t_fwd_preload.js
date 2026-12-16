const { ipcRenderer } = require('electron');
document.addEventListener('mousemove', (e) => ipcRenderer.send('t:move', e.clientX, e.clientY));
