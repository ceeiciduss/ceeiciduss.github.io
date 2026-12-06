// Página «Panel de la directiva»: entrar con Google y agregar o borrar fechas del calendario.
// Quien decide si alguien puede editar es el Apps Script del calendario (apps-script/Calendario.gs): revisa con Google
// el token de cada pedido y que el correo esté en la pestaña «Editores». Aquí solo se muestra la pantalla.
// El token vive solo en memoria: al recargar la página hay que volver a entrar.

import { CONFIG } from './config.js';
import { validarEvento, correoDelToken, TIPOS } from './panel.js';
import { enlaceSeguro, leerFecha, hoy } from './formato.js';
import { el, iniciarPagina } from './comun.js';

const GSI = 'https://accounts.google.com/gsi/client';
const CAMPOS = ['fecha', 'fecha_fin', 'hora', 'titulo', 'tipo', 'lugar', 'descripcion', 'enlace', 'texto_enlace'];
const OPCIONALES = ['fecha_fin', 'descripcion', 'enlace', 'texto_enlace']; // van dentro de «Más detalles»
const fLarga = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const fCorta = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long' });

const destino = enlaceSeguro(CONFIG.calendarioPanel);
const clientId = String(CONFIG.googleClientId || '').trim();
const $ = (id) => document.getElementById(id);
const formulario = $('formulario-evento');
const botonAgregar = $('agregar-evento');

let token = null;
let eventos = [];

// ---------- pantalla ----------

function mostrar(estado) {
  $('panel-pronto').hidden = estado !== 'pronto';
  $('panel-acceso').hidden = estado !== 'acceso';
  $('panel-trabajo').hidden = estado !== 'trabajo';
}

function avisar(nodo, texto, tipo = 'info') {
  nodo.className = `estado-envio estado-${tipo}`;
  nodo.replaceChildren(texto ? el('p', { texto }) : '');
}

function fechaIsoLocal(fecha) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

