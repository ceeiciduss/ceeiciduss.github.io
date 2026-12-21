// Cada NRC se agrega con todos sus bloques. El plan no supone que T01 corresponda a T50.
import { OFERTA } from './horario-datos.js';

export const dias = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
export const tipos = { TEO: 'Teoría', LAB: 'Laboratorio', TAL: 'Taller', ELG: 'Electivo' };
// Correo de la jefatura del 20-dic-2026: el plan 2019 inscribe estos ramos con el código del plan 2024.
export const EQUIVALENCIAS = {
  'ICID G012': ['Gestión Financiera'],
  'ICID C002': ['Tecnología en Gestión Empresarial'],
  'ICID G008': ['Taller de Simulación'],
  'ICID F005': ['Gestión Estratégica'],
  'ICID D001': ['Introducción a la Economía y Microeconomía'],
};
// Electivo Gestión Personal y Habilidades para la Vida (ELECDGEE01) del plan 2024: se inscribe uno de estos tres.
export const ELECTIVO_DGEE = ['DGEE 0001', 'DGEE 0002', 'DGEE 0003'];
// Correo de la jefatura del 21-dic-2026: Electivo I conducente a diplomados (Electivo de Profundización I, 4 SCT).
// Para el diplomado, los electivos 1, 2 y 3 deben ser de la misma línea.
export const ELECTIVO_I = ['ICID 1038', 'ICID 1048', 'ICIF 1039', 'ICIF 1042', 'ICIV 1040', 'ICIV 1045', 'ICMI 1042', 'IESA 1010'];
// Mismo correo: Ciencias Exactas pidió dictarlos en semestre alterno; sus horarios se informan más adelante.
const ALTERNO = ['calculo diferencial e integral', 'algebra lineal', 'ecuaciones diferenciales', 'electricidad y magnetismo'];
// Nombres de la malla interactiva que no coinciden letra a letra con la programación.
const DESDE_MALLA = {
  'gestion personal y habilidades para la vida': ELECTIVO_DGEE,
  'electivo de profundizacion i': ELECTIVO_I,
  'introduccion a la economia': ['ICID D001'],
  'microeconomia': ['ICID D001'],
  'tecnologias en gestion empresarial': ['ICID C002'],
};
export const porNrc = new Map(OFERTA.map(s => [s.nrc, s]));
export const cursos = new Map();
for (const s of OFERTA) {
  if (!cursos.has(s.codigo)) cursos.set(s.codigo, []);
  cursos.get(s.codigo).push(s);
}
// Pestaña «ICID» y ramos por publicar: período regular. «OTRAS CARRERAS»: solo período especial, si quedan cupos.
export const permitida = s => s.cupo !== 'otras';
export const nrcTexto = s => s.cupo === 'pendiente' ? 'NRC por publicar' : 'NRC ' + s.nrc;
export const diasVisibles = plan => plan.some(s => s.bloques.some(([d]) => d === 5)) ? 6 : 5;
export const clave = s => s.codigo + '/' + s.tipo;
// Liga y Conector de la programación: una teoría con conector L1 va con un laboratorio de liga L1, y viceversa.
export const combinan = (a, b) => a.codigo !== b.codigo || a.tipo === b.tipo || !a.conector.length || !b.conector.length ||
  (a.conector.includes(b.liga) && b.conector.includes(a.liga));
export const pareja = (s, plan) => plan.filter(r => r.codigo === s.codigo && r.tipo !== s.tipo);
export const normalizarHorario = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim();
export const enAlterno = nombre => ALTERNO.includes(normalizarHorario(nombre).replace(/[^a-z0-9 ]/g, ''));
/** Códigos de la programación que corresponden a un ramo de la malla (vacío si no se dicta este semestre). */
export function codigosDeMalla(nombre) {
  const n = normalizarHorario(nombre).replace(/[^a-z0-9 ]/g, '');
  if (DESDE_MALLA[n]) return DESDE_MALLA[n];
  if (/^electivo( [ivx]+)?:? (de )?formacion integral/.test(n)) return [...cursos.keys()].filter(c => c.startsWith('CFIN'));
  return [...cursos].filter(([codigo, g]) => [g[0].nombre, ...(EQUIVALENCIAS[codigo] || [])]
    .some(x => normalizarHorario(x).replace(/[^a-z0-9 ]/g, '') === n)).map(([codigo]) => codigo);
}
// Los módulos USS duran 80 minutos y entre uno y otro hay 10 minutos de pausa (08:00–09:20, 09:30–10:50, …).
export const minutos = h => { const [a, b] = h.split(':').map(Number); return a * 60 + b; };
export const reloj = m => String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0');
export const finModulo = h => reloj(minutos(h) + 80);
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
    'Tope el ' + dias[dia].toLowerCase() + ' de ' + inicio + ' a ' + fin + ' entre ' + nombreCorto(otro) + ' y ' + nombreCorto(s) + '.');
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
  plan.forEach((s, i) => {
    for (const otro of plan.slice(0, i).filter(r => !combinan(s, r)))
      avisos.push('NRC ' + otro.nrc + ' (' + tipos[otro.tipo].toLowerCase() + ') y NRC ' + s.nrc + ' (' + tipos[s.tipo].toLowerCase() +
        ') no se inscriben juntos según la programación. Elige una sección compatible.');
  });
  for (const s of plan) {
    if (s.bloques.some(([d]) => d < 0)) avisos.push('NRC ' + s.nrc + ' tiene bloques sin día. Confirma el horario en el portal.');
    if (s.cupo === 'pendiente') avisos.push(s.nombre + ' aún no tiene NRC. Búscalo en el portal cuando la carrera lo publique.');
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
  if (s.cupo === 'pendiente') return 'Se dicta en este horario; la carrera publicará el NRC';
  if (s.cupo === 'otras') return 'Cupos de otras carreras · solo período especial, si quedan cupos';
  return 'Cupos para Industrial' + (s.reservas.length ? ' · reserva ' + s.reservas.join(', ') : '');
}
function nombreCorto(s) {
  return s.cupo === 'pendiente' ? s.nombre : 'NRC ' + s.nrc;
}
