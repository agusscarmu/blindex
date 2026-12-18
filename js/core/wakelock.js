// Mantiene la pantalla encendida durante la rutina (Screen Wake Lock API).
// Si el navegador no lo soporta, no hace nada.

let sentinel = null;
let wanted = false;

async function request() {
  if (!('wakeLock' in navigator) || sentinel) return;
  try {
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener('release', () => { sentinel = null; });
  } catch { /* p. ej. batería baja o pestaña oculta */ }
}

document.addEventListener('visibilitychange', () => {
  if (wanted && document.visibilityState === 'visible') request();
});

export function keepAwake() {
  wanted = true;
  request();
}

export function releaseAwake() {
  wanted = false;
  sentinel?.release().catch(() => {});
  sentinel = null;
}
