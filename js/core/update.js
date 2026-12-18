// Aplica las actualizaciones de la app apenas se puede, sin interrumpir.
//
// El service worker nuevo se descarga en segundo plano y, al quedar listo,
// toma el control de la página (evento controllerchange). Hasta recargar, la
// página sigue siendo la versión anterior. Acá se decide cuándo recargar:
// solo estando en el inicio, donde no hay nada a medio hacer. Si la
// actualización llega en otra pantalla (una rutina, el resultado), la recarga
// espera a que se vuelva al inicio.
//
// El entorno se inyecta para poder probar la lógica sin navegador.
export function createUpdater({ hadController, isHome, reload, check }) {
  let controlled = hadController; // ¿la página ya tenía un service worker a cargo?
  let pending = false;
  let reloaded = false;

  function tryReload() {
    if (!pending || reloaded || !isHome()) return;
    reloaded = true;
    reload();
  }

  return {
    // Cambió el service worker que controla la página.
    onControllerChange() {
      if (!controlled) {
        controlled = true; // primera instalación: la página ya es la última versión
        return;
      }
      pending = true;
      tryReload();
    },
    // Cambió la pantalla.
    onNavigate() {
      tryReload();
    },
    // La app volvió a primer plano: en el celular suele reanudarse sin
    // recargar, así que es el momento de buscar una versión nueva.
    onVisibility(visible) {
      if (visible) check();
    },
  };
}
