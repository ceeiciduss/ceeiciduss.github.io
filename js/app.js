// Páginas con contenido de la planilla: inicio, calendario, convenios, información útil, preguntas frecuentes,
// toma de ramos, propuestas, actividades, directiva, buzón, bienvenida a mechones, prácticas, clubes y compra y venta.
// Cada página carga solo las pestañas que muestra: si el contenedor de una pestaña está en la página, se descarga.
// Regla de seguridad: todo lo que viene de la planilla se inserta como TEXTO (textContent), nunca como HTML,
// y los enlaces pasan por enlaceSeguro().

import { CONFIG } from './config.js';
import { csvAObjetos } from './csv.js';
import { leerFecha, hoy, esSi, leerNumero, enlaceSeguro } from './formato.js';
import { el, iniciarPagina } from './comun.js';
import { pintarInstagram } from './instagram.js';
import { esHito, proximoHito, textoCuenta, enlaceGoogleCalendar, enlacesSuscripcion } from './hitos.js';
import { CATEGORIAS, ESTADOS_ARTICULO, validarAviso, correoAviso, avisosVigentes, formatearPrecio } from './mercado.js';

const HOY = hoy();
const fDia = new Intl.DateTimeFormat('es-CL', { day: 'numeric' });
const fSemana = new Intl.DateTimeFormat('es-CL', { weekday: 'long' });
const fMesCorto = new Intl.DateTimeFormat('es-CL', { month: 'short' });
const fMes = new Intl.DateTimeFormat('es-CL', { month: 'long', year: 'numeric' });
const fCorta = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'short' });
const fLarga = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
const sinPunto = (t) => t.replace('.', '');
const mayuscula = (t) => t.charAt(0).toUpperCase() + t.slice(1);
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

// ---------- utilidades de DOM (el() viene de comun.js) ----------

function enlace(url, texto, clase = 'enlace-fuerte') {
  const href = enlaceSeguro(url);
  if (!href) return null;
  const externo = /^https?:/.test(href);
  return el('a', { clase, href, texto: texto || 'Ver más', target: externo ? '_blank' : null, rel: externo ? 'noopener' : null });
}

function vaciar(nodo) {
  nodo.replaceChildren();
  nodo.removeAttribute('aria-busy');
}

function mensajeVacio(contenedor, texto, etiqueta = 'li') {
  vaciar(contenedor);
  contenedor.append(el(etiqueta, { clase: 'vacio', texto }));
}

// ---------- pestañas de la planilla ----------

// Por cada pestaña: en qué contenedores se muestra (con lo que se dice si no carga) y cómo dibujarla.
const PESTANAS = {
  eventos: {
    contenedores: {
      'lista-proximo': 'No se pudo cargar el calendario',
      'lista-calendario': 'No se pudo cargar el calendario',
      'lista-mechones': 'No se pudieron cargar las fechas',
    },
    pintar: pintarEventos,
  },
  avisos: { contenedores: { 'lista-avisos': 'No se pudieron cargar los avisos' }, pintar: pintarAvisos },
  convenios: { contenedores: { 'lista-convenios': 'No se pudieron cargar los convenios' }, pintar: pintarConvenios },
  directiva: { contenedores: { 'lista-directiva': 'No se pudo cargar la directiva' }, pintar: pintarDirectiva },
  propuestas: { contenedores: { 'lista-propuestas': 'No se pudieron cargar las propuestas' }, pintar: pintarPropuestas },
  faq: {
    contenedores: { 'lista-pasos': 'No se pudo cargar la guía de toma de ramos', 'lista-preguntas': 'No se pudieron cargar las preguntas frecuentes' },
    pintar: pintarFaq,
  },
  actividades: { contenedores: { 'lista-actividades': 'No se pudieron cargar las actividades' }, pintar: pintarActividades },
  material: { contenedores: { 'lista-material': 'No se pudo cargar el material' }, pintar: pintarMaterial },
  recursos: { contenedores: { 'lista-recursos': 'No se pudo cargar la información útil' }, pintar: pintarRecursos },
  clubes: { contenedores: { 'lista-clubes': 'No se pudieron cargar los clubes' }, pintar: pintarClubes },
  mercado: { contenedores: { 'lista-mercado': 'No se pudieron cargar los avisos' }, pintar: pintarMercado },
  practicas: { contenedores: { 'lista-practicas': 'No se pudieron cargar las ofertas' }, pintar: pintarPracticas },
};

/** Los contenedores de la pestaña que sí están en esta página (vacío si la página no la usa). */
const enEstaPagina = (nombre) => Object.keys(PESTANAS[nombre].contenedores).map((id) => document.getElementById(id)).filter(Boolean);

async function cargar(nombre) {
  const local = enEstaPagina(nombre)[0]?.dataset.csvLocal || `contenido/${nombre}.csv`;
  const url = enlaceSeguro(CONFIG.planilla?.[nombre]) || local;
  const control = new AbortController();
  const espera = setTimeout(() => control.abort(), 10000);
  try {
    const respuesta = await fetch(url, { signal: control.signal });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    return csvAObjetos(await respuesta.text());
  } finally {
    clearTimeout(espera);
  }
}

function mostrarError(nombre) {
  for (const contenedor of enEstaPagina(nombre)) {
    vaciar(contenedor);
    const etiqueta = contenedor.tagName === 'UL' || contenedor.tagName === 'OL' ? 'li' : 'div';
    const reintentar = el('button', { type: 'button', clase: 'boton boton-secundario', texto: 'Reintentar' });
    reintentar.addEventListener('click', () => iniciar(nombre));
    const instagram = el('a', { href: enlaceSeguro(CONFIG.instagram) || null, texto: 'Instagram del CEE', target: '_blank', rel: 'noopener' });
    contenedor.append(
      el(etiqueta, { clase: 'estado-error' },
        el('p', { texto: `${PESTANAS[nombre].contenedores[contenedor.id]}. Revisa tu conexión y vuelve a intentarlo; mientras, la información también está en el ` }, instagram, '.'),
        reintentar),
    );
  }
}