function mayuscula(t) {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function detalle(e) {
  const inicio = leerFecha(e.fecha);
  const fin = leerFecha(e.fecha_fin);
  const partes = [inicio ? mayuscula(fLarga.format(inicio)) : e.fecha];
  if (fin) partes[0] += ` al ${fCorta.format(fin)}`;
  if (e.hora) partes.push(`${e.hora} h`);
  if (e.lugar) partes.push(e.lugar);
  if (e.tipo) partes.push(e.tipo);
  return partes.join(' · ');
}

function itemEvento(e) {
  const borrarBoton = el('button', { type: 'button', clase: 'boton boton-secundario', texto: 'Borrar', 'aria-label': `Borrar «${e.titulo}»` });
  borrarBoton.addEventListener('click', () => borrar(e, borrarBoton));
  return el('li', { clase: 'panel-evento' },
    el('div', {},
      el('p', { clase: 'panel-evento-titulo', texto: e.titulo }),
      el('p', { clase: 'panel-evento-detalle', texto: detalle(e) }),
      e.creado_por ? el('p', { clase: 'panel-evento-autor', texto: `Agregó: ${e.creado_por}` }) : null),
    borrarBoton);
}

function pintarLista() {
  const lista = $('lista-panel');
  lista.replaceChildren();
  const ordenados = [...eventos].sort((a, b) => (a.fecha < b.fecha ? -1 : a.fecha > b.fecha ? 1 : 0));
  const hoyIso = fechaIsoLocal(hoy());
  const pasada = (e) => (e.fecha_fin || e.fecha) < hoyIso;
  const proximas = ordenados.filter((e) => !pasada(e));
  const pasadas = ordenados.filter(pasada).reverse();
  if (!ordenados.length) {
    lista.append(el('p', { clase: 'vacio', texto: 'Todavía no hay fechas agregadas desde el panel.' }));
    return;
  }
  lista.append(proximas.length
    ? el('ul', { clase: 'panel-lista' }, ...proximas.map(itemEvento))
    : el('p', { clase: 'vacio', texto: 'No hay fechas próximas agregadas desde el panel.' }));
  if (pasadas.length) {
    lista.append(el('details', { clase: 'mas-opciones' },
      el('summary', { texto: `Ya pasaron (${pasadas.length})` }),
      el('ul', { clase: 'panel-lista mas-opciones-cuerpo' }, ...pasadas.map(itemEvento))));
  }
}

// Muestra el error de cada campo junto a él y lleva el foco al primero (como en Tutorías).
function mostrarErrores(errores) {
  let primero = null;
  for (const campo of CAMPOS) {
    const mensaje = $(`e-${campo}-error`);
    const control = $(`e-${campo}`);
    const ayuda = control.getAttribute('aria-describedby')?.split(' ').filter((id) => !id.endsWith('-error')) ?? [];
    if (errores[campo]) {
      mensaje.textContent = errores[campo];
      mensaje.hidden = false;
      control.setAttribute('aria-invalid', 'true');
      control.setAttribute('aria-describedby', [...ayuda, mensaje.id].join(' '));
      if (OPCIONALES.includes(campo)) formulario.querySelector('details').open = true;
      primero ??= control;
    } else {
      mensaje.textContent = '';
      mensaje.hidden = true;
      control.removeAttribute('aria-invalid');
      if (ayuda.length) control.setAttribute('aria-describedby', ayuda.join(' '));
      else control.removeAttribute('aria-describedby');
    }
  }
  const cantidad = Object.keys(errores).length;
  if (cantidad) {
    avisar($('estado-panel'), cantidad === 1 ? 'Revisa el campo marcado.' : `Revisa los ${cantidad} campos marcados.`, 'error');
    primero?.focus();
  }
}

// ---------- conversación con el Apps Script ----------

async function llamar(accion, datos) {
  // text/plain evita la consulta previa (CORS) que Apps Script no responde.
  const respuesta = await fetch(destino, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ token, accion, datos }),
    signal: AbortSignal.timeout(20000),
  });
  return respuesta.json();
}

/** Errores que valen para cualquier acción. Devuelve true si se encargó del error. */
function errorGeneral(r, nodo) {
  if (r.error === 'sesion') {
    salir('Tu sesión venció. Vuelve a entrar con Google.');
  } else if (r.error === 'no_autorizado') {
    const correo = r.correo || correoDelToken(token);
    salir(`El correo ${correo} no está en la lista de la directiva. Pídele a quien administra la web que lo agregue, o entra con otra cuenta.`, 'error');
  } else if (r.error === 'sin_configurar') {
    salir('Al panel le falta un paso de configuración. Avísale a quien administra la web.', 'error');
  } else if (r.error === 'ocupado') {
    avisar(nodo, 'Hiciste muchos cambios seguidos o el panel está ocupado. Espera un momento e intenta de nuevo.', 'error');
  } else {
    return false;
  }
  return true;
}

function salir(mensaje = '', tipo = 'info') {
  token = null;
  eventos = [];
  window.google?.accounts?.id?.disableAutoSelect();
  mostrar('acceso');
  avisar($('estado-acceso'), mensaje, tipo);
}

async function alEntrar(respuesta) {
  token = respuesta.credential;
  avisar($('estado-acceso'), 'Revisando tu acceso…');
  try {
    const r = await llamar('listar');
    if (r.ok) {
      $('panel-correo').textContent = r.nombre ? `${r.nombre} (${r.correo})` : r.correo;
      eventos = r.eventos || [];
      pintarLista();
      avisar($('estado-acceso'), '');
      avisar($('estado-panel'), '');
      mostrar('trabajo');
      $('e-fecha').focus();
    } else if (!errorGeneral(r, $('estado-acceso'))) {
      salir('No se pudo abrir el panel. Intenta de nuevo en unos minutos.', 'error');
    }
  } catch {
    salir('No se pudo conectar con el panel. Revisa tu conexión e intenta de nuevo.', 'error');
  }
}

