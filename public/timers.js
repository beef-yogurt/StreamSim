// Browsers slow down the timers of a tab that is covered, for example by a
// fullscreen game, to as little as once a minute. A worker keeps its own time,
// so chat, the overlay and the dock keep moving while you play.
'use strict';
const { setTimeout, setInterval, clearTimeout, clearInterval } = (() => {
  const own = {
    setTimeout: window.setTimeout.bind(window), setInterval: window.setInterval.bind(window),
    clearTimeout: window.clearTimeout.bind(window), clearInterval: window.clearInterval.bind(window),
  };
  let worker;
  try { worker = new Worker('timer-worker.js'); } catch { return own; }
  const jobs = new Map(); // id -> { fn, ms, repeat, native }
  let next = 1, broken = false;
  const run = (id) => {
    const job = jobs.get(id);
    if (!job) return;
    if (!job.repeat) jobs.delete(id);
    job.fn();
  };
  const arm = (id, job) => {
    if (broken) job.native = own[job.repeat ? 'setInterval' : 'setTimeout'](() => run(id), job.ms);
    else worker.postMessage({ id, ms: job.ms, repeat: job.repeat });
  };
  const add = (fn, ms, repeat) => {
    const id = next++, job = { fn, ms: Math.max(0, +ms || 0), repeat };
    jobs.set(id, job); arm(id, job);
    return id;
  };
  const clear = (id) => {
    const job = jobs.get(id);
    if (!job) return;
    jobs.delete(id);
    if (broken) { own.clearTimeout(job.native); own.clearInterval(job.native); }
    else worker.postMessage({ id, stop: true });
  };
  worker.onmessage = (e) => run(e.data);
  worker.onerror = () => { // no worker after all: carry on with ordinary timers
    if (broken) return;
    broken = true;
    jobs.forEach((job, id) => arm(id, job));
  };
  return { setTimeout: (f, ms) => add(f, ms, false), setInterval: (f, ms) => add(f, ms, true), clearTimeout: clear, clearInterval: clear };
})();
