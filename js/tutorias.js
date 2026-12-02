// Validación de la solicitud de tutoría. Funciones puras: se prueban con `node --test`.
// La misma validación se repite en apps-script/Tutorias.gs, porque un servidor nunca debe confiar en lo que le manda el navegador.
// Si cambias una regla aquí, cámbiala también allá (las pruebas de ambos usan los mismos casos).

import { leerFecha, hoy } from './formato.js';

export const DOMINIO = '@correo.uss.cl';
export const MODALIDADES = ['Presencial en el campus', 'En línea', 'Me da igual'];
export const OTRO_RAMO = 'Otro ramo';
const DIAS_MAXIMOS = 120; // hasta cuatro meses hacia adelante

// Horario de tutorías: solo horas en punto, de 11:00 a 19:00 (7 pm). Para cambiarlo, edita estas dos líneas
// y las mismas de apps-script/Tutorias.gs.
export const PRIMERA_HORA = 11;
export const ULTIMA_HORA = 19;
export const HORAS = Array.from({ length: ULTIMA_HORA - PRIMERA_HORA + 1 }, (_, i) => `${String(PRIMERA_HORA + i).padStart(2, '0')}:00`);

/** "16:00" -> "16:00 (4 pm)"; "12:00" -> "12:00 (mediodía)". Así se entiende con o sin costumbre del formato de 24 horas. */
export function etiquetaHora(hora) {
  const h = Number(hora.slice(0, 2));
  if (h === 12) return `${hora} (mediodía)`;
  return `${hora} (${h > 12 ? h - 12 : h} ${h > 12 ? 'pm' : 'am'})`;
}

/**
 * Celular chileno: el formulario muestra «+569» fijo y el estudiante escribe los 8 números que siguen.
 * Devuelve esos 8 números ("12345678") o null. Si alguien pega el número completo también sirve:
 * "1234 5678", "9 1234 5678", "+56 9 1234-5678" o "+56912345678" -> "12345678".
 */
export function celularChileno(texto) {
  const limpio = String(texto ?? '').replace(/[\s.\-()+]/g, '');
  const m = limpio.match(/^(?:569|9)?(\d{8})$/);
  return m ? m[1] : null;
}

/** Como llega al correo y a la planilla: "1234 5678" -> "+56912345678". Si no es un celular, lo devuelve sin cambios. */
export function formatearCelular(texto) {
  const c = celularChileno(texto);
  return c ? `+569${c}` : String(texto ?? '').trim();
}

/** Lo que queda escrito en la casilla, al lado del +569 fijo: "912345678" -> "1234 5678". */
export function celularEnCasilla(texto) {
  const c = celularChileno(texto);
  return c ? `${c.slice(0, 4)} ${c.slice(4)}` : String(texto ?? '').trim();
}

export function normalizarCorreo(texto) {
  return String(texto ?? '').trim().toLowerCase();
}

/** true si es un correo institucional: algo@correo.uss.cl */
export function correoUssValido(texto) {
  return /^[a-z0-9._%+-]+@correo\.uss\.cl$/.test(normalizarCorreo(texto));
}

/** "12.345.678-5", "12345678-5" o "123456785" -> { cuerpo: '12345678', dv: '5' }; si no tiene forma de RUT, null. */
export function partesRut(texto) {
  const t = String(texto ?? '').toUpperCase().replace(/[.\s]/g, '').replace(/[‐–—]/g, '-');
  const m = t.match(/^0*(\d{1,9})-?([\dK])$/);
  return m ? { cuerpo: m[1], dv: m[2] } : null;
}

/** Dígito verificador con el algoritmo módulo 11 (factores 2, 3, 4, 5, 6, 7 de derecha a izquierda). */
export function digitoVerificador(cuerpo) {
  let suma = 0;
  let factor = 2;
  for (let i = cuerpo.length - 1; i >= 0; i--) {
    suma += Number(cuerpo[i]) * factor;
    factor = factor === 7 ? 2 : factor + 1;
  }
  const resto = 11 - (suma % 11);
  if (resto === 11) return '0';
  if (resto === 10) return 'K';
  return String(resto);
}

