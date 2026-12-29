'use strict';
const running = new Map();
onmessage = ({ data: { id, ms, repeat, stop } }) => {
  if (stop) { clearTimeout(running.get(id)); clearInterval(running.get(id)); running.delete(id); return; }
  running.set(id, repeat
    ? setInterval(() => postMessage(id), ms)
    : setTimeout(() => { running.delete(id); postMessage(id); }, ms));
};