/**
 * Fechas que la directiva agregó desde el panel (Apps Script del calendario). Nunca falla: si el script no responde,
 * el calendario muestra igual las fechas del CSV y solo queda un aviso en la consola.
 */
async function cargarPanel() {
  const url = enlaceSeguro(CONFIG.calendarioPanel);
  if (!url) return [];
  try {
    const respuesta = await fetch(`${url}?formato=csv`, { signal: AbortSignal.timeout(10000) });
    if (!respuesta.ok) throw new Error(`HTTP ${respuesta.status}`);
    return csvAObjetos(await respuesta.text());
  } catch (error) {
    console.warn('No se pudieron cargar las fechas del panel:', error);
    return [];
  }
}

async function iniciar(nombre) {
  try {
    if (nombre === 'eventos') {
      const [locales, delPanel] = await Promise.all([cargar(nombre), cargarPanel()]);
      PESTANAS.eventos.pintar([...locales, ...delPanel]);
      return;
    }
    PESTANAS[nombre].pintar(await cargar(nombre));
  } catch (error) {
    console.warn(`No se pudo cargar ${nombre}:`, error);
    mostrarError(nombre);
  }
}

// ---------- eventos: «Lo próximo» (inicio) y calendario ----------

function leerEventos(filas) {
  return filas
    .map((f) => ({
      inicio: leerFecha(f.fecha),
      fin: leerFecha(f.fecha_fin),
      hora: f.hora,
      titulo: f.titulo,
      tipo: f.tipo,
      lugar: f.lugar,
      descripcion: f.descripcion,
      enlace: f.enlace,
      textoEnlace: f.texto_enlace,
    }))
    .filter((e) => e.inicio && e.titulo)
    .map((e) => ({ ...e, fin: e.fin && e.fin > e.inicio ? e.fin : null }))
    .sort((a, b) => a.inicio - b.inicio);
}

const terminado = (e) => (e.fin || e.inicio) < HOY;

function pintarEventos(filas) {
  const eventos = leerEventos(filas);
  if (document.getElementById('lista-proximo')) pintarProximo(eventos);
  if (document.getElementById('lista-calendario')) pintarCalendario(eventos);
  if (document.getElementById('lista-mechones')) pintarMechones(eventos);
}

// El bloque de la izquierda ya muestra día y mes: aquí va solo el día de la semana o hasta cuándo dura.
function textoFechas(e) {
  if (!e.fin) return mayuscula(fSemana.format(e.inicio));
  return `Hasta el ${fCorta.format(e.fin)}`;
}

function detalleEvento(e) {
  const partes = [textoFechas(e)];
  if (e.hora) partes.push(`${e.hora} h`);
  if (e.lugar) partes.push(e.lugar);
  return partes.join(', ');
}

function bloqueDia(e, clase) {
  return el('time', { clase, datetime: e.inicio.toISOString().slice(0, 10) },
    el('span', { clase: 'dia-numero', texto: fDia.format(e.inicio) }),
    el('span', { clase: 'dia-mes', texto: sinPunto(fMesCorto.format(e.inicio)) }));
}

// Cuenta regresiva de la portada: la próxima fecha clave (inscripción, inicio de clases, solemnes, recesos…).
function pintarCuenta(eventos, yaVisibles) {
  const cuenta = document.getElementById('cuenta-regresiva');
  if (!cuenta) return;
  const hito = proximoHito(eventos, HOY, yaVisibles);
  cuenta.hidden = !hito;
  if (!hito) return;
  cuenta.replaceChildren(
    el('span', { clase: 'cuenta-dias', texto: textoCuenta(hito, hito.evento.fin ? fCorta.format(hito.evento.fin) : '') }),
    el('span', { clase: 'cuenta-que', texto: hito.enCurso || hito.dias < 2 ? hito.evento.titulo : `para: ${hito.evento.titulo}` }));
}

function pintarProximo(eventos) {
  const lista = document.getElementById('lista-proximo');
  const proximos = eventos.filter((e) => !terminado(e)).slice(0, 3);
  pintarCuenta(eventos, proximos);
  if (!proximos.length) return mensajeVacio(lista, 'No hay fechas próximas publicadas. Revisa el Instagram del CEE.');
  vaciar(lista);
  for (const e of proximos) {
    lista.append(el('li', { clase: 'proximo-item' },
      bloqueDia(e, 'proximo-dia'),
      el('div', {},
        el('p', { clase: 'proximo-titulo', texto: e.titulo }),
        el('p', { clase: 'proximo-detalle', texto: detalleEvento(e) }))));
  }
}

let filtroCalendario = 'proximos';
let eventosCargados = [];