async function agregar(evento) {
  evento.preventDefault();
  const entrada = Object.fromEntries(CAMPOS.map((c) => [c, $(`e-${c}`).value]));
  const revision = validarEvento(entrada, new Date());
  mostrarErrores(revision.errores);
  if (!revision.ok) return;

  botonAgregar.disabled = true;
  botonAgregar.textContent = 'Agregando…';
  avisar($('estado-panel'), 'Guardando la fecha…');
  try {
    const r = await llamar('agregar', revision.datos);
    if (r.ok) {
      eventos.push(r.evento);
      pintarLista();
      formulario.reset();
      $('e-tipo').value = TIPOS[0];
      avisar($('estado-panel'), `Listo: «${r.evento.titulo}» quedó en el calendario. Puede tardar hasta un minuto en verse en la web.`, 'listo');
    } else if (r.errores) {
      mostrarErrores(r.errores);
    } else if (!errorGeneral(r, $('estado-panel'))) {
      avisar($('estado-panel'), 'No se pudo guardar la fecha. Intenta de nuevo en unos minutos.', 'error');
    }
  } catch {
    avisar($('estado-panel'), 'No se pudo guardar: revisa tu conexión e intenta de nuevo.', 'error');
  } finally {
    botonAgregar.disabled = false;
    botonAgregar.textContent = 'Agregar al calendario';
  }
}

async function borrar(e, boton) {
  if (!window.confirm(`¿Borrar «${e.titulo}» del calendario?`)) return;
  boton.disabled = true;
  try {
    const r = await llamar('borrar', { id: e.id });
    if (r.ok || r.error === 'no_existe') {
      eventos = eventos.filter((x) => x.id !== e.id);
      pintarLista();
      avisar($('estado-panel'), `Borraste «${e.titulo}». Puede tardar hasta un minuto en desaparecer de la web.`, 'listo');
    } else if (!errorGeneral(r, $('estado-panel'))) {
      avisar($('estado-panel'), 'No se pudo borrar. Intenta de nuevo en unos minutos.', 'error');
    }
  } catch {
    avisar($('estado-panel'), 'No se pudo borrar: revisa tu conexión e intenta de nuevo.', 'error');
  } finally {
    boton.disabled = false;
  }
}

// ---------- Acceder con Google ----------

function cargarGoogle() {
  const script = el('script', { src: GSI, async: true });
  script.addEventListener('load', () => {
    window.google.accounts.id.initialize({ client_id: clientId, callback: alEntrar, auto_select: false, ux_mode: 'popup' });
    window.google.accounts.id.renderButton($('boton-google'), {
      type: 'standard', theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'es-419', width: 280,
    });
  });
  script.addEventListener('error', () => {
    avisar($('estado-acceso'), 'No se pudo cargar «Acceder con Google». Revisa tu conexión o desactiva el bloqueador de anuncios en esta página.', 'error');
  });
  document.head.append(script);
}

function iniciar() {
  const tipo = $('e-tipo');
  TIPOS.forEach((t) => tipo.append(el('option', { value: t, texto: t })));
  const ahora = hoy();
  for (const id of ['e-fecha', 'e-fecha_fin']) {
    $(id).min = fechaIsoLocal(new Date(ahora.getFullYear() - 1, ahora.getMonth(), ahora.getDate()));
    $(id).max = fechaIsoLocal(new Date(ahora.getFullYear() + 2, ahora.getMonth(), ahora.getDate() - 1));
  }
  formulario.addEventListener('submit', agregar);
  $('panel-salir').addEventListener('click', () => salir('Saliste del panel.'));
  mostrar('acceso');
  cargarGoogle();
}

iniciarPagina();
if (destino && clientId) iniciar();
else mostrar('pronto');
