# Blindex: estadísticas

Fecha: 2026-12-18. Estado: aprobado.

## Para qué

Saber cuánto se gana jugando de drive y de revés, y cuánto se está entrando en calor y estirando. Es el seguimiento por posición para el que se venían guardando los datos.

## Objetivos

- Una pantalla "Estadísticas" a la que se llega desde el inicio.
- Partidos: jugados, ganados, perdidos, empatados y porcentaje de ganados.
- Por lado, en dos niveles: por partido (Drive, Revés, Ambas) y por set (Drive, Revés).
- Por categoría.
- Entrada en calor y estiramiento: en qué proporción de los partidos se hicieron, cuántas sesiones en total, tiempo total y rutina más usada.
- Filtro por período: Todo, 90 días, 30 días.

## No objetivos (por ahora)

- Comparar resultados con y sin entrada en calor (con pocos partidos es ruido).
- Gráficos de evolución en el tiempo.
- Lista completa de partidos ("ver todos"); sigue pendiente aparte.
- Exportar datos.

## Anti-objetivos

- Mostrar un porcentaje sin la cuenta que lo respalda.
- Que una rutina salteada entera infle los números.
- Cambiar el formato de los datos guardados.

## Enfoques

1. **Calcular al abrir la pantalla, a partir de los datos ya guardados (elegido).** Una función pura recibe los partidos y el historial de rutinas y devuelve los números; la vista solo los dibuja. No hay que migrar ni guardar nada nuevo.
2. Guardar contadores acumulados al terminar cada partido. Descartado: se desincronizan al editar o borrar un partido.
3. Una librería de gráficos. Descartado: la app no tiene dependencias y alcanzan barras hechas con CSS.

## Diseño

### Reglas de cálculo

- Solo cuentan partidos terminados. La fecha de un partido es `startedAt` (o `createdAt` si se salteó todo).
- **Porcentaje de ganados** = ganados / (ganados + perdidos). Los empates se muestran aparte y los partidos sin resultado no cuentan.
- **Por lado, partidos:** según la posición del partido (`drive`, `reves`, `ambas`).
- **Por lado, sets:** cada set se atribuye al lado en que se jugó: la posición del partido, o el `pos` del set si el partido fue de `ambas`. Cuentan los sets con ganador. Los games suman por lado en todos los sets que no sean súper tie-break, también los que quedaron a medias.
- **Por categoría:** agrupados por etiqueta ("6ta", "Suma 13"), de más a menos partidos.
- **Rutina hecha:** cuenta si se hizo al menos la mitad de sus ejercicios (`skipped` ≤ mitad). Si la rutina ya no existe, cuenta como hecha.
- **Entrada en calor y estiramiento:**
  - "En N de M partidos": partidos del período cuya rutina (`warmup` / `stretch`) cuenta como hecha, sobre los partidos del período.
  - Sesiones, tiempo total y rutina más usada: del historial de rutinas (`history`), que incluye las sueltas y las de los partidos. Las entradas viejas sin `kind` lo toman de la rutina.
- Todo porcentaje se muestra con su cuenta ("67 % · 4 de 6"). Sin datos, se muestra un guion, no 0 %.

### Pantalla

Ruta `#/estadisticas`, con acceso desde el encabezado de "Últimos partidos" en el inicio. Selector de período arriba; debajo, las secciones Partidos, Por lado (partidos), Por lado (sets), Por categoría, y Entrada en calor y estiramiento. Sin partidos en el período, un mensaje en lugar de las tablas de partidos.

## Decisiones tomadas por Claude (corregibles)

- Las posiciones y los lados sin ningún partido en el período no se listan.
- El período elegido no se recuerda entre visitas.

## Qué queda para quien implemente

- Detalle visual de barras y tablas, siguiendo el estilo existente.