function pintarCalendario(eventos) {
  eventosCargados = eventos;
  const contenedor = document.getElementById('lista-calendario');
  const visibles = filtroCalendario === 'todo' ? eventos : eventos.filter((e) => !terminado(e));
  if (!visibles.length) {
    return mensajeVacio(contenedor, filtroCalendario === 'todo' || !eventos.length
      ? 'Todavía no hay fechas publicadas. Mientras, revisa el Instagram del CEE.'
      : 'No hay fechas próximas. Mira «Todo el semestre» para ver las anteriores.', 'p');
  }
  vaciar(contenedor);
  const porMes = new Map();
  for (const e of visibles) {
    const clave = `${e.inicio.getFullYear()}-${e.inicio.getMonth()}`;
    if (!porMes.has(clave)) porMes.set(clave, []);
    porMes.get(clave).push(e);
  }
  for (const grupo of porMes.values()) {
    const lista = el('ol', { clase: 'eventos' });
    for (const e of grupo) {
      const pasado = terminado(e);
      lista.append(el('li', { clase: `evento${pasado ? ' evento-pasado' : ''}` },
        bloqueDia(e, 'evento-dia'),
        el('div', { clase: 'evento-cuerpo' },
          el('h3', { clase: 'evento-titulo', texto: e.titulo }),
          el('p', { clase: 'evento-detalle' },
            e.tipo ? el('span', { clase: 'etiqueta', texto: e.tipo }) : null,
            pasado ? el('span', { clase: 'etiqueta etiqueta-pasado', texto: 'Ya pasó' }) : null,
            el('span', { texto: detalleEvento(e) })),
          e.descripcion ? el('p', { clase: 'evento-descripcion', texto: e.descripcion }) : null,
          !pasado ? enlace(e.enlace, e.textoEnlace || 'Más información') : null,
          // Los eventos del CEE (no las fechas académicas ni los feriados, que ya trae la suscripción) se guardan de a uno
          !pasado && /^(evento|charla|deporte)$/i.test(e.tipo ?? '')
            ? el('a', { clase: 'evento-guardar', href: enlaceGoogleCalendar(e), target: '_blank', rel: 'noopener', texto: 'Agregar a Google Calendar' })
            : null)));
    }
    contenedor.append(el('section', { clase: 'mes' },
      el('h2', { clase: 'mes-titulo', texto: mayuscula(fMes.format(grupo[0].inicio)) }), lista));
  }
}

// «Recibe las fechas en tu calendario»: la suscripción al archivo calendario.ics que arma generar_paginas.py
function pintarSuscripcion() {
  const caja = document.getElementById('suscripcion');
  if (!caja) return;
  const enlaces = enlacesSuscripcion(new URL('calendario.ics', location.href).href);
  caja.querySelector('[data-suscribir="google"]').href = enlaces.google;
  caja.querySelector('[data-suscribir="apple"]').href = enlaces.apple;
  const copiar = caja.querySelector('[data-suscribir="copiar"]');
  const estado = caja.querySelector('.suscripcion-estado');
  copiar.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(enlaces.directo);
      estado.textContent = 'Enlace copiado. Pégalo en tu app de calendario, en «Agregar calendario desde URL».';
    } catch {
      estado.textContent = `Copia este enlace: ${enlaces.directo}`;
    }
  });
}

// ---------- bienvenida a mechones: las primeras fechas clave del semestre ----------

function pintarMechones(eventos) {
  const lista = document.getElementById('lista-mechones');
  const hitos = eventos.filter((e) => !terminado(e) && esHito(e)).slice(0, 6);
  if (!hitos.length) return mensajeVacio(lista, 'Las fechas del próximo semestre se publican en el calendario apenas la USS las confirme.');
  vaciar(lista);
  for (const e of hitos) {
    lista.append(el('li', { clase: 'proximo-item' },
      bloqueDia(e, 'proximo-dia'),
      el('div', {},
        el('p', { clase: 'proximo-titulo', texto: e.titulo }),
        el('p', { clase: 'proximo-detalle', texto: detalleEvento(e) }))));
  }
}

document.querySelectorAll('[data-filtro-calendario]').forEach((boton) => {
  boton.addEventListener('click', () => {
    filtroCalendario = boton.dataset.filtroCalendario;
    document.querySelectorAll('[data-filtro-calendario]').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
    pintarCalendario(eventosCargados);
  });
});

// ---------- avisos (inicio) ----------

function pintarAvisos(filas) {
  const seccion = document.getElementById('avisos');
  const lista = document.getElementById('lista-avisos');
  const avisos = filas
    .map((f) => ({ ...f, fechaD: leerFecha(f.fecha), venceD: leerFecha(f.vence), destacadoB: esSi(f.destacado) }))
    .filter((a) => a.titulo && (!a.venceD || a.venceD >= HOY))
    .sort((a, b) => (b.destacadoB - a.destacadoB) || ((b.fechaD || 0) - (a.fechaD || 0)));
  if (!avisos.length) {
    seccion.hidden = true; // sin avisos vigentes, la sección no aparece
    return;
  }
  seccion.hidden = false;
  vaciar(lista);
  for (const a of avisos) {
    lista.append(el('li', { clase: `aviso${a.destacadoB ? ' aviso-destacado' : ''}` },
      a.destacadoB ? el('p', { clase: 'aviso-marca', texto: 'Importante' }) : null,
      el('h3', { clase: 'aviso-titulo', texto: a.titulo }),
      a.texto ? el('p', { texto: a.texto }) : null,
      a.fechaD ? el('p', { clase: 'aviso-fecha' }, el('time', { datetime: a.fechaD.toISOString().slice(0, 10), texto: `Publicado el ${fLarga.format(a.fechaD)}` })) : null,
      enlace(a.enlace, a.texto_enlace)));
  }
}

// ---------- convenios ----------

let convenios = [];
let categoriaActual = 'Todos';

