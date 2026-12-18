# Blindex · Pádel

App de pádel (PWA). Por ahora: entradas en calor guiadas, una pantalla por ejercicio, figura animada, timer, avance automático y avisos por voz o pitidos. Funciona sin conexión y se instala en el celular como una app.

La estructura sigue el esquema RAMP: **activación → movilidad dinámica → potencia y gestos de juego**. No incluye elongación estática sostenida antes de jugar.

- **Completa** (~11 min, 18 ejercicios)
- **Express** (~6 min, 10 ejercicios)

HTML, CSS y JavaScript puros, sin dependencias ni compilación: se sube tal cual a GitHub Pages.

## Publicar en GitHub Pages

Con la [CLI de GitHub](https://cli.github.com/) (`gh`), desde esta carpeta:

```bash
git init -b main && git add . && git commit -m "Blindex: primera versión"
gh repo create blindex --public --source . --push
gh api -X POST "repos/{owner}/blindex/pages" -f "source[branch]=main" -f "source[path]=/"
```

En un minuto queda en `https://<tu-usuario>.github.io/blindex/`.
(Sin `gh`: creá el repo en github.com, subí los archivos y activá *Settings → Pages → Deploy from a branch → main / root*.)

## Instalar en el celular

- **iPhone (Safari):** abrí la URL → botón *Compartir* → *Agregar a pantalla de inicio*.
- **Android (Chrome):** abrí la URL → menú ⋮ → *Instalar app*.

La primera vez que la abrís queda guardada y después funciona sin conexión.

## Uso

- Tocá una rutina para ver los ejercicios, y tocá un ejercicio para ver su animación y cómo hacerlo.
- **Empezar** arranca la rutina guiada. Tocar la figura pausa o reanuda; ⏮ ⏭ cambian de ejercicio.
- El botón de arriba a la derecha alterna entre **Voz**, **Pitidos** y **Silencio**.
- La pantalla se mantiene encendida durante la rutina.
- En iPhone el sonido se habilita al tocar *Empezar*. Si el celular está en modo silencio, los pitidos no suenan.

## Desarrollo

Necesitás Node 20 o superior (y Python con Pillow solo para regenerar los íconos).

```bash
npm test          # tests (lógica, datos de ejercicios, PWA)
npm run serve     # http://localhost:8765
npm run sw        # regenera sw.js: correlo después de cualquier cambio
npm run icons     # regenera los íconos desde la figura
```

**Importante:** después de modificar cualquier archivo de la app corré `npm run sw`. La versión del service worker es un hash del contenido, y así el celular descarga la actualización. Si te lo olvidás, `npm test` falla y te avisa.

- `http://localhost:8765/dev/galeria.html` muestra todas las animaciones.
- `http://localhost:8765/dev/galeria.html?frames` muestra los keyframes de cada ejercicio en fila.
- En local el service worker no se registra, salvo que agregues `?sw` a la URL.

### Estructura

```
index.html, manifest.webmanifest, sw.js   PWA
css/app.css                                estilos (modo claro y oscuro)
js/main.js, js/router.js                   arranque y rutas (#/...)
js/core/        lógica pura: pasos de la rutina, motor del timer, formato,
                guardado local, audio, pantalla encendida
js/figure/      figura: esqueleto (poses, cinemática) y dibujo SVG animado
js/data/        ejercicios y rutinas
js/views/       pantallas: inicio, rutina, reproductor, final
tests/          node --test
dev/            servidor local, galería, generadores de sw.js e íconos
```

### Agregar un ejercicio o una rutina

- **Ejercicio:** agregalo a `js/data/exercises.js` con nombre, fase, indicación corta, pasos y animación. Las poses se describen con ángulos de brazos y piernas, o con la posición de los pies si van apoyados en el piso; el formato está documentado al principio de `js/figure/skeleton.js`. Revisalo en la galería.
- **Rutina:** agregala a `js/data/routines.js` como lista de `{ ex, dur }`, con `dur` en segundos (por lado, si el ejercicio tiene lados).

Los tests verifican que las poses no se salgan del cuadro, que las rutinas usen ejercicios existentes y que la duración declarada coincida con la real.

### Historial

Cada rutina terminada se guarda en el `localStorage` del navegador (`blindex:v1`) con fecha, duración y ejercicios salteados. Es la base para las funciones de seguimiento que vengan después.
