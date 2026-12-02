// Calculadora de notas (escala chilena 1,0 a 7,0).
// Pregunta que responde: "¿qué nota necesito en lo que me falta para llegar a la meta (por defecto 4,0)?".
// Aproximación (activada por defecto): el promedio final se redondea a un decimal, así que 3,95 sube a 4,0 y aprueba.
// Por eso, con aproximación, basta terminar con la meta menos 0,05. Si un ramo no aproxima, se desactiva.
// Funciones puras: no tocan la página, por eso se prueban con `node --test`.

export const NOTA_MIN = 1;
export const NOTA_MAX = 7;
const TOLERANCIA = 1e-9;

/** Redondea hacia arriba a un decimal: si necesitas 3,25 tienes que sacar 3,3. */
export function techo1(x) {
  return Math.ceil(x * 10 - TOLERANCIA) / 10;
}

/** Redondea hacia arriba a dos decimales: si necesitas 3,125 tienes que sacar 3,13. */
export function techo2(x) {
  return Math.ceil(x * 100 - 1e-7) / 100;
}

/** Redondeo habitual a un decimal (3,95 -> 4,0; 3,94 -> 3,9). */
export function redondear1(x) {
  return Math.round(x * 10 + TOLERANCIA) / 10;
}

/** Corta a dos decimales sin redondear: un 3,946 se muestra 3,94 (no 3,95, que aprobaría). */
export function truncar2(x) {
  return Math.floor(x * 100 + 1e-7) / 100;
}

/**
 * @param {{nota: number|null, peso: number|null}[]} evaluaciones  nota null = aún no la tienes; peso en %.
 * @param {number} meta  nota que quieres alcanzar (4,0 para aprobar).
 * @param {{aproximar?: boolean}} opciones  aproximar = el promedio final se redondea a un decimal (3,95 sube a 4,0).
 * @returns {{
 *   estado: 'sin-datos'|'errores'|'pesos-invalidos'|'aprobado'|'reprobado'|'asegurado'|'posible'|'imposible',
 *   errores: {indice: number, campo: 'nota'|'peso', mensaje: string}[],
 *   pesoTotal: number, pesoPendiente: number, acumulado: number, umbral: number, aproximar: boolean,
 *   promedioActual: number|null,
 *   necesaria: number|null,          // mínimo en lo que falta, con dos decimales (hacia arriba)
 *   necesariaUnDecimal: number|null, // lo mismo si las notas se ponen con un decimal
 *   notaFinal: number|null,          // promedio final exacto (cuando ya están todas las notas)
 *   notaFinalAproximada: number|null // promedio final redondeado a un decimal (si se aproxima)
 * }}
 */
export function calcular(evaluaciones, meta = 4, { aproximar = true } = {}) {
  const errores = [];
  const filas = evaluaciones.filter((e) => !(e.nota == null && e.peso == null)); // filas totalmente vacías no cuentan

  filas.forEach((e) => {
    const indice = evaluaciones.indexOf(e);
    if (e.peso == null || Number.isNaN(e.peso)) {
      errores.push({ indice, campo: 'peso', mensaje: 'Escribe cuánto pondera (por ejemplo 30).' });
    } else if (e.peso <= 0 || e.peso > 100) {
      errores.push({ indice, campo: 'peso', mensaje: 'La ponderación va entre 1 y 100 %.' });
    }
    if (e.nota != null && (Number.isNaN(e.nota) || e.nota < NOTA_MIN || e.nota > NOTA_MAX)) {
      errores.push({ indice, campo: 'nota', mensaje: 'La nota va entre 1,0 y 7,0 (por ejemplo 45 o 4,5).' });
    }
  });

  const umbral = aproximar ? meta - 0.05 : meta;
  const base = {
    errores, umbral, aproximar, pesoTotal: 0, pesoPendiente: 0, acumulado: 0, promedioActual: null,
    necesaria: null, necesariaUnDecimal: null, notaFinal: null, notaFinalAproximada: null,
  };
  if (!filas.length) return { ...base, estado: 'sin-datos' };
  if (errores.length) return { ...base, estado: 'errores' };

  const pesoTotal = filas.reduce((s, e) => s + e.peso, 0);
  const conNota = filas.filter((e) => e.nota != null);
  const pesoConNota = conNota.reduce((s, e) => s + e.peso, 0);
  const pesoPendiente = pesoTotal - pesoConNota;
  const acumulado = conNota.reduce((s, e) => s + (e.nota * e.peso) / 100, 0);
  const promedioActual = pesoConNota > 0 ? (acumulado * 100) / pesoConNota : null;
  const resultado = { ...base, pesoTotal, pesoPendiente, acumulado, promedioActual };

  if (Math.abs(pesoTotal - 100) > 0.01) return { ...resultado, estado: 'pesos-invalidos' };

  if (pesoPendiente <= TOLERANCIA) {
    const notaFinalAproximada = aproximar ? redondear1(acumulado) : null;
    const llega = aproximar ? notaFinalAproximada >= meta - TOLERANCIA : acumulado >= meta - TOLERANCIA;
    return { ...resultado, notaFinal: acumulado, notaFinalAproximada, estado: llega ? 'aprobado' : 'reprobado' };
  }

  const exacta = (umbral - acumulado) / (pesoPendiente / 100);
  const necesaria = Math.max(NOTA_MIN, techo2(exacta));
  const necesariaUnDecimal = Math.max(NOTA_MIN, techo1(exacta));
  let estado = 'posible';
  if (exacta <= NOTA_MIN) estado = 'asegurado';
  else if (necesaria > NOTA_MAX) estado = 'imposible';
  return { ...resultado, necesaria, necesariaUnDecimal, estado };
}