function pintarConvenios(filas) {
  convenios = filas
    .map((f) => ({ ...f, venceD: leerFecha(f.vigente_hasta) }))
    .filter((c) => c.nombre && c.beneficio && (!c.venceD || c.venceD >= HOY));
  const categorias = ['Todos', ...[...new Set(convenios.map((c) => c.categoria).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es'))];
  const filtro = document.getElementById('filtro-convenios');
  filtro.replaceChildren();
  if (categorias.length > 2) {
    for (const categoria of categorias) {
      const boton = el('button', { type: 'button', texto: categoria, 'aria-pressed': String(categoria === categoriaActual) });
      boton.addEventListener('click', () => {
        categoriaActual = categoria;
        filtro.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
        dibujarConvenios();
      });
      filtro.append(boton);
    }
  }
  dibujarConvenios();
}

function dibujarConvenios() {
  const lista = document.getElementById('lista-convenios');
  const visibles = categoriaActual === 'Todos' ? convenios : convenios.filter((c) => c.categoria === categoriaActual);
  if (!visibles.length) return mensajeVacio(lista, 'Todavía no hay convenios publicados. Si conoces un local que quiera sumarse, escríbenos al buzón.');
  vaciar(lista);
  for (const c of visibles) {
    lista.append(el('li', { clase: 'cupon' },
      el('p', { clase: 'cupon-talon', texto: c.categoria || 'Convenio' }),
      el('div', { clase: 'cupon-cuerpo' },
        /^[a-z0-9-]+\.(?:png|webp)$/.test(c.logo || '')
          ? el('img', { clase: 'cupon-logo', src: 'img/convenios/' + c.logo, alt: '' }) : null,
        el('p', { clase: 'cupon-beneficio', texto: c.beneficio }),
        el('h2', { clase: 'cupon-nombre', texto: c.nombre }),
        c.condiciones ? el('p', { clase: 'cupon-condiciones', texto: c.condiciones }) : null,
        c.direccion ? el('p', { clase: 'cupon-condiciones', texto: c.direccion }) : null,
        c.venceD ? el('p', { clase: 'cupon-condiciones', texto: `Vigente hasta el ${fLarga.format(c.venceD)}` }) : null,
        enlace(c.enlace, 'Ver el local'))));
  }
}

// ---------- propuestas ----------

const ESTADOS = {
  cumplida: { clase: 'cumplida', texto: 'Cumplida', icono: '✓' },
  curso: { clase: 'curso', texto: 'En curso', icono: '◐' },
  pendiente: { clase: 'pendiente', texto: 'Pendiente', icono: '○' },
};

// Mientras ninguna fila tenga estado, la página solo presenta las propuestas: no inventa avances de 0 %.
function leerEstado(texto) {
  const t = String(texto ?? '').toLowerCase();
  if (t.startsWith('cumpl') || t.startsWith('lista') || t.startsWith('hecha')) return ESTADOS.cumplida;
  if (t.includes('curso') || t.includes('proceso')) return ESTADOS.curso;
  return ESTADOS.pendiente;
}

// Las propuestas se agrupan por la columna «area» (como las perspectivas del Proyecto 2030 de la UdeC);
// las que no tienen área van al final. Con una sola área (o ninguna) se muestra la lista de siempre.
const SIN_AREA = 'Otras propuestas';
const areaDe = (p) => String(p.area ?? '').trim() || SIN_AREA;

function segmentos(propuestas) {
  const barra = el('span', { clase: 'segmentos', 'aria-hidden': 'true' });
  for (const p of propuestas) barra.append(el('span', { clase: `segmento-${p.estado.clase}` }));
  return barra;
}

function itemPropuesta(p, numero, nivel, conArea, conSeguimiento) {
  const idBarra = `avance-${numero}`;
  const meta = [conArea ? p.area : '', p.actualizadoD ? `actualizado el ${fLarga.format(p.actualizadoD)}` : ''].filter(Boolean).join(', ');
  return el('li', { clase: 'propuesta' },
    el('div', { clase: 'propuesta-texto' },
      el(nivel, { clase: 'propuesta-titulo', texto: p.propuesta }),
      p.detalle ? el('p', { clase: 'propuesta-detalle', texto: p.detalle }) : null,
      meta ? el('p', { clase: 'propuesta-meta', texto: mayuscula(meta) }) : null),
    conSeguimiento && el('div', { clase: 'propuesta-estado' },
      el('p', { clase: `estado estado-${p.estado.clase}` },
        el('span', { 'aria-hidden': 'true', texto: p.estado.icono }), p.estado.texto),
      el('div', { clase: 'propuesta-avance' },
        el('label', { for: idBarra, texto: `${p.avance} % de avance` }),
        el('progress', { id: idBarra, max: '100', value: String(p.avance), clase: `progreso-${p.estado.clase}` }))));
}

function pintarPropuestas(filas) {
  const contenedor = document.getElementById('lista-propuestas');
  const resumen = document.getElementById('resumen-propuestas');
  const propuestas = filas.filter((f) => f.propuesta).map((f) => {
    const estado = leerEstado(f.estado);
    let avance = leerNumero(f.avance);
    if (avance == null || Number.isNaN(avance)) avance = estado === ESTADOS.cumplida ? 100 : 0;
    return { ...f, estado, avance: Math.min(100, Math.max(0, Math.round(avance))), actualizadoD: leerFecha(f.actualizado) };
  });
  const conSeguimiento = filas.some((f) => f.propuesta && String(f.estado ?? '').trim());
  resumen.replaceChildren();
  if (!propuestas.length) return mensajeVacio(contenedor, 'Las propuestas se publican aquí apenas estén listas.', 'p');

  // Cifras bajo el encabezado: total, cumplidas, en curso y pendientes, más el avance promedio.
  const cuantas = (estado) => propuestas.filter((p) => p.estado === estado).length;
  const promedio = Math.round(propuestas.reduce((t, p) => t + p.avance, 0) / propuestas.length);
  const cifra = (n, uno, varios, clase = '') =>
    el('p', { clase: `cifra ${clase}`.trim() }, el('strong', { texto: String(n) }), n === 1 ? uno : varios);
  const areas = [...new Set(propuestas.map(areaDe))];
  resumen.classList.toggle('cifras-dos', !conSeguimiento);
  if (!conSeguimiento) resumen.append(cifra(propuestas.length, 'propuesta', 'propuestas'), cifra(areas.length, 'área', 'áreas'));
  else resumen.append(
    cifra(propuestas.length, 'propuesta', 'propuestas'),
    cifra(cuantas(ESTADOS.cumplida), 'cumplida', 'cumplidas', 'cifra-cumplida'),
    cifra(cuantas(ESTADOS.curso), 'en curso', 'en curso', 'cifra-curso'),
    cifra(cuantas(ESTADOS.pendiente), 'pendiente', 'pendientes'),
    el('div', { clase: 'cifras-avance' },
      el('p', { texto: `Avance promedio: ${promedio} %` }),
      el('progress', { max: '100', value: String(promedio), 'aria-label': 'Avance promedio de las propuestas' })));

  vaciar(contenedor);
  const enOrden = [...areas.filter((a) => a !== SIN_AREA), ...areas.filter((a) => a === SIN_AREA)];
  if (enOrden.length < 2) {
    contenedor.append(el('ul', { clase: 'propuestas' }, ...propuestas.map((p, i) => itemPropuesta(p, i + 1, 'h2', true, conSeguimiento))));
    return;
  }
  let numero = 0;
  for (const area of enOrden) {
    const lista = propuestas.filter((p) => areaDe(p) === area);
    const cumplidas = lista.filter((p) => p.estado === ESTADOS.cumplida).length;
    const enCurso = lista.filter((p) => p.estado === ESTADOS.curso).length;
    const cuenta = !conSeguimiento ? plural(lista.length, 'propuesta', 'propuestas') : `${cumplidas} de ${lista.length} ${lista.length === 1 ? 'cumplida' : 'cumplidas'}${enCurso ? `, ${enCurso} en curso` : ''}`;
    contenedor.append(el('section', { clase: 'eje' },
      el('div', { clase: 'eje-cabeza' },
        el('div', { clase: 'eje-textos' },
          el('h2', { clase: 'eje-nombre', texto: area }),
          el('p', { clase: 'eje-cuenta', texto: cuenta })),
        conSeguimiento && segmentos(lista)),
      el('ul', { clase: 'propuestas' }, ...lista.map((p) => itemPropuesta(p, ++numero, 'h3', false, conSeguimiento)))));
  }
}

// ---------- actividades: lo que ya pasó, por año y de lo más nuevo a lo más antiguo ----------

function pintarActividades(filas) {
  const contenedor = document.getElementById('lista-actividades');
  const actividades = filas
    .map((f) => ({ fecha: leerFecha(f.fecha), titulo: f.titulo, lugar: f.lugar, texto: f.texto, fotos: f.fotos, textoFotos: f.texto_fotos }))
    .filter((a) => a.fecha && a.titulo && a.fecha <= HOY) // lo que viene va en el calendario
    .sort((a, b) => b.fecha - a.fecha);
  if (!actividades.length) {
    return mensajeVacio(contenedor, 'Aquí van a aparecer las actividades del CEE con sus fotos. Mientras, míralas en Instagram.', 'p');
  }
  vaciar(contenedor);
  const porAnio = new Map();
  for (const a of actividades) {
    const anio = a.fecha.getFullYear();
    if (!porAnio.has(anio)) porAnio.set(anio, []);
    porAnio.get(anio).push(a);
  }
  for (const [anio, lista] of porAnio) {
    contenedor.append(el('section', { clase: 'anio', 'aria-labelledby': `anio-${anio}` },
      el('h2', { clase: 'anio-titulo', id: `anio-${anio}` },
        String(anio), el('span', { clase: 'anio-cuenta', texto: plural(lista.length, 'actividad', 'actividades') })),
      el('ol', { clase: 'eventos' }, ...lista.map((a) => el('li', { clase: 'evento' },
        bloqueDia({ inicio: a.fecha }, 'evento-dia'),
        el('div', { clase: 'evento-cuerpo' },
          el('h3', { clase: 'evento-titulo', texto: a.titulo }),
          a.lugar ? el('p', { clase: 'evento-detalle', texto: a.lugar }) : null,
          a.texto ? el('p', { clase: 'evento-descripcion', texto: a.texto }) : null,
          enlace(a.fotos, a.textoFotos || 'Ver fotos')))))));
  }
}

// ---------- información útil: un bloque por tema, con atajos arriba ----------

const SIN_CATEGORIA = 'Otros';
const categoriaDe = (r) => String(r.categoria ?? '').trim() || SIN_CATEGORIA;

function pintarRecursos(filas) {
  const contenedor = document.getElementById('lista-recursos');
  const saltos = document.getElementById('saltos-recursos');
  const recursos = filas.filter((f) => f.titulo);
  if (!recursos.length) {
    saltos.hidden = true;
    return mensajeVacio(contenedor, 'Pronto vas a encontrar aquí becas, salud, trámites y documentos. Mientras, pregúntanos en el buzón.', 'p');
  }
  vaciar(contenedor);
  const porOrden = (a, b) => (leerNumero(a.orden) || 0) - (leerNumero(b.orden) || 0);
  const categorias = [...new Set(recursos.map(categoriaDe))];
  const enOrden = [...categorias.filter((c) => c !== SIN_CATEGORIA), ...categorias.filter((c) => c === SIN_CATEGORIA)];
  // id con prefijo «tema-», para no chocar con otros id de la página: informacion.html#tema-salud-y-bienestar
  const idDe = (c) => `tema-${aAncla(c)}`;
  saltos.replaceChildren(...enOrden.map((c) => el('a', { href: `#${idDe(c)}`, texto: c })));
  saltos.hidden = enOrden.length < 2;
  for (const categoria of enOrden) {
    const lista = recursos.filter((r) => categoriaDe(r) === categoria).sort(porOrden);
    contenedor.append(el('section', { clase: 'tema', id: idDe(categoria), 'aria-labelledby': `${idDe(categoria)}-titulo` },
      el('h2', { clase: 'tema-titulo', id: `${idDe(categoria)}-titulo`, texto: categoria }),
      el('ul', { clase: 'recursos' }, ...lista.map((r) => el('li', { clase: 'recurso' },
        el('h3', { clase: 'recurso-titulo', texto: r.titulo }),
        r.texto ? el('p', { clase: 'recurso-texto', texto: r.texto }) : null,
        enlace(r.enlace, r.texto_enlace || 'Abrir'))))));
  }
  // Si se entró con un tema en la dirección (informacion.html#tema-estudios), ir a él ahora que ya existe.
  const pedido = decodeURIComponent(location.hash.slice(1));
  if (pedido) document.getElementById(pedido)?.scrollIntoView();
}

// ---------- material de estudio: un bloque plegable por ramo, con buscador y filtro por tipo ----------

const TIPOS_MATERIAL = ['Pruebas', 'Guías', 'Clases'];
const sinTildes = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function itemMaterial(m) {
  const detalle = [m.fechaD ? fLarga.format(m.fechaD) : '', m.detalle].filter(Boolean).join(', ');
  return el('li', {}, el('a', { clase: 'archivo', href: m.url, target: '_blank', rel: 'noopener' },
    el('span', { clase: 'archivo-titulo', texto: m.titulo }),
    detalle ? el('span', { clase: 'archivo-detalle', texto: detalle }) : null,
    m.conPauta ? el('span', { clase: 'etiqueta', texto: 'Con pauta' }) : null));
}

function pintarMaterial(filas) {
  const contenedor = document.getElementById('lista-material');
  const buscador = document.getElementById('buscador-material');
  const entrada = document.getElementById('buscar-material');
  const cuenta = document.getElementById('cuenta-material');
  const botones = [...buscador.querySelectorAll('[data-tipo]')];
  const alfabetico = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
  const material = filas
    .map((f) => ({ ...f, fechaD: leerFecha(f.fecha), url: enlaceSeguro(f.enlace), conPauta: esSi(f.pauta) }))
    .filter((m) => m.ramo && m.titulo && TIPOS_MATERIAL.includes(m.tipo) && /^https:/.test(m.url))
    .map((m) => ({ ...m, palabras: sinTildes(`${m.ramo} ${m.tipo} ${m.titulo} ${m.detalle} ${m.fechaD ? m.fechaD.getFullYear() : ''}`) }))
    .sort((a, b) => alfabetico(a.ramo, b.ramo) || alfabetico(a.titulo, b.titulo) || (b.fechaD || 0) - (a.fechaD || 0) || alfabetico(a.detalle, b.detalle));
  if (!material.length) return mensajeVacio(contenedor, 'Estamos juntando el material. Si tienes algo para compartir, escríbenos.', 'p');

  let tipo = '';
  const dibujar = () => {
    const buscadas = sinTildes(entrada.value).split(/[^a-z0-9]+/).filter(Boolean);
    const visibles = material.filter((m) => {
      if (tipo && m.tipo !== tipo) return false;
      const partes = m.palabras.split(/[^a-z0-9]+/);
      // Un número corto va completo: «solemne 1» no es «2016»
      return buscadas.every((x) => (/^\d{1,2}$/.test(x) ? partes.includes(x) : m.palabras.includes(x)));
    });
    const ramos = [...new Set(visibles.map((m) => m.ramo))];
    cuenta.textContent = `${plural(visibles.length, 'archivo', 'archivos')} en ${plural(ramos.length, 'ramo', 'ramos')}`;
    if (!visibles.length) return mensajeVacio(contenedor, 'No hay material con esa búsqueda. Intenta con el nombre del ramo.', 'p');
    vaciar(contenedor);
    for (const ramo of ramos) {
      const suyos = visibles.filter((m) => m.ramo === ramo);
      const tipos = TIPOS_MATERIAL.filter((t) => suyos.some((m) => m.tipo === t));
      // Al buscar, los ramos encontrados se ven abiertos
      contenedor.append(el('details', { clase: 'ramo-material', id: `ramo-${aAncla(ramo)}`, open: buscadas.length > 0 },
        el('summary', {},
          el('span', { clase: 'ramo-material-nombre', texto: ramo }),
          el('span', { clase: 'ramo-material-cuenta', texto: tipos.map((t) => `${suyos.filter((m) => m.tipo === t).length} ${t.toLowerCase()}`).join(', ') })),
        ...tipos.map((t) => el('section', { clase: 'ramo-material-tipo' },
          el('h2', { texto: t }),
          el('ul', { clase: 'archivos' }, ...suyos.filter((m) => m.tipo === t).map(itemMaterial))))));
    }
  };
  buscador.hidden = false;
  entrada.oninput = dibujar;
  for (const boton of botones) {
    boton.onclick = () => {
      tipo = boton.dataset.tipo;
      botones.forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
      dibujar();
    };
  }
  dibujar();
  // material.html#ramo-algebra abre ese ramo
  const pedido = document.getElementById(decodeURIComponent(location.hash.slice(1)) || 'sin-ramo');
  if (pedido?.tagName === 'DETAILS') { pedido.open = true; pedido.scrollIntoView(); }
}

// ---------- pestaña faq: pasos (toma de ramos) y preguntas frecuentes ----------

function pintarFaq(filas) {
  const porOrden = (a, b) => (leerNumero(a.orden) || 0) - (leerNumero(b.orden) || 0);
  if (document.getElementById('lista-pasos')) pintarPasos(filas.filter((f) => /^paso/i.test(f.tipo) && f.titulo).sort(porOrden));
  if (document.getElementById('lista-preguntas')) pintarPreguntas(filas.filter((f) => /^pregunta/i.test(f.tipo) && f.titulo).sort(porOrden));
}

function pintarPasos(pasos) {
  const lista = document.getElementById('lista-pasos');
  if (!pasos.length) return mensajeVacio(lista, 'La guía de toma de ramos se publica antes del próximo periodo de inscripción.');
  vaciar(lista);
  for (const p of pasos) {
    lista.append(el('li', { clase: 'paso' },
      el('h3', { clase: 'paso-titulo', texto: p.titulo }),
      p.texto ? el('p', { texto: p.texto }) : null,
      enlace(p.enlace, p.texto_enlace)));
  }
}

// Las preguntas se agrupan por la columna «tema»; las que no tienen tema van al final.
const SIN_TEMA = 'Otras preguntas';
let preguntasCargadas = [];
let temaActual = null; // null = todas

/** «Toma de ramos» -> «toma-de-ramos»: sirve para enlazar a un tema (preguntas-frecuentes.html#toma-de-ramos). */
const aAncla = (texto) => texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const temaDe = (p) => String(p.tema ?? '').trim() || SIN_TEMA;

function temasEnOrden() {
  const temas = [...new Set(preguntasCargadas.map(temaDe))];
  return [...temas.filter((t) => t !== SIN_TEMA), ...temas.filter((t) => t === SIN_TEMA)];
}

function pintarPreguntas(preguntas) {
  preguntasCargadas = preguntas;
  const temas = temasEnOrden();
  const pedido = decodeURIComponent(location.hash.slice(1));
  temaActual = temas.find((t) => aAncla(t) === pedido) ?? null;
  const filtro = document.getElementById('filtro-temas');
  filtro.replaceChildren();
  if (temas.length > 1) {
    for (const tema of [null, ...temas]) {
      const boton = el('button', { type: 'button', texto: tema ?? 'Todas', 'aria-pressed': String(tema === temaActual) });
      boton.addEventListener('click', () => {
        temaActual = tema;
        filtro.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
        // La dirección queda con el tema elegido, para compartirla: preguntas-frecuentes.html#tutorias
        history.replaceState(null, '', tema ? `#${aAncla(tema)}` : location.pathname + location.search);
        dibujarPreguntas();
      });
      filtro.append(boton);
    }
  }
  dibujarPreguntas();
}

function dibujarPreguntas() {
  const contenedor = document.getElementById('lista-preguntas');
  if (!preguntasCargadas.length) return mensajeVacio(contenedor, 'Las preguntas frecuentes se publican aquí pronto. Mientras, escríbenos en el buzón.', 'p');
  vaciar(contenedor);
  const temas = temasEnOrden();
  for (const tema of temas) {
    if (temaActual && tema !== temaActual) continue;
    const preguntas = preguntasCargadas.filter((p) => temaDe(p) === tema);
    contenedor.append(el('section', { clase: 'tema' },
      temas.length > 1 ? el('h2', { clase: 'tema-titulo', texto: tema }) : null,
      el('div', { clase: 'preguntas' }, ...preguntas.map((p) => el('details', { clase: 'pregunta' },
        el('summary', { texto: p.titulo }),
        el('div', { clase: 'pregunta-respuesta' },
          p.texto ? el('p', { texto: p.texto }) : null,
          enlace(p.enlace, p.texto_enlace)))))));
  }
}

// ---------- directiva ----------

function iniciales(nombre) {
  const limpio = nombre.replace(/\(.*?\)/g, '').trim();
  return limpio.split(/\s+/).slice(0, 2).map((p) => p.charAt(0).toUpperCase()).join('');
}

function itemPersona(p, nivel) {
  // Una imagen de esta web (img/directiva/nombre.webp) o un enlace público a una foto
  const propia = String(p.foto ?? '').trim();
  const foto = /^img\/[a-z0-9/-]+\.(webp|jpg|png)$/.test(propia) ? propia : enlaceSeguro(propia);
  const avatar = /^(https?:|img\/)/.test(foto)
    ? el('img', { clase: 'avatar', src: foto, alt: '', loading: 'lazy', width: '96', height: '96' })
    : el('span', { clase: 'avatar', 'aria-hidden': 'true', texto: iniciales(p.nombre || p.cargo) });
  return el('li', { clase: 'persona' },
    avatar,
    el('div', {},
      el(nivel, { clase: 'persona-cargo', texto: p.cargo || 'Directiva' }),
      p.nombre ? el('p', { clase: 'persona-nombre', texto: p.nombre }) : null,
      p.descripcion ? el('p', { clase: 'persona-descripcion', texto: p.descripcion }) : null));
}

// La columna «grupo» (Mesa directiva, Coordinación, Delegación…) arma un bloque por equipo; sin ella sale una sola lista.
function pintarDirectiva(filas) {
  const contenedor = document.getElementById('lista-directiva');
  const personas = filas.filter((f) => f.cargo || f.nombre).sort((a, b) => (leerNumero(a.orden) || 99) - (leerNumero(b.orden) || 99));
  if (!personas.length) return mensajeVacio(contenedor, 'La directiva se publica aquí pronto.', 'p');
  vaciar(contenedor);
  const grupoDe = (p) => String(p.grupo ?? '').trim();
  for (const grupo of new Set(personas.map(grupoDe))) {
    contenedor.append(el('section', { clase: 'equipo' },
      grupo ? el('h2', { clase: 'equipo-titulo', texto: grupo }) : null,
      el('ul', { clase: 'personas' }, ...personas.filter((p) => grupoDe(p) === grupo).map((p) => itemPersona(p, grupo ? 'h3' : 'h2')))));
  }
}

// ---------- clubes y deportes: los que la directiva publica en la pestaña «clubes» ----------

function pintarClubes(filas) {
  const lista = document.getElementById('lista-clubes');
  const clubes = filas.filter((f) => f.nombre).sort((a, b) => String(a.nombre).localeCompare(String(b.nombre), 'es'));
  if (!clubes.length) {
    return mensajeVacio(lista, 'Todavía no hay clubes de la carrera publicados. ¿Tienes uno o quieres armarlo? Escríbenos y lo sumamos.');
  }
  vaciar(lista);
  for (const c of clubes) {
    const detalle = [c.horario, c.lugar].filter(Boolean).join(', ');
    lista.append(el('li', { clase: 'recurso' },
      c.tipo ? el('p', { clase: 'etiqueta', texto: c.tipo }) : null,
      el('h3', { clase: 'recurso-titulo', texto: c.nombre }),
      c.descripcion ? el('p', { clase: 'recurso-texto', texto: c.descripcion }) : null,
      detalle ? el('p', { clase: 'recurso-texto', texto: detalle }) : null,
      enlace(c.contacto, c.texto_contacto || 'Contactar')));
  }
}

// ---------- compra y venta: avisos aprobados por la directiva (pestaña «mercado») ----------

let avisosMercado = [];
let categoriaMercado = 'Todos';

function pintarMercado(filas) {
  avisosMercado = avisosVigentes(filas, HOY, leerFecha);
  const filtro = document.getElementById('filtro-mercado');
  filtro.replaceChildren();
  const presentes = CATEGORIAS.filter((c) => avisosMercado.some((a) => a.categoria === c));
  if (presentes.length > 1) {
    for (const categoria of ['Todos', ...presentes]) {
      const boton = el('button', { type: 'button', texto: categoria, 'aria-pressed': String(categoria === categoriaMercado) });
      boton.addEventListener('click', () => {
        categoriaMercado = categoria;
        filtro.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b === boton)));
        dibujarMercado();
      });
      filtro.append(boton);
    }
  }
  dibujarMercado();
}

