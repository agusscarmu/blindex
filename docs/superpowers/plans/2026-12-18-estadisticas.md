# Estadísticas: plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Una pantalla de estadísticas de partidos (por lado, por set, por categoría) y de rutinas (entrada en calor y estiramiento), calculadas de los datos ya guardados.

**Architecture:** `js/core/stats.js` es puro: recibe partidos, historial de rutinas y la fecha actual, y devuelve los números. `js/views/stats.js` los dibuja. No se guarda nada nuevo.

**Tech Stack:** HTML, CSS y JavaScript (ES modules) sin dependencias. Tests con `node --test`.

**Spec:** `docs/superpowers/specs/2026-12-18-estadisticas-design.md`

## Global Constraints

- Sin dependencias ni paso de compilación.
- No cambia el formato de `localStorage` (`blindex:v1`).
- Textos en español rioplatense.
- Todo porcentaje se muestra con su cuenta; sin datos, un guion (no "0 %").
- Después de tocar archivos de la app: `npm run sw`.
- Sin commits ni push durante la implementación: se sube cuando el dueño del proyecto lo pida.

## Review Focus

1. **Sin partidos, o sin partidos en el período elegido** → la pantalla muestra un mensaje, no tablas vacías ni "NaN %". Test: Task 1 (`rate` y `matchStats` con lista vacía) y verificación en navegador.
2. **Partido de "ambas" con sets sin `pos`** (datos viejos o editados) → esos sets cuentan como drive, igual que al guardarlos; no se pierden ni rompen. Test: Task 1.
3. **Entradas del historial sin `kind` o de una rutina que ya no existe** → se clasifican por la rutina; si no existe, no cuentan en ningún tipo y no rompen. Test: Task 1.
4. **Fechas inválidas o ausentes** en un partido o sesión → quedan fuera de los períodos de 30 y 90 días y cuentan en "Todo". Test: Task 1.
5. **Súper tie-break y sets a medias** → el STB cuenta como set pero no suma games; un set a medias suma games pero no cuenta como set. Test: Task 1.

---

### Task 1: Cálculo de estadísticas

**Files:** Create `js/core/stats.js`, `tests/stats.test.js`.

**Interfaces (Produces):**

```js
PERIODS = [{ id: 'todo', label: 'Todo', days: null }, { id: '90', label: '90 días', days: 90 }, { id: '30', label: '30 días', days: 30 }]
rate(n, of) → { n, of, pct } | null                    // null si of es 0; pct redondeado
inPeriod(dateISO, days, now) → boolean                 // days null: siempre true
matchStats(matches, { days = null, now = new Date() } = {}) → {
  played,
  record: { won, lost, tied, noResult },
  winRate,                                             // rate(won, won + lost)
  byPosition: [{ id, label, played, won, lost, tied, rate }],          // solo posiciones con partidos; orden drive, reves, ambas
  bySide: [{ id, label, setsWon, setsLost, rate, gamesFor, gamesAgainst }],  // solo lados con sets o games; orden drive, reves
  byCategory: [{ label, played, won, lost, tied }],                    // de más a menos partidos
}
routineStats(matches, history, routinesById, { days = null, now = new Date() } = {}) → {
  calor:        { inMatches, sessions, seconds, top },   // inMatches: rate(partidos con la rutina hecha, partidos); top: { name, count } | null
  estiramiento: { inMatches, sessions, seconds, top },
}
```

Reglas: las del spec ("Reglas de cálculo"). Rutina hecha: `skipped <= items.length / 2`; rutina desconocida en un partido: hecha. Sesión del historial cuyo tipo no se puede determinar: se ignora.

- [ ] **Step 1: tests que fallan** (`tests/stats.test.js`), con estos casos y valores:
  - `rate(0, 0) === null`; `rate(2, 3)` → `{ n: 2, of: 3, pct: 67 }`.
  - Lista vacía → `played: 0`, `winRate: null`, `byPosition`, `bySide` y `byCategory` vacíos.
  - Cuatro partidos (drive ganado 6-4 6-3; drive perdido 3-6 2-6; revés empatado 6-4 4-6; drive sin sets) → `record` `{ won: 1, lost: 1, tied: 1, noResult: 1 }`, `winRate` `{ n: 1, of: 2, pct: 50 }`; `byPosition` drive `{ played: 3, won: 1, lost: 1, tied: 0 }`, revés `{ played: 1, tied: 1, rate: null }`.
  - Partido de ambas con sets `6-4 pos drive`, `3-6 pos reves`, `STB ganado pos reves`, más un set `3-2` sin `pos` → `bySide` drive `{ setsWon: 1, setsLost: 0, gamesFor: 9, gamesAgainst: 6 }`, revés `{ setsWon: 1, setsLost: 1, gamesFor: 3, gamesAgainst: 6 }`.
  - Por categoría: dos partidos de 6ta y uno de Suma 13 → `['6ta', 'Suma 13']` con sus cuentas.
  - Período: con `now` fijo, un partido de hace 10 días y otro de hace 60 → `days: 30` cuenta 1, `days: 90` cuenta 2, `days: null` cuenta 2; un partido sin fechas cuenta solo en `null`.
  - Rutinas: 4 partidos, 3 con `warmup` (uno con todos los ejercicios salteados) → `calor.inMatches` `{ n: 2, of: 4, pct: 50 }`; historial con 3 sesiones de calor (una sin `kind`, una salteada entera) y 1 de estiramiento → `calor.sessions: 2`, suma de `seconds` de las hechas, `top` con la rutina más repetida; una sesión de una rutina inexistente y sin `kind` se ignora.
- [ ] **Step 2:** `node --test tests/stats.test.js` → falla por módulo inexistente.
- [ ] **Step 3:** implementar `js/core/stats.js`.
- [ ] **Step 4:** `node --test` → pasa todo.

### Task 2: Pantalla y acceso

**Files:** Create `js/views/stats.js`. Modify `js/main.js`, `js/views/home.js`, `css/app.css`.

**Interfaces:** Consumes todo Task 1, `getMatches`, `getHistory`, `ROUTINES_BY_ID`, `durationLabel`, `BACK_BUTTON`, `wireBack`. Produces la ruta `#/estadisticas`.

- [ ] **Step 1:** leer la skill `dataviz` antes de escribir barras o tablas.
- [ ] **Step 2:** `js/views/stats.js`: selector de período (estado en memoria, arranca en "Todo") y secciones del spec. Cada fila con porcentaje muestra barra, porcentaje y cuenta; sin datos, guion. Sin partidos en el período: mensaje en lugar de las secciones de partidos.
- [ ] **Step 3:** ruta en `js/main.js` y enlace "Estadísticas" en el encabezado de "Últimos partidos" de `js/views/home.js`.
- [ ] **Step 4:** estilos en `css/app.css` (claro y oscuro).
- [ ] **Step 5:** `npm run sw && node --test` → pasa todo.
- [ ] **Step 6: verificación en navegador (375×812)** con datos sembrados: sin partidos; con partidos de los tres lados, empates, sin resultado, STB y rutinas; cambio de período; modo claro y oscuro.

### Task 3: Documentación

**Files:** Modify `README.md`.

- [ ] **Step 1:** README: sección de estadísticas y `js/core/stats.js` en la estructura.
- [ ] **Step 2:** `npm run sw && node --test` → pasa todo.
