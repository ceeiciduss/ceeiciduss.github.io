// Compra y venta entre estudiantes (sin pantalla, para probarlo en Node).
// No hay servidor: el estudiante prepara un correo al CEE, la directiva lo revisa y lo agrega a la pestaña «mercado».
// Así cada aviso pasa por una persona antes de publicarse, y la web solo muestra el usuario de Instagram que el estudiante eligió.

export const CATEGORIAS = ['Libros', 'Calculadoras', 'Materiales', 'Otros'];
export const ESTADOS_ARTICULO = ['Nuevo', 'Usado'];
export const DIAS_VIGENCIA = 60;
export const LIMITES = { titulo: 80, detalle: 300, ramo: 60 };

/** «@juan.perez», «instagram.com/juan.perez/» o «juan.perez» -> «juan.perez». Vacío si no es un usuario válido. */
export function usuarioInstagram(texto) {
  let t = String(texto ?? '').trim();
  const url = t.match(/instagram\.com\/([^/?#\s]+)/i);
  if (url) t = url[1];
  t = t.replace(/^@/, '').toLowerCase();
  return /^(?!.*\.\.)(?!\.)[a-z0-9._]{1,30}(?<!\.)$/.test(t) ? t : '';
}

/** «15000», «$15.000» o «15 000» -> 15000. Null si no es un monto válido (de 0 a 2 millones). */
export function leerPrecio(texto) {
  const t = String(texto ?? '').replace(/[$\s.]/g, '').trim();
  if (!/^\d{1,7}$/.test(t)) return null;
  const n = Number(t);
  return n <= 2000000 ? n : null;
}

const pesos = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP', maximumFractionDigits: 0 });

/** 15000 -> «$15.000»; 0 -> «Se regala». */
export function formatearPrecio(n) {
  return n === 0 ? 'Se regala' : pesos.format(n);
}

/** Revisa el aviso del formulario. Devuelve { ok, errores: { campo: mensaje }, aviso }. */
export function validarAviso(entrada) {
  const errores = {};
  const titulo = String(entrada.titulo ?? '').trim();
  const detalle = String(entrada.detalle ?? '').trim();
  const ramo = String(entrada.ramo ?? '').trim();
  if (!titulo) errores.titulo = 'Escribe qué vendes.';
  else if (titulo.length > LIMITES.titulo) errores.titulo = `Máximo ${LIMITES.titulo} caracteres.`;
  if (!CATEGORIAS.includes(entrada.categoria)) errores.categoria = 'Elige una categoría.';
  if (!ESTADOS_ARTICULO.includes(entrada.estado)) errores.estado = 'Elige si es nuevo o usado.';
  const precio = leerPrecio(entrada.precio);
  if (precio == null) errores.precio = 'Escribe el precio en pesos, sin decimales (0 si lo regalas).';
  if (detalle.length > LIMITES.detalle) errores.detalle = `Máximo ${LIMITES.detalle} caracteres.`;
  if (ramo.length > LIMITES.ramo) errores.ramo = `Máximo ${LIMITES.ramo} caracteres.`;
  const instagram = usuarioInstagram(entrada.instagram);
  if (!instagram) errores.instagram = 'Escribe tu usuario de Instagram (por ejemplo @tu.usuario).';
  if (!entrada.acepto) errores.acepto = 'Tienes que aceptar las reglas para publicar.';
  const ok = Object.keys(errores).length === 0;
  return { ok, errores, aviso: ok ? { titulo, categoria: entrada.categoria, estado: entrada.estado, precio, ramo, detalle, instagram } : null };
}

/** Correo listo para que el estudiante lo revise y lo envíe al CEE. */
export function correoAviso(aviso, correoCee) {
  const asunto = `Compra y venta: ${aviso.titulo}`;
  const cuerpo = [
    'Hola, quiero publicar este aviso en Compra y venta de la web del CEE:',
    '',
    `Qué vendo: ${aviso.titulo}`,
    `Categoría: ${aviso.categoria}`,
    `Estado: ${aviso.estado}`,
    `Precio: ${formatearPrecio(aviso.precio)}`,
    aviso.ramo ? `Ramo: ${aviso.ramo}` : null,
    aviso.detalle ? `Detalle: ${aviso.detalle}` : null,
    `Contacto: @${aviso.instagram} en Instagram`,
    '',
    'Acepto las reglas de Compra y venta y que se publique mi usuario de Instagram por 60 días.',
  ].filter((l) => l != null).join('\n');
  return `mailto:${correoCee}?subject=${encodeURIComponent(asunto)}&body=${encodeURIComponent(cuerpo)}`;
}

/**
 * Filas de la pestaña «mercado» que se muestran: con título, categoría válida, usuario y precio, publicadas hace
 * DIAS_VIGENCIA días o menos (y no en el futuro). Las más nuevas primero.
 * leerFecha viene de formato.js (se recibe para que este módulo no dependa del navegador).
 */
export function avisosVigentes(filas, hoy, leerFecha) {
  const limite = new Date(hoy);
  limite.setDate(limite.getDate() - DIAS_VIGENCIA);
  return filas
    .map((f) => ({
      fecha: leerFecha(f.fecha),
      titulo: String(f.titulo ?? '').trim(),
      categoria: CATEGORIAS.includes(f.categoria) ? f.categoria : 'Otros',
      estado: ESTADOS_ARTICULO.includes(f.estado) ? f.estado : '',
      precio: leerPrecio(f.precio),
      ramo: String(f.ramo ?? '').trim(),
      detalle: String(f.detalle ?? '').trim(),
      instagram: usuarioInstagram(f.instagram),
    }))
    .filter((a) => a.fecha && a.titulo && a.instagram && a.precio != null && a.fecha >= limite && a.fecha <= hoy)
    .sort((a, b) => b.fecha - a.fecha);
}