function dibujarMercado() {
  const lista = document.getElementById('lista-mercado');
  const visibles = categoriaMercado === 'Todos' ? avisosMercado : avisosMercado.filter((a) => a.categoria === categoriaMercado);
  if (!visibles.length) return mensajeVacio(lista, 'No hay avisos publicados ahora. Publica el tuyo con el formulario de abajo.');
  vaciar(lista);
  for (const a of visibles) {
    const meta = [a.estado, a.ramo ? `Ramo: ${a.ramo}` : '', `Publicado el ${fCorta.format(a.fecha)}`].filter(Boolean).join(' · ');
    lista.append(el('li', { clase: 'aviso-venta' },
      el('p', { clase: 'aviso-venta-precio', texto: formatearPrecio(a.precio) }),
      el('h3', { clase: 'aviso-venta-titulo', texto: a.titulo }),
      el('p', { clase: 'etiqueta', texto: a.categoria }),
      a.detalle ? el('p', { clase: 'recurso-texto', texto: a.detalle }) : null,
      el('p', { clase: 'aviso-venta-meta', texto: meta }),
      el('a', { clase: 'enlace-fuerte', href: `https://www.instagram.com/${a.instagram}/`, target: '_blank', rel: 'noopener', texto: `Escribir a @${a.instagram}` })));
  }
}

