// Página «Pide un tutor»: revisa la solicitud en el navegador y la manda al Apps Script del CEE,
// que la guarda en una planilla privada y la reenvía al correo del CEE. Sin script configurado, no muestra el formulario: dice cómo escribirle al CEE.

import { CONFIG } from './config.js';
import { ramosParaTutorias } from './mallas.js';
import {
  validarSolicitud, formatearRut, celularEnCasilla, normalizarCorreo, OTRO_RAMO, HORAS, etiquetaHora,
} from './tutorias.js';
import { enlaceSeguro, leerFecha } from './formato.js';
import { el, iniciarPagina } from './comun.js';

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const CAMPOS = ['nombre', 'correo', 'celular', 'rut', 'ramo', 'detalle', 'fecha', 'hora', 'modalidad', 'acepta'];
const fLarga = new Intl.DateTimeFormat('es-CL', { weekday: 'long', day: 'numeric', month: 'long' });

const formulario = document.getElementById('formulario-tutoria');
const estadoEnvio = document.getElementById('estado-envio');
const botonEnviar = document.getElementById('enviar-tutoria');
const correoCee = String(CONFIG.correo || '').trim();

function llenarRamos() {
  const select = document.getElementById('t-ramo');
  // Ramos de las dos mallas (2024 y antigua), por semestre y sin repetir
  for (const { semestre, nombres } of ramosParaTutorias()) {
    const grupo = el('optgroup', { label: `Semestre ${ROMANOS[semestre - 1]}` });
    nombres.forEach((n) => grupo.append(el('option', { value: n, texto: n })));
    select.append(grupo);
  }
  select.append(el('optgroup', { label: 'Otro' }, el('option', { value: OTRO_RAMO, texto: 'Otro ramo (cuéntanos cuál abajo)' })));
}

function fechaLocalIso(fecha) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

function leerFormulario() {
  const f = new FormData(formulario);
  return {
    nombre: f.get('nombre'),
    correo: f.get('correo'),
    celular: f.get('celular'),
    rut: f.get('rut'),
    ramo: f.get('ramo'),
    detalle: f.get('detalle'),
    fecha: f.get('fecha'),
    hora: f.get('hora'),
    modalidad: f.get('modalidad'),
    acepta: document.getElementById('t-acepta').checked,
    sitio_web: f.get('sitio_web'),
  };
}

