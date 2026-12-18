# Blindex · Pádel

App de pádel (PWA) que acompaña el partido de punta a punta: lo armás, entrás en calor, jugás, cargás el resultado y estirás. Cada partido queda guardado. Funciona sin conexión y se instala en el celular como una app.

## El partido

1. **Iniciar partido:** elegís de qué lado jugás (drive, revés o ambas) y la categoría (8va a 1ra, o mixto de Suma 16 a Suma 10). La app recuerda la última elección.
2. **Entrada en calor:** Completa (~11 min), Express (~6 min) o saltearla. Al terminar empieza el partido.
3. **Partido en curso:** solo un cronómetro. Podés cerrar la app o bloquear el celular; al volver sigue ahí.
4. **Resultado:** games por set, con súper tie-break desde el tercer set. Si jugaste de ambos lados, marcás el lado en cada set. Se puede guardar sin resultado y cargarlo después.
5. **Estiramiento:** Completo (~10 min), Rápido (~5 min) o saltearlo.

En el inicio quedan los últimos partidos; tocando uno ves el resumen y podés editar el resultado o borrarlo. La entrada en calor y el estiramiento también se pueden hacer sueltos.

## Estadísticas

Desde el inicio, "Estadísticas" muestra, para todo el historial o para los últimos 90 o 30 días:

- **Partidos:** jugados, ganados, perdidos, empatados y porcentaje de ganados (ganados sobre ganados más perdidos; los partidos sin resultado no cuentan).
- **Por lado:** por partido (drive, revés, ambas) y por set. En los partidos jugados de ambos lados, cada set cuenta para el lado en que lo jugaste.
- **Por categoría.**
- **Entrada en calor y estiramiento:** en cuántos partidos los hiciste, sesiones totales (incluye las rutinas sueltas), tiempo y rutina más usada. Una rutina cuenta si hiciste al menos la mitad de los ejercicios.

No se guarda nada extra: se calcula cada vez a partir de los partidos y las rutinas ya guardados.

## Las rutinas

Una pantalla por ejercicio, con figura animada, timer, avance automático y avisos por voz o pitidos.

- **Entrada en calor** (esquema RAMP): activación → movilidad dinámica → potencia y gestos de juego. Sin elongación estática antes de jugar.
- **Estiramiento:** sostenidos estáticos de 20 s por lado, casi todos de pie, para piernas, tronco, y brazos y hombros.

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

Cuando hay una versión nueva, la app la baja en segundo plano al abrirla (o al volver a ella) con conexión y se recarga sola estando en el inicio. Si la actualización llega a mitad de una rutina o de la carga de un resultado, espera a que vuelvas al inicio.

## Uso del reproductor

- En una rutina, tocá un ejercicio para ver su animación y cómo hacerlo.
- **Empezar** arranca la rutina guiada. Tocar la figura pausa o reanuda; ⏮ ⏭ cambian de ejercicio.
- El botón de arriba a la derecha alterna entre **Voz**, **Pitidos** y **Silencio**.
- La pantalla se mantiene encendida durante la rutina.
- Salir a mitad de una rutina pide confirmación, tanto con la ✕ como con el gesto de volver del celular.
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

La decisión de cuándo recargar para aplicar una actualización está en `js/core/update.js`.

- `http://localhost:8765/dev/galeria.html` muestra todas las animaciones.
- `http://localhost:8765/dev/galeria.html?frames` muestra los keyframes de cada ejercicio en fila.
- En local el service worker no se registra, salvo que agregues `?sw` a la URL.
- `http://localhost:8765/dev/pruebas-navegacion.html` maneja la app real y verifica a dónde lleva cada botón y el "atrás" del sistema. Correla después de tocar la navegación o las pantallas del partido, **en una pestaña nueva**: el navegador guarda hasta 50 entradas de historial por pestaña y, con el historial lleno, las pruebas no pueden correr (la página avisa).

### Estructura

```
index.html, manifest.webmanifest, sw.js   PWA
css/app.css                                estilos (modo claro y oscuro)
js/main.js, js/router.js                   arranque y rutas (#/...)
js/core/        lógica pura: partido (match.js), flujo entre etapas (flow.js),
                estadísticas (stats.js), actualización de la app (update.js),
                pasos de la rutina, motor del timer, formato, guardado local,
                audio, pantalla encendida
js/figure/      figura: esqueleto (poses, cinemática) y dibujo SVG animado
js/data/        ejercicios y rutinas (entrada en calor y estiramiento)
js/views/       pantallas: inicio, rutinas, reproductor, estadísticas, y las del partido (match-*.js)
tests/          node --test
dev/            servidor local, galería, generadores de sw.js e íconos
docs/           diseño y plan de cada funcionalidad
```

El partido pasa por etapas (`calentamiento → jugando → resultado → estiramiento → terminado`). `js/core/flow.js` decide qué pantalla sigue en cada paso, y cada pantalla del partido redirige a la etapa guardada si se entra por otra.

### Agregar un ejercicio o una rutina

- **Ejercicio:** agregalo a `js/data/exercises.js` con nombre, fase, indicación corta, pasos y animación. Las poses se describen con ángulos de brazos y piernas, o con la posición de los pies si van apoyados en el piso; el formato está documentado al principio de `js/figure/skeleton.js`. Revisalo en la galería.
- **Rutina:** agregala a `js/data/routines.js` con su `kind` (`calor` o `estiramiento`) y una lista de `{ ex, dur }`, con `dur` en segundos (por lado, si el ejercicio tiene lados).

Los tests verifican que las poses no se salgan del cuadro, que las rutinas usen ejercicios existentes y que la duración declarada coincida con la real.

### Datos

Todo se guarda en el `localStorage` del navegador, en la clave `blindex:v1`:

```js
{
  settings: { audio, lastPosition, lastCategory },
  history:  [ { date, routine, kind, seconds, skipped } ],   // rutinas hechas
  current:  match | null,                                     // partido en curso
  matches:  [ match ],                                        // partidos terminados
}

match = {
  id, createdAt, stage,
  position: 'drive' | 'reves' | 'ambas',
  category: { type: 'categoria' | 'mixto', value },
  warmup:  { routine, seconds, skipped } | null,
  startedAt, endedAt,
  sets: [ { us, them, pos?, stb? } ],     // pos: lado de ese set, solo si position es 'ambas'
  stretch: { routine, seconds, skipped } | null,
}
```

Los datos viven solo en ese celular: si se borran los datos del navegador o se cambia de teléfono, se pierden. Todavía no hay exportación.