function iniciarFormularioMercado() {
  const formulario = document.getElementById('formulario-mercado');
  if (!formulario) return;
  const correo = String(CONFIG.correo || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
    formulario.hidden = true;
    document.getElementById('mercado-sin-correo').hidden = false;
    return;
  }
  const llenar = (id, opciones) => {
    const select = document.getElementById(id);
    for (const o of opciones) select.append(el('option', { value: o, texto: o }));
  };
  llenar('m-categoria', CATEGORIAS);
  llenar('m-estado', ESTADOS_ARTICULO);
  const estado = document.getElementById('estado-mercado');
  formulario.addEventListener('submit', (evento) => {
    evento.preventDefault();
    const datos = Object.fromEntries(new FormData(formulario));
    const { ok, errores, aviso } = validarAviso({ ...datos, acepto: formulario.elements.acepto.checked });
    for (const campo of ['titulo', 'categoria', 'estado', 'precio', 'ramo', 'detalle', 'instagram', 'acepto']) {
      const nodo = document.getElementById(`m-${campo}-error`);
      const entrada = document.getElementById(`m-${campo}`);
      nodo.textContent = errores[campo] || '';
      nodo.hidden = !errores[campo];
      entrada.setAttribute('aria-invalid', String(Boolean(errores[campo])));
    }
    if (!ok) {
      estado.textContent = 'Revisa los campos marcados.';
      formulario.querySelector('[aria-invalid="true"]')?.focus();
      return;
    }
    estado.textContent = 'Se abrió un correo con tu aviso: revísalo y envíalo. Lo publicamos cuando la directiva lo apruebe.';
    location.href = correoAviso(aviso, correo);
  });
}

