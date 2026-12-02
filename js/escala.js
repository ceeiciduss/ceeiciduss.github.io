// Escala de notas: qué nota del 1,0 al 7,0 corresponde a cada puntaje de una prueba.
// Fórmula habitual en Chile, en dos tramos rectos: bajo el puntaje de exigencia (por ejemplo, 60 % del máximo) la nota
// sube de la mínima a la de aprobación; desde ahí, de la de aprobación a la máxima. Las notas se aproximan a un decimal.
// Funciones puras: se prueban con `node --test`.

import { leerNumero, leerNota } from './formato.js';
import { redondear1 } from './notas.js';

export const INICIALES = { maximo: '60', exigencia: '60', puntaje: '', notaMinima: '1,0', notaAprobacion: '4,0', notaMaxima: '7,0', paso: '1' };
export const PUNTAJE_TOPE = 500; // más que esto no es una prueba: es un error de tipeo
export const PASOS = [1, 0.5];

/** Puntaje con el que se obtiene justo la nota de aprobación: 60 % de 60 puntos = 36. */
export function puntajeExigencia({ maximo, exigencia }) {
  return (maximo * exigencia) / 100;
}

/** Nota sin aproximar que corresponde a un puntaje. */
export function notaExacta(puntaje, opciones) {
  const { maximo, notaMinima, notaAprobacion, notaMaxima } = opciones;
  const corte = puntajeExigencia(opciones);
  if (puntaje < corte) return notaMinima + ((notaAprobacion - notaMinima) * puntaje) / corte;
  return notaAprobacion + ((notaMaxima - notaAprobacion) * (puntaje - corte)) / (maximo - corte);
}

/** Nota aproximada a un decimal: 5,125 -> 5,1 y 3,958 -> 4,0. */
export function notaDe(puntaje, opciones) {
  return redondear1(notaExacta(puntaje, opciones));
}

/** Filas de la escala: de 0 al puntaje máximo, de `paso` en `paso`. El máximo siempre aparece aunque no calce con el paso. */
export function filasEscala(opciones) {
  const { maximo, paso } = opciones;
  const filas = [];
  const cantidad = Math.floor(maximo / paso + 1e-9);
  for (let i = 0; i <= cantidad; i++) filas.push(Math.round(i * paso * 100) / 100);
  if (filas[filas.length - 1] < maximo - 1e-9) filas.push(maximo);
  return filas.map((puntaje) => ({ puntaje, nota: notaDe(puntaje, opciones), exacta: notaExacta(puntaje, opciones) }));
}

/** Primer puntaje de la escala cuya nota (ya aproximada) llega a la de aprobación. */
export function puntajeParaAprobar(opciones) {
  return filasEscala(opciones).find((f) => f.nota >= opciones.notaAprobacion - 1e-9)?.puntaje ?? null;
}

/**
 * Revisa lo escrito en los campos (texto) y devuelve { ok, errores: { campo: mensaje }, opciones, puntaje }.
 * Las notas aceptan "4,0", "4" o "40", como en la calculadora; la exigencia, "60" o "60 %".
 */
export function validarEscala(entrada) {
  const errores = {};
  const maximo = leerNumero(entrada.maximo);
  const exigencia = leerNumero(entrada.exigencia);
  const notaMinima = leerNota(entrada.notaMinima);
  const notaAprobacion = leerNota(entrada.notaAprobacion);
  const notaMaxima = leerNota(entrada.notaMaxima);
  const paso = PASOS.includes(Number(entrada.paso)) ? Number(entrada.paso) : 1;
  const enEscala = (n) => n != null && !Number.isNaN(n) && n >= 1 && n <= 7;

  if (maximo == null) errores.maximo = 'Escribe el puntaje máximo de la prueba (por ejemplo 60).';
  else if (Number.isNaN(maximo) || maximo < 1 || maximo > PUNTAJE_TOPE) errores.maximo = `El puntaje máximo va entre 1 y ${PUNTAJE_TOPE}.`;

  if (exigencia == null) errores.exigencia = 'Escribe la exigencia (por ejemplo 60).';
  else if (Number.isNaN(exigencia) || exigencia < 1 || exigencia > 99) errores.exigencia = 'La exigencia va entre 1 y 99 % (por ejemplo 60).';

  if (!enEscala(notaMinima)) errores.notaMinima = 'La nota mínima va entre 1,0 y 7,0.';
  if (!enEscala(notaAprobacion)) errores.notaAprobacion = 'La nota para aprobar va entre 1,0 y 7,0.';
  else if (enEscala(notaMinima) && notaAprobacion <= notaMinima) errores.notaAprobacion = 'Tiene que ser mayor que la nota mínima.';
  if (!enEscala(notaMaxima)) errores.notaMaxima = 'La nota máxima va entre 1,0 y 7,0.';
  else if (enEscala(notaAprobacion) && notaMaxima <= notaAprobacion) errores.notaMaxima = 'Tiene que ser mayor que la nota para aprobar.';

  let puntaje = leerNumero(entrada.puntaje);
  if (puntaje != null && (Number.isNaN(puntaje) || puntaje < 0 || (!errores.maximo && puntaje > maximo))) {
    errores.puntaje = errores.maximo ? 'Revisa tu puntaje.' : `Tu puntaje va entre 0 y el máximo (${String(maximo).replace('.', ',')}).`;
    puntaje = null;
  }

  return {
    ok: Object.keys(errores).length === 0,
    errores,
    opciones: { maximo, exigencia, notaMinima, notaAprobacion, notaMaxima, paso },
    puntaje,
  };
}