// Muestra el error de cada campo junto a él y lleva el foco al primero.
function mostrarErrores(errores) {
  let primero = null;
  for (const campo of CAMPOS) {
    const mensaje = document.getElementById(`t-${campo}-error`);
    const control = campo === 'modalidad' ? document.getElementById('t-modalidad') : document.getElementById(`t-${campo}`);
    const ayuda = control.getAttribute('aria-describedby')?.split(' ').filter((id) => !id.endsWith('-error')) ?? [];
    if (errores[campo]) {
      mensaje.textContent = errores[campo];
      mensaje.hidden = false;
      if (campo !== 'modalidad') control.setAttribute('aria-invalid', 'true'); // en un grupo de opciones basta la descripción
      control.setAttribute('aria-describedby', [...ayuda, mensaje.id].join(' '));
      primero ??= campo === 'modalidad' ? control.querySelector('input') : control;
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
    avisar(cantidad === 1 ? 'Revisa el campo marcado.' : `Revisa los ${cantidad} campos marcados.`, 'error');
    primero?.focus();
  }
}

function avisar(texto, tipo = 'info') {
  estadoEnvio.className = `estado-envio estado-${tipo}`;
  estadoEnvio.replaceChildren(texto ? el('p', { texto }) : '');
}

function contacto() {
  return correoCee ? `escríbenos a ${correoCee}` : 'escríbenos por Instagram';
}

function mostrarListo(datos, confirmacion) {
  formulario.hidden = true;
  const listo = document.getElementById('envio-listo');
  const fecha = leerFecha(datos.fecha);
  document.getElementById('envio-listo-texto').textContent =
    `Pediste tutoría para ${datos.ramo}, el ${fLarga.format(fecha)} a las ${datos.hora}. ` +
    `Cuando tengamos tutor te contactaremos a ${datos.correo} o al ${datos.celular}.` +
    (confirmacion ? ' También te enviamos un correo de confirmación.' : '');
  listo.hidden = false;
  listo.focus();
}

async function enviar(evento) {
  evento.preventDefault();
  const entrada = leerFormulario();
  const revision = validarSolicitud(entrada, new Date());
  mostrarErrores(revision.errores);
  if (!revision.ok) return;

  const destino = enlaceSeguro(CONFIG.tutorias);
  if (!destino) return; // sin script conectado el formulario ni se muestra (ver el final)

  const cuerpo = { ...revision.datos };
  if (entrada.sitio_web) cuerpo.sitio_web = entrada.sitio_web;
  botonEnviar.disabled = true;
  botonEnviar.textContent = 'Enviando…';
  avisar('Enviando tu solicitud…');
  try {
    // text/plain evita la consulta previa (CORS) que Apps Script no responde.
    const respuesta = await fetch(destino, {
      method: 'POST',
      headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(cuerpo),
      signal: AbortSignal.timeout(20000),
    });
    const resultado = await respuesta.json();
    if (resultado.ok) {
      avisar('');
      mostrarListo(revision.datos, resultado.confirmacion);
    } else if (resultado.errores) {
      mostrarErrores(resultado.errores);
    } else if (resultado.error === 'demasiadas') {
      avisar(`Ya recibimos varias solicitudes desde este correo. Si necesitas algo más, ${contacto()}.`, 'error');
    } else {
      avisar(`No se pudo enviar la solicitud. Intenta de nuevo en unos minutos o ${contacto()}.`, 'error');
    }
  } catch {
    avisar(`No se pudo enviar: revisa tu conexión e intenta de nuevo. Si sigue fallando, ${contacto()}.`, 'error');
  } finally {
    botonEnviar.disabled = false;
    botonEnviar.textContent = 'Enviar solicitud';
  }
}

// Solo horas en punto (HORAS en tutorias.js): «16:00 (4 pm)».
function llenarHoras() {
  const select = document.getElementById('t-hora');
  for (const hora of HORAS) select.append(el('option', { value: hora, texto: etiquetaHora(hora) }));
  document.getElementById('t-hora-ayuda').textContent = `Tutorías entre las ${HORAS[0]} y las ${HORAS[HORAS.length - 1]}.`;
}

function iniciar() {
  llenarRamos();
  llenarHoras();
  const fecha = document.getElementById('t-fecha');
  const hoy = new Date();
  fecha.min = fechaLocalIso(hoy);
  fecha.max = fechaLocalIso(new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 120));
  // Muestra el día de la semana: «jueves 20 de noviembre».
  fecha.addEventListener('change', () => {
    const f = leerFecha(fecha.value);
    document.getElementById('t-fecha-dia').textContent = f ? `Es ${fLarga.format(f)}.` : '';
  });
  const rut = document.getElementById('t-rut');
  rut.addEventListener('change', () => { rut.value = formatearRut(rut.value); });
  const correo = document.getElementById('t-correo');
  correo.addEventListener('change', () => { correo.value = normalizarCorreo(correo.value); });
  // El «+569» está fijo al lado: en la casilla quedan los 8 números, ordenados como «1234 5678» (aunque peguen el número completo).
  const celular = document.getElementById('t-celular');
  celular.addEventListener('change', () => { celular.value = celularEnCasilla(celular.value); });
  formulario.addEventListener('submit', enviar);
  document.getElementById('otra-solicitud').addEventListener('click', () => {
    formulario.reset();
    document.getElementById('t-fecha-dia').textContent = '';
    document.getElementById('envio-listo').hidden = true;
    formulario.hidden = false;
    document.getElementById('t-nombre').focus();
  });
  document.querySelectorAll('[data-correo-cee]').forEach((span) => {
    if (correoCee) span.replaceChildren(' (', el('a', { href: `mailto:${correoCee}`, texto: correoCee }), ')');
  });
}

iniciarPagina();
const postulacion = document.getElementById('postulacion');
document.getElementById('postulacion-alternativa').hidden = !postulacion.hidden;
postulacion.addEventListener('submit', (evento) => {
  evento.preventDefault();
  const campos = new FormData(postulacion);
  const mensaje = [
    'Hola, soy ' + campos.get('nombre').trim() + ' y quiero postular a tutor.',
    'Ramos que puedo enseñar: ' + campos.get('ramos').trim(),
    'Disponibilidad: ' + campos.get('horarios').trim(),
  ].join('\r\n\r\n');
  location.href = 'mailto:' + correoCee + '?subject=' + encodeURIComponent('Postulación a tutor') + '&body=' + encodeURIComponent(mensaje);
});
if (enlaceSeguro(CONFIG.tutorias)) {
  iniciar();
} else {
  formulario.hidden = true;
  document.getElementById('privacidad-tutorias').hidden = true;
  document.getElementById('tutorias-pronto').hidden = false;
}