// ---------- prácticas: ofertas que llegan al CEE (pestaña «practicas») ----------

function pintarPracticas(filas) {
  const lista = document.getElementById('lista-practicas');
  const ofertas = filas
    .map((f) => ({ ...f, cierreD: leerFecha(f.cierre) }))
    .filter((o) => o.empresa && o.cargo && (!o.cierreD || o.cierreD >= HOY))
    .sort((a, b) => (a.cierreD || Infinity) - (b.cierreD || Infinity));
  if (!ofertas.length) {
    return mensajeVacio(lista, 'Ahora no hay ofertas abiertas que hayan llegado al CEE. Revisa los portales de abajo, que se actualizan todos los días.');
  }
  vaciar(lista);
  for (const o of ofertas) {
    const detalle = [o.ciudad, o.modalidad, o.cierreD ? `Postula hasta el ${fLarga.format(o.cierreD)}` : ''].filter(Boolean).join(' · ');
    lista.append(el('li', { clase: 'recurso' },
      el('p', { clase: 'etiqueta', texto: o.empresa }),
      el('h3', { clase: 'recurso-titulo', texto: o.cargo }),
      o.detalle ? el('p', { clase: 'recurso-texto', texto: o.detalle }) : null,
      detalle ? el('p', { clase: 'recurso-texto', texto: detalle }) : null,
      enlace(o.enlace, 'Ver la oferta')));
  }
}

// ---------- buzón (sale de config.js, no de la planilla) ----------

function pintarBuzon() {
  const accion = document.getElementById('buzon-accion');
  if (!accion) return;
  const buzon = enlaceSeguro(CONFIG.buzon);
  const instagram = enlaceSeguro(CONFIG.instagram);
  accion.replaceChildren(buzon
    ? el('a', { clase: 'boton boton-buzon', href: buzon, target: '_blank', rel: 'noopener', texto: 'Escribir una sugerencia' })
    : el('p', { clase: 'buzon-pronto' }, 'El formulario se activa pronto. Mientras, escríbenos por ',
        el('a', { href: instagram || null, target: '_blank', rel: 'noopener', texto: 'Instagram' }), '.'));
}

// ---------- arranque ----------

iniciarPagina();
pintarBuzon();
pintarSuscripcion();
iniciarFormularioMercado();
pintarInstagram();
for (const nombre of Object.keys(PESTANAS)) {
  if (enEstaPagina(nombre).length) iniciar(nombre);
}
