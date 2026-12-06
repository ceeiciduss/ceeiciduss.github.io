// Reglas de una fecha del calendario que la directiva agrega desde el panel (panel.html).
// Sin pantalla: la usan panel-app.js (antes de enviar) y las pruebas. El Apps Script (apps-script/Calendario.gs)
// repite esta misma validación, porque lo que llega a un servidor nunca se da por bueno: si cambias una regla,
// cámbiala en los dos (tests/calendario.test.mjs compara ambos con los casos de tests/casos-calendario.mjs).

/** Tipos que se pueden elegir; el calendario los muestra como etiqueta. */
export const TIPOS = ['Evento', 'Charla', 'Deporte', 'Académico', 'Feriado'];

export const LIMITES = { titulo: 100, lugar: 100, descripcion: 300, enlace: 300, texto_enlace: 40 };
const DIAS_ATRAS = 365; // se puede cargar algo que ya pasó (para que quede en «Todo el semestre»), hasta un año
const DIAS_ADELANTE = 730; // y hasta dos años hacia adelante

/** Texto de una línea: sin espacios repetidos ni saltos de línea. */
function linea(valor) {
  return String(valor == null ? '' : valor).replace(/\s+/g, ' ').trim();
}

/** "2026-12-09" -> fecha local; null si no existe (por ejemplo 2026-02-31) o no viene en ese formato. */
export function fechaIso(texto) {
  const m = String(texto).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const fecha = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return fecha.getMonth() === Number(m[2]) - 1 ? fecha : null;
}

function sumarDias(fecha, dias) {
  return new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate() + dias);
}

/** Revisa una fecha del calendario. Devuelve { ok, errores: { campo: mensaje }, datos } con los textos ya limpios. */
export function validarEvento(entrada, ahora) {
  const datos = {
    fecha: linea(entrada.fecha),
    fecha_fin: linea(entrada.fecha_fin),
    hora: linea(entrada.hora),
    titulo: linea(entrada.titulo),
    tipo: linea(entrada.tipo),
    lugar: linea(entrada.lugar),
    descripcion: linea(entrada.descripcion),
    enlace: linea(entrada.enlace),
    texto_enlace: linea(entrada.texto_enlace),
  };
  const errores = {};
  const hoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate());
  const desde = sumarDias(hoy, -DIAS_ATRAS);
  const hasta = sumarDias(hoy, DIAS_ADELANTE);

  const fecha = fechaIso(datos.fecha);
  if (!datos.fecha) errores.fecha = 'Elige el día.';
  else if (!fecha) errores.fecha = 'Revisa el día: no es una fecha válida.';
  else if (fecha < desde || fecha > hasta) errores.fecha = 'Elige un día entre hace un año y dentro de dos años.';

  if (datos.fecha_fin) {
    const fin = fechaIso(datos.fecha_fin);
    if (!fin) errores.fecha_fin = 'Revisa el día de término: no es una fecha válida.';
    else if (fecha && fin <= fecha) errores.fecha_fin = 'El término tiene que ser después del día de inicio. Si dura un solo día, déjalo vacío.';
    else if (fin > hasta) errores.fecha_fin = 'Elige un término dentro de los próximos dos años.';
  }

  if (datos.hora && !/^([01]\d|2[0-3]):[0-5]\d$/.test(datos.hora)) errores.hora = 'Escribe la hora como 19:00.';

  if (datos.titulo.length < 3) errores.titulo = 'Escribe el nombre de la actividad.';
  else if (datos.titulo.length > LIMITES.titulo) errores.titulo = `El nombre puede tener hasta ${LIMITES.titulo} caracteres.`;

  if (TIPOS.indexOf(datos.tipo) === -1) errores.tipo = 'Elige el tipo.';

  if (datos.lugar.length > LIMITES.lugar) errores.lugar = `El lugar puede tener hasta ${LIMITES.lugar} caracteres.`;
  if (datos.descripcion.length > LIMITES.descripcion) errores.descripcion = `La descripción puede tener hasta ${LIMITES.descripcion} caracteres.`;

  if (datos.enlace) {
    // La misma regla que el Apps Script (que no tiene URL()): https:// y un dominio sin espacios
    const valido = /^https:\/\/[^\s/?#]+\.[^\s/?#]+(?:[/?#]\S*)?$/.test(datos.enlace);
    if (!valido) errores.enlace = 'El enlace tiene que empezar con https://';
    else if (datos.enlace.length > LIMITES.enlace) errores.enlace = `El enlace puede tener hasta ${LIMITES.enlace} caracteres.`;
  } else {
    datos.texto_enlace = ''; // sin enlace, el texto del botón no se usa
  }
  if (datos.texto_enlace.length > LIMITES.texto_enlace) errores.texto_enlace = `El texto del enlace puede tener hasta ${LIMITES.texto_enlace} caracteres.`;

  return { ok: Object.keys(errores).length === 0, errores, datos };
}

/** Correo que trae el token de Google, solo para mostrar «Conectado como…» (quien lo comprueba de verdad es el Apps Script). */
export function correoDelToken(token) {
  try {
    const parte = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    const texto = decodeURIComponent([...atob(parte)].map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
    return String(JSON.parse(texto).email || '');
  } catch {
    return '';
  }
}
