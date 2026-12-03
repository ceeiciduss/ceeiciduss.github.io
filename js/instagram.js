// «Lo último en Instagram»: lee las publicaciones que guarda el Apps Script del CEE (apps-script/Instagram.gs).
// Si no está conectado, falla o no hay nada, la sección no aparece. Todo se inserta como texto.

import { CONFIG } from './config.js';
import { el } from './comun.js';
import { enlaceSeguro } from './formato.js';

const fFecha = new Intl.DateTimeFormat('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });

/** true si es https y el sitio es uno de los dados (o un subdominio suyo). */
function deSitio(url, sitios) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && sitios.some((s) => u.hostname === s || u.hostname.endsWith(`.${s}`));
  } catch {
    return false;
  }
}

/** Deja solo publicaciones con enlace a Instagram; una imagen que no viene de Instagram se descarta. */
export function limpiarPosts(datos) {
  if (!Array.isArray(datos?.posts)) return [];
  return datos.posts.filter((p) => deSitio(p?.enlace, ['instagram.com'])).map((p) => {
    const fecha = new Date(String(p.fecha ?? '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    return {
      enlace: p.enlace,
      imagen: deSitio(p.imagen, ['cdninstagram.com', 'fbcdn.net']) ? p.imagen : '',
      texto: String(p.texto ?? '').trim(),
      fecha: Number.isNaN(fecha.getTime()) ? null : fecha,
      tipo: String(p.tipo ?? ''),
    };
  });
}

function tarjeta(p) {
  const foto = el('span', { clase: 'ig-foto' });
  if (p.imagen) {
    const img = el('img', { src: p.imagen, alt: '', loading: 'lazy', referrerpolicy: 'no-referrer', width: '320', height: '400' });
    img.addEventListener('error', () => img.remove()); // sin foto, queda el fondo azul con el tipo
    foto.append(img);
  }
  if (p.tipo && p.tipo !== 'Foto') foto.append(el('span', { clase: 'ig-tipo', texto: p.tipo }));
  return el('li', {}, el('a', { clase: 'ig-post', href: p.enlace, target: '_blank', rel: 'noopener' },
    foto,
    el('span', { clase: 'ig-texto', texto: p.texto || 'Ver la publicación en Instagram' }),
    p.fecha ? el('time', { clase: 'ig-fecha', datetime: p.fecha.toISOString(), texto: fFecha.format(p.fecha) }) : null));
}

export async function pintarInstagram() {
  const seccion = document.getElementById('instagram');
  const url = enlaceSeguro(CONFIG.instagramPosts);
  if (!seccion || !url) return;
  try {
    const respuesta = await fetch(url, { signal: AbortSignal.timeout(15000) });
    const posts = limpiarPosts(await respuesta.json()).slice(0, Number(seccion.dataset.cantidad) || 6);
    if (!posts.length) return;
    document.getElementById('lista-instagram').replaceChildren(...posts.map(tarjeta));
    seccion.hidden = false;
  } catch (error) {
    console.warn('No se pudo leer Instagram:', error);
  }
}
