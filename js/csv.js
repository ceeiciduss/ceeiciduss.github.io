// Lector de CSV sin dependencias (formato RFC 4180, el que entrega Google Sheets al "Publicar en la web").
// Soporta comillas, comas y saltos de línea dentro de un campo, comillas dobles escapadas ("") y BOM inicial.

/** Convierte el texto CSV en una lista de filas (cada fila, una lista de textos). */
export function parsearCSV(texto) {
  const filas = [];
  let fila = [];
  let campo = '';
  let enComillas = false;
  const t = String(texto ?? '').replace(/^﻿/, '');

  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (enComillas) {
      if (c === '"') {
        if (t[i + 1] === '"') { campo += '"'; i++; } // "" dentro de comillas = una comilla
        else enComillas = false;
      } else {
        campo += c;
      }
    } else if (c === '"') {
      enComillas = true;
    } else if (c === ',') {
      fila.push(campo);
      campo = '';
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(campo);
      filas.push(fila);
      fila = [];
      campo = '';
    } else {
      campo += c;
    }
  }
  if (campo !== '' || fila.length) {
    fila.push(campo);
    filas.push(fila);
  }
  return filas;
}

/** "Título del evento" -> "titulo_del_evento": así la directiva puede escribir encabezados con tildes o mayúsculas. */
export function normalizarClave(texto) {
  return String(texto ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

/** CSV con encabezados -> lista de objetos. Ignora filas vacías y recorta espacios. */
export function csvAObjetos(texto) {
  const filas = parsearCSV(texto).filter((f) => f.some((v) => v.trim() !== ''));
  if (!filas.length) return [];
  const claves = filas[0].map(normalizarClave);
  return filas.slice(1).map((f) => {
    const objeto = {};
    claves.forEach((clave, j) => {
      if (clave) objeto[clave] = (f[j] ?? '').trim();
    });
    return objeto;
  });
}
