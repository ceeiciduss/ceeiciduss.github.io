// Lectura tolerante de lo que la directiva escribe en la planilla: fechas, sí/no, números y enlaces.

/**
 * Fecha local (sin hora) desde "2026-11-20", "20-11-2026" o "20/11/2026".
 * Google Sheets publica las fechas con el formato con que se ven (en Chile, día/mes/año).
 * Devuelve null si no es una fecha válida.
 */
export function leerFecha(texto) {
  const t = String(texto ?? '').trim();
  let a, m, d;
  let r = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (r) {
    [a, m, d] = [Number(r[1]), Number(r[2]), Number(r[3])];
  } else {
    r = t.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
    if (!r) return null;
    [d, m, a] = [Number(r[1]), Number(r[2]), Number(r[3])];
  }
  const fecha = new Date(a, m - 1, d);
  // Rechaza fechas imposibles como 31-02-2026 (Date las "corre" al mes siguiente).
  if (fecha.getFullYear() !== a || fecha.getMonth() !== m - 1 || fecha.getDate() !== d) return null;
  return fecha;
}

/** Hoy a las 00:00 (hora del dispositivo), para comparar con fechas sin hora. */
export function hoy(ahora = new Date()) {
  return new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
}

/** "sí", "si", "x", "1", "true" -> true. Cualquier otra cosa -> false. */
export function esSi(texto) {
  return ['si', 'sí', 'x', '1', 'true', 'verdadero', 'yes'].includes(String(texto ?? '').trim().toLowerCase());
}

/** "4,5" o "4.5" o "30%" o "30 %" -> número. Vacío -> null. Texto inválido -> NaN. */
export function leerNumero(texto) {
  const t = String(texto ?? '').replace('%', '').trim().replace(',', '.');
  if (t === '') return null;
  if (!/^-?\d+(\.\d+)?$/.test(t) && !/^-?\.\d+$/.test(t)) return NaN;
  return Number(t);
}

/**
 * Nota chilena escrita como la escriben los estudiantes, en escala 1 a 7 o 10 a 70:
 *   "4,5", "4.5" o "45" -> 4,5 · "30" -> 3,0 · "5" -> 5,0 · "3,95", "39,5" o "395" -> 3,95.
 * Vacío -> null. Texto inválido -> NaN. El rango 1,0 a 7,0 lo revisa la calculadora.
 */
export function leerNota(texto) {
  const n = leerNumero(texto);
  if (n == null || Number.isNaN(n)) return n;
  if (n >= 10 && n <= 70) return n / 10; // escala 10 a 70: "45" y "39,5"
  if (n >= 100 && n <= 700 && Number.isInteger(n)) return n / 100; // tres dígitos: "395"
  return n;
}

/**
 * Páginas de la web, sin «.html», en el orden del menú (Tus ramos, Vida universitaria y El CEE).
 * Si se agrega una, sumarla también en scripts/generar_paginas.py con el mismo orden (lo revisa tests/sitio.test.mjs).
 */
export const PAGINAS = [
  'index',
  'malla', 'horario', 'toma-de-ramos', 'electivos', 'calculadora', 'escala-de-notas', 'material', 'tutorias', 'practicas',
  'mechones', 'calendario', 'convenios', 'becas', 'clubes', 'mercado', 'informacion', 'preguntas-frecuentes',
  'propuestas', 'actividades', 'directiva', 'buzon',
  'panel', // panel de la directiva: enlace directo al final del menú y en el pie
  'privacidad', // solo en el pie
];

/**
 * Solo deja pasar enlaces https, http y mailto, o a una página de esta web:
 *   "#convenios" o "convenios.html" -> "convenios.html" · "#inicio" -> "index.html" · "malla.html#algo" se respeta.
 * Una ancla que no es una página ("#preguntas") queda igual: es un lugar de la misma página.
 * Cualquier otro (por ejemplo "javascript:" o una página que no existe) se descarta.
 */
export function enlaceSeguro(texto) {
  const t = String(texto ?? '').trim();
  if (!t) return '';
  const ancla = t.match(/^#([a-z0-9-]+)$/i);
  if (ancla) {
    const nombre = ancla[1].toLowerCase();
    if (nombre === 'inicio') return 'index.html';
    return PAGINAS.includes(nombre) ? `${nombre}.html` : t;
  }
  const pagina = t.match(/^([a-z0-9-]+)\.html(#[a-z0-9-]+)?$/i);
  if (pagina) {
    const nombre = pagina[1].toLowerCase();
    return PAGINAS.includes(nombre) ? `${nombre}.html${pagina[2] ?? ''}` : '';
  }
  try {
    const url = new URL(t);
    return ['https:', 'http:', 'mailto:'].includes(url.protocol) ? url.href : '';
  } catch {
    return '';
  }
}

/** Número con coma decimal y un decimal: 4 -> "4,0". */
export function nota1(n) {
  return n.toFixed(1).replace('.', ',');
}

/** Número con coma decimal y dos decimales: 3.95 -> "3,95". */
export function nota2(n) {
  return n.toFixed(2).replace('.', ',');
}
