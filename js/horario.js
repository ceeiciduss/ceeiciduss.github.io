// Cada NRC se agrega con todos sus bloques. El plan no supone que T01 corresponda a T50.
import { OFERTA } from './horario-datos.js';

export const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes'];
export const tipos = { TEO: 'Teoría', LAB: 'Laboratorio', TAL: 'Taller' };
export const porNrc = new Map(OFERTA.map(s => [s.nrc, s]));
export const cursos = new Map();
for (const s of OFERTA) {
  if (!cursos.has(s.codigo)) cursos.set(s.codigo, []);
  cursos.get(s.codigo).push(s);
}
export const permitida = s => !s.reservas.length || s.reservas.includes('ICID');
export const clave = s => s.codigo + '/' + s.tipo;
export const normalizarHorario = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const bloqueTexto = ([d, a, b]) => (dias[d] || 'Día por confirmar') + ' ' + a + '–' + b;

export function agregar(plan, nrc) {
  const s = porNrc.get(nrc);
  if (!s || !permitida(s)) return plan;
  return [...plan.filter(x => clave(x) !== clave(s)), s];
}
export function recuperar(lista) {
  return Array.isArray(lista) ? lista.reduce(agregar, []) : [];
}
export function choques(s, plan) {
  const alertas = [];
  for (const otro of plan) {
    if (clave(s) === clave(otro)) continue;
    for (const [dia, a, b] of s.bloques) {
      for (const [d, x, y] of otro.bloques) {
        if (dia >= 0 && dia === d && a < y && x < b) {
          alertas.push({ s, otro, dia, inicio: a > x ? a : x, fin: b < y ? b : y });
        }
      }
    }
  }
  return alertas;
}
export function revisar(plan) {
  const topes = plan.flatMap((s, i) => choques(s, plan.slice(0, i)));
  const avisos = topes.map(({s, otro, dia, inicio, fin}) =>
    'Tope el ' + dias[dia].toLowerCase() + ' de ' + inicio + ' a ' + fin + ' entre los NRC ' + otro.nrc + ' y ' + s.nrc + '.');
  const faltan = [];
  for (const codigo of new Set(plan.map(s => s.codigo))) {
    const grupo = cursos.get(codigo);
    for (const tipo of new Set(grupo.map(s => s.tipo))) {
      if (!plan.some(s => s.codigo === codigo && s.tipo === tipo)) {
        faltan.push({ codigo, tipo });
        avisos.push(grupo[0].nombre + ' también ofrece ' + tipos[tipo].toLowerCase() +
          '. Si debes inscribir este componente, agrega su NRC.');
      }
    }
  }
  for (const s of plan) {
    if (s.bloques.some(([d]) => d < 0)) avisos.push('NRC ' + s.nrc + ' tiene bloques sin día. Confirma el horario en el portal.');
    if (s.bloques.some(([d,a,b], i) => d >= 0 && s.bloques.slice(i+1).some(([e,x,y]) => d===e && a<y && x<b)))
      avisos.push('NRC ' + s.nrc + ' tiene horarios superpuestos en la programación. Consulta a la carrera.');
  }
  return { topes, avisos, faltan };
}
export function semana(plan) {
  const horas = [...new Set(plan.flatMap(s => s.bloques.filter(b => b[0] >= 0).map(b => b[1])))].sort();
  return horas.map(hora => ({ hora, celdas: dias.map((_, i) => plan.flatMap(s =>
    s.bloques.filter(([d,a]) => d === i && a === hora).map(([, ,fin]) => ({ s, fin })))) }));
}
export function reserva(s) {
  return !s.reservas.length ? 'Sin reserva indicada' : 'Reserva ' + s.reservas.join(', ');
}