export function rutValido(texto) {
  const p = partesRut(texto);
  if (!p || Number(p.cuerpo) < 1000000) return false;
  return digitoVerificador(p.cuerpo) === p.dv;
}

/** "123456785" -> "12.345.678-5". Si no tiene forma de RUT, lo devuelve sin cambios. */
export function formatearRut(texto) {
  const p = partesRut(texto);
  if (!p) return String(texto ?? '').trim();
  return `${p.cuerpo.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${p.dv}`;
}

/**
 * Revisa toda la solicitud. Devuelve { ok, errores: { campo: mensaje }, datos } con los datos limpios
 * (correo en minúsculas, celular como +56912345678, RUT con puntos y guion, espacios recortados).
 */
export function validarSolicitud(entrada, ahora = new Date()) {
  const datos = {
    nombre: String(entrada.nombre ?? '').trim().replace(/\s+/g, ' '),
    correo: normalizarCorreo(entrada.correo),
    celular: formatearCelular(entrada.celular),
    rut: formatearRut(entrada.rut),
    ramo: String(entrada.ramo ?? '').trim(),
    detalle: String(entrada.detalle ?? '').trim(),
    fecha: String(entrada.fecha ?? '').trim(),
    hora: String(entrada.hora ?? '').trim(),
    modalidad: String(entrada.modalidad ?? '').trim(),
    acepta: entrada.acepta === true,
  };
  const errores = {};

  if (datos.nombre.length < 3) errores.nombre = 'Escribe tu nombre y apellido.';
  else if (datos.nombre.length > 80) errores.nombre = 'El nombre puede tener hasta 80 caracteres.';

  if (!datos.correo) errores.correo = 'Escribe tu correo institucional.';
  else if (!correoUssValido(datos.correo)) errores.correo = `Usa tu correo institucional: tiene que terminar en ${DOMINIO}.`;

  if (!String(entrada.celular ?? '').trim()) errores.celular = 'Escribe tu celular para coordinar la tutoría.';
  else if (!celularChileno(entrada.celular)) errores.celular = 'Revisa tu celular: después del +569 van 8 números (ejemplo: 1234 5678).';

  if (!String(entrada.rut ?? '').trim()) errores.rut = 'Escribe tu RUT.';
  else if (!rutValido(entrada.rut)) errores.rut = 'Revisa tu RUT: el dígito verificador no coincide (ejemplo: 12.345.678-5).';

  if (!datos.ramo) errores.ramo = 'Elige el ramo.';
  else if (datos.ramo.length > 100) errores.ramo = 'Elige un ramo de la lista.';

  if (datos.detalle.length > 500) errores.detalle = 'Puedes escribir hasta 500 caracteres.';
  else if (datos.ramo === OTRO_RAMO && !datos.detalle) errores.detalle = 'Cuéntanos qué ramo es.';

  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(datos.fecha) ? leerFecha(datos.fecha) : null;
  const inicio = hoy(ahora);
  const limite = new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + DIAS_MAXIMOS);
  if (!fecha) errores.fecha = 'Elige el día que te acomoda.';
  else if (fecha < inicio) errores.fecha = 'Elige un día desde hoy en adelante.';
  else if (fecha > limite) errores.fecha = 'Elige un día dentro de los próximos cuatro meses.';

  if (!datos.hora) errores.hora = 'Elige la hora.';
  else if (!HORAS.includes(datos.hora)) errores.hora = `Elige una hora en punto entre las ${HORAS[0]} y las ${HORAS[HORAS.length - 1]}.`;

  if (!MODALIDADES.includes(datos.modalidad)) errores.modalidad = 'Elige cómo prefieres la tutoría.';
  if (!datos.acepta) errores.acepta = 'Para buscarte un tutor necesitamos tu autorización para usar estos datos.';

  return { ok: Object.keys(errores).length === 0, errores, datos };
}
