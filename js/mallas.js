// Las dos mallas que se cursan hoy en la carrera (15-nov-2026): la 2024 (plan nuevo) y la antigua.
// La malla interactiva deja elegir cuál sigue cada estudiante; Tutorías ofrece los ramos de las dos.

import { RAMOS } from './malla-datos.js';
import { RAMOS_2024 } from './malla-datos-2024.js';
import { expandirNiveles } from './malla.js';

// `clave`: dónde se guardan en el dispositivo los ramos aprobados y el semestre armado de cada malla
// (la antigua conserva la clave de siempre para no perder lo que ya se había marcado).
export const MALLAS = [
  { id: '2024', nombre: 'Malla 2024', ramos: expandirNiveles(RAMOS_2024), clave: 'ceeicid-malla-2024' },
  { id: 'antigua', nombre: 'Malla antigua', ramos: RAMOS, clave: 'ceeicid-malla' },
];

export const mallaPorId = (id) => MALLAS.find((m) => m.id === id) ?? MALLAS[0];

const normalizar = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/**
 * Ramos para elegir en Tutorías: los de las dos mallas, por semestre y sin repetir nombres (si un ramo está en las dos,
 * va en el semestre de la malla 2024). Sin prácticas ni ramos sin créditos. Devuelve [{ semestre, nombres }].
 */
export function ramosParaTutorias() {
  const vistos = new Set();
  const porSemestre = new Map();
  for (const m of MALLAS) {
    const ordenados = [...m.ramos].sort((a, b) => a.semestre - b.semestre || a.fila - b.fila);
    for (const r of ordenados) {
      if (r.tav || r.sct == null || vistos.has(normalizar(r.nombre))) continue;
      vistos.add(normalizar(r.nombre));
      if (!porSemestre.has(r.semestre)) porSemestre.set(r.semestre, []);
      porSemestre.get(r.semestre).push(r.nombre);
    }
  }
  return [...porSemestre.entries()].sort((a, b) => a[0] - b[0]).map(([semestre, nombres]) => ({ semestre, nombres }));
}
