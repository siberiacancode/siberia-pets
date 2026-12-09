import type { ToView } from '../protocol';

/** Restart the simulation clock after the webview or its window has been suspended. */
export function startSceneTimer(tick: (seconds: number) => void, resume: () => void) {
  let previous = performance.now();
  let timer: ReturnType<typeof setInterval> | undefined;
  const stop = () => {
    clearInterval(timer);
    timer = undefined;
  };
  const start = () => {
    stop();
    previous = performance.now();
    if (document.hidden) return;
    resume();
    timer = setInterval(() => {
      const now = performance.now();
      const seconds = Math.min(0.1, Math.max(0, (now - previous) / 1000));
      previous = now;
      if (!document.hidden) tick(seconds);
    }, 1000 / 30);
  };
  const receive = (event: MessageEvent<ToView>) => {
    if (event.data.type === 'resume') start();
  };
  document.addEventListener('visibilitychange', start);
  window.addEventListener('focus', start);
  window.addEventListener('pageshow', start);
  window.addEventListener('message', receive);
  start();
  return () => {
    stop();
    document.removeEventListener('visibilitychange', start);
    window.removeEventListener('focus', start);
    window.removeEventListener('pageshow', start);
    window.removeEventListener('message', receive);
  };
}
