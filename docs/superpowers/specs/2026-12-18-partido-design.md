# Blindex: flujo de partido y estiramiento

Fecha: 2026-12-18. Estado: aprobado.

## Para qué

Blindex pasa de ser solo entrada en calor a girar alrededor del partido: armarlo (posición y categoría), entrar en calor, jugar, cargar el resultado y estirar. Todo queda guardado para el seguimiento de rendimiento por posición que viene después.

## Objetivos

- "Iniciar partido" desde el inicio: posición (drive, revés, ambas) y categoría (8va a 1ra, o mixto por suma).
- Ofrecer la entrada en calor existente (Completa, Express) o saltearla. Al terminarla o saltearla, el partido se da por iniciado.
- Al finalizar el partido, cargar el resultado (opcional) y ofrecer estiramiento con la misma modalidad que la entrada en calor.
- La entrada en calor y el estiramiento también se pueden hacer sueltos, sin partido.
- Historial simple de partidos en el inicio.

## No objetivos (por ahora)

- Estadísticas por posición o categoría. Solo se guardan los datos que las hacen posibles.
- Compañero, rivales, cancha, notas.
- Cuentas, servidor o sincronización. Exportar una copia de los datos queda para después.
- Marcador punto a punto durante el partido.

## Anti-objetivos

- Que haya que tocar el celular durante el partido.
- Que cerrar la app o bloquear el celular pierda el partido en curso.
- Que un partido jugado de ambos lados no se pueda atribuir a ninguna posición.

## Enfoques

1. **Extender la app actual (elegido).** Pantallas y rutas nuevas, estado del partido en `localStorage`, y el reproductor existente reutilizado para el estiramiento. Mantiene todo estático y sin dependencias.
2. Servidor o cuentas de usuario. Descartado: es una app personal alojada en GitHub Pages.
3. Una app separada para el seguimiento. Descartado: el valor está en que el partido, la entrada en calor y el estiramiento queden unidos en un solo registro.

## Diseño

### Flujo

```
Inicio
 ├─ Iniciar partido
 │    1. Posición y categoría            #/partido/nuevo
 │    2. Entrada en calor o saltear      #/partido/calor
 │    3. Partido en curso (cronómetro)   #/partido/juego
 │    4. Resultado                       #/partido/resultado
 │    5. Estiramiento o saltear          #/partido/estirar
 │    6. Resumen                         #/partido/resumen/:id
 ├─ Entrada en calor / Estiramiento sueltos   #/rutinas/:kind
 └─ Últimos partidos → resumen (editar resultado, borrar)
```

### Partido

- Etapas: `calentamiento → jugando → resultado → estiramiento → terminado`. El partido en curso se guarda en cada cambio de etapa. Si hay uno en curso, el inicio ofrece continuarlo y cada pantalla del flujo redirige a la etapa que corresponde.
- Se recuerda la última posición y categoría como valores por defecto.
- Cronómetro por marcas de tiempo (`startedAt`, `endedAt`), no por contador. La pantalla no se mantiene encendida durante el partido.
- Se puede cancelar un partido en curso (con confirmación).

### Resultado

- Por sets con games (0 a 7 por lado, un toque por número). Desde el tercer set se puede marcar "súper tie-break" (ganado o perdido).
- Un set cuenta para quien lo ganó solo si está completo (6 con dos de diferencia, o 7). Ganado, perdido o empatado se deduce de los sets completos; un set a medias no cuenta. Se puede guardar sin resultado y editarlo después.
- Si la posición es "ambas", en cada set se marca de qué lado se jugó.

### Estiramiento

- Estático, casi todo de pie, pensado para el costado de la cancha. 13 ejercicios en tres zonas (piernas, tronco, brazos y hombros). Rutinas: Completo (~10 min) y Rápido (~5 min).
- Sostenidos de 20 s por lado (se había hablado de 30 s; con 30 s el Completo se iría a ~14 min). Preparación y cambio de lado más largos que en la entrada en calor, para acomodarse.
- Figuras nuevas con el mismo esqueleto, con un movimiento leve de "respiración". El esqueleto suma inclinación de cabeza y un segmento de mano para mostrar cuello y antebrazo.

### Datos (`localStorage`, clave `blindex:v1`)

```js
{
  settings: { audio, lastPosition, lastCategory },
  history: [ { date, routine, kind, seconds, skipped } ],   // rutinas hechas
  current: match | null,                                     // partido en curso
  matches: [ match ],                                        // partidos terminados
}

match = {
  id, createdAt, stage,
  position: 'drive' | 'reves' | 'ambas',
  category: { type: 'categoria' | 'mixto', value },
  warmup: { routine, seconds, skipped } | null,
  startedAt, endedAt,
  sets: [ { us, them, pos?, stb? } ],
  stretch: { routine, seconds, skipped } | null,
}
```

## Decisiones tomadas por Claude (corregibles)

- Mixto de Suma 16 a Suma 10 (el pedido nombraba de 15 a 12).
- Con sets empatados y el último a medias, el resultado es "Empatado".
- El historial muestra los últimos partidos en el inicio; tocar uno abre su resumen, donde se puede editar el resultado o borrar el partido.
- La línea "Última entrada en calor" del inicio se reemplaza por el historial de partidos.

## Qué queda para quien implemente

- Poses exactas de los estiramientos (se revisan en `dev/galeria.html?frames`).
- Detalle visual de las pantallas nuevas, siguiendo el estilo existente.
