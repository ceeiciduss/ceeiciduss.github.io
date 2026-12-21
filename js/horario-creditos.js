// Créditos SCT del semestre planificado en Mi horario, tomados de la malla interactiva (la programación no los trae).
// Tope por semestre: el mismo de la malla (MAX_SCT, 35). Pendiente confirmar con la carrera el +20 % del reglamento.
import { MALLAS } from './mallas.js';
import { MAX_SCT } from './malla.js';
import { cursos, codigosDeMalla } from './horario.js';

export const TOPE_SCT = MAX_SCT;
const porMalla = new Map();

// Código de la programación → SCT, según una malla; los ramos que no están en ella se buscan en la otra.
function tablaDe(malla) {
  if (!porMalla.has(malla.id)) {
    const t = new Map();
    for (const m of [malla, ...MALLAS.filter(x => x !== malla)]) {
      for (const r of m.ramos) {
        if (r.tav || r.sct == null) continue;
        for (const c of codigosDeMalla(r.nombre)) if (!t.has(c)) t.set(c, r.sct);
      }
    }
    porMalla.set(malla.id, t);
  }
  return porMalla.get(malla.id);
}

/** Total de SCT del plan (cada ramo cuenta una vez, aunque tenga teoría y laboratorio). */
export function creditosPlan(plan, nombreMalla = '') {
  const malla = MALLAS.find(m => m.nombre === nombreMalla) ?? MALLAS[0];
  const tabla = tablaDe(malla);
  const codigos = [...new Set(plan.map(s => s.codigo))];
  const total = codigos.filter(c => tabla.has(c)).reduce((suma, c) => suma + tabla.get(c), 0);
  const sinDato = codigos.filter(c => !tabla.has(c)).map(c => cursos.get(c)[0].nombre);
  const porCodigo = new Map(codigos.filter(c => tabla.has(c)).map(c => [c, tabla.get(c)]));
  return { malla: malla.nombre, total, tope: TOPE_SCT, exceso: Math.max(0, total - TOPE_SCT), sinDato, porCodigo };
}

/** Frases para la pantalla y las descargas. */
export function textoCreditos(info) {
  const lineas = ['Créditos: ' + info.total + ' de ' + info.tope + ' SCT (según la ' + info.malla + ').'];
  if (info.exceso) lineas.push('Te pasas por ' + info.exceso + ' SCT: el máximo por semestre es ' + info.tope + '. Quita un ramo o confirma con la carrera.');
  if (info.sinDato.length) lineas.push('Sin créditos en la malla: ' + info.sinDato.join(', ') + '. Confírmalos con la carrera.');
  return lineas;
}
