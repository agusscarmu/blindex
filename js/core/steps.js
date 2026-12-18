// Convierte una rutina (lista de ejercicios con duración) en la secuencia
// lineal de pasos que recorre el reproductor.
//
// Tipos de paso:
//   prep   → "Prepárate": muestra el ejercicio que viene
//   work   → el ejercicio en sí
//   switch → pausa corta para cambiar de lado
// side: 0 = sin lados, 1 = primer lado, 2 = segundo lado

export const DEFAULT_TIMING = { prepFirst: 5, prep: 3, switchSide: 3 };

export function buildSteps(routine, exercisesById, timing = DEFAULT_TIMING) {
  const t = { ...DEFAULT_TIMING, ...timing };
  const steps = [];

  routine.items.forEach((item, exIndex) => {
    const ex = exercisesById[item.ex];
    if (!ex) throw new Error(`Ejercicio desconocido: ${item.ex}`);

    const base = { exId: ex.id, exIndex };
    const prepDur = exIndex === 0 ? t.prepFirst : t.prep;

    if (ex.sides) {
      steps.push({ ...base, kind: 'prep', side: 1, dur: prepDur });
      steps.push({ ...base, kind: 'work', side: 1, dur: item.dur });
      steps.push({ ...base, kind: 'switch', side: 2, dur: t.switchSide });
      steps.push({ ...base, kind: 'work', side: 2, dur: item.dur });
    } else {
      steps.push({ ...base, kind: 'prep', side: 0, dur: prepDur });
      steps.push({ ...base, kind: 'work', side: 0, dur: item.dur });
    }
  });

  return steps;
}

export function routineDuration(routine, exercisesById, timing = DEFAULT_TIMING) {
  return buildSteps(routine, exercisesById, timing)
    .filter(s => !timing.workOnly || s.kind === 'work')
    .reduce((sum, s) => sum + s.dur, 0);
}
