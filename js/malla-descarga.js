// La imagen usa todos los semestres, aunque en la pantalla haya un filtro activo.
const FONDOS = { aprobado: '#c9ebd8', plan: '#d5e6ff', disponible: '#fff2cf', tav: '#fff2cf', bloqueado: '#edf0f4' };
const ANCHO = 270;
const MARGEN = 28;
const PASO = 282;
const POR_FILA = 5;

function partirNombre(ctx, nombre) {
  const lineas = [];
  let actual = '';
  for (const palabra of nombre.split(' ')) {
    const siguiente = actual ? actual + ' ' + palabra : palabra;
    if (actual && ctx.measureText(siguiente).width > ANCHO - 24) {
      lineas.push(actual);
      actual = palabra;
    } else {
      actual = siguiente;
    }
  }
  return [...lineas, actual];
}

export async function descargarMalla(malla, columnas, estadoDe) {
  const lienzo = document.createElement('canvas');
  const ctx = lienzo.getContext('2d');
  ctx.font = 'bold 17px Arial';
  const tarjetas = columnas.map(col => col.ramos.map(ramo => {
    const lineas = partirNombre(ctx, ramo.nombre);
    return { ramo, lineas, alto: lineas.length * 21 + 40, ...estadoDe(ramo) };
  }));
  const filas = [];
  for (let i = 0; i < columnas.length; i += POR_FILA) {
    const grupo = tarjetas.slice(i, i + POR_FILA);
    filas.push(Math.max(...grupo.map(col => col.reduce((alto, t) => alto + t.alto + 5, 0))) + 62);
  }
  lienzo.width = MARGEN * 2 + PASO * POR_FILA - (PASO - ANCHO);
  lienzo.height = 120 + filas.reduce((a, b) => a + b, 0);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, lienzo.width, lienzo.height);
  ctx.fillStyle = '#0c3f9b';
  ctx.font = 'bold 34px Arial';
  ctx.fillText(malla.nombre + ' · Ingeniería Civil Industrial', MARGEN, 52);
  ctx.font = '20px Arial';
  ctx.fillText('CEE · Universidad San Sebastián · Concepción', MARGEN, 85);
  let inicio = 112;
  columnas.forEach((col, i) => {
    const x = MARGEN + (i % POR_FILA) * PASO;
    ctx.fillStyle = '#0c3f9b';
    ctx.fillRect(x, inicio, ANCHO, 36);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 18px Arial';
    ctx.fillText('Semestre ' + col.semestre + (col.alternativa ? ' · Alternativa ' + col.alternativa : ''), x + 12, inicio + 25);
    let y = inicio + 41;
    for (const t of tarjetas[i]) {
      ctx.fillStyle = FONDOS[t.clave];
      ctx.fillRect(x, y, ANCHO, t.alto);
      ctx.fillStyle = '#182638';
      ctx.font = 'bold 17px Arial';
      t.lineas.forEach((linea, j) => ctx.fillText(linea, x + 12, y + 24 + j * 21));
      ctx.font = '16px Arial';
      const sct = t.ramo.sct == null ? 'SCT sin dato' : t.ramo.sct + ' SCT';
      ctx.fillText(t.etiqueta + ' · ' + sct, x + 12, y + t.alto - 11);
      y += t.alto + 5;
    }
    if ((i + 1) % POR_FILA === 0) inicio += filas[Math.floor(i / POR_FILA)];
  });
  const imagen = await new Promise(resolve => lienzo.toBlob(resolve, 'image/png'));
  if (!imagen) throw new Error('No se pudo generar el PNG');
  const url = URL.createObjectURL(imagen);
  const enlace = document.createElement('a');
  enlace.download = 'mi-malla-' + malla.id + '.png';
  enlace.href = url;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}
