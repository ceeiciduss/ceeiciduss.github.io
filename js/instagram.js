// «Lo último en Instagram»: lee las publicaciones que guarda el Apps Script del CEE (apps-script/Instagram.gs).
// Si no está conectado, falla o no hay nada, la sección no aparece. Todo se inserta como texto.

import { CONFIG } from './config.js';
import { el } from './comun.js';
import { carrusel } from './carrusel.js';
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

const esFoto = (url) => deSitio(url, ['cdninstagram.com', 'fbcdn.net']);

/** Deja solo publicaciones con enlace a Instagram; una imagen que no viene de Instagram se descarta. */
export function limpiarPosts(datos) {
  if (!Array.isArray(datos?.posts)) return [];
  return datos.posts.filter((p) => deSitio(p?.enlace, ['instagram.com'])).map((p) => {
    const fecha = new Date(String(p.fecha ?? '').replace(/([+-]\d{2})(\d{2})$/, '$1:$2'));
    return {
      enlace: p.enlace,
      imagen: esFoto(p.imagen) ? p.imagen : '',
      imagenes: (Array.isArray(p.imagenes) && p.imagenes.length ? p.imagenes : [p.imagen]).filter(esFoto),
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

// ---------- página Actividades: cada publicación como una actividad, con sus fotos pasando solas ----------

const sinEmojis = (t) => t.replace(/[\p{Extended_Pictographic}\p{Emoji_Modifier}\u200d\ufe0f\u20e3]/gu, '').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').trim();
const plano = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Comunicados, llamados a inscribirse e instrucciones son avisos, no actividades hechas. También lo elegido en config.js. */
export function esActividad(p) {
  if ((CONFIG.instagramOcultar ?? []).some((codigo) => p.enlace.includes(`/${codigo}/`))) return false;
  const texto = plano(p.texto);
  return Boolean(texto) && !/^\W*(comunicado|instrucciones)/.test(texto) && !/\binscribete\b|\binscribanse\b/.test(texto);
}

/** La primera línea es el título (sin emojis); si es muy larga, se corta y el texto queda completo. */
export function separarTitulo(texto) {
  const lineas = texto.split('\n').map((l) => l.trim());
  const i = lineas.findIndex((l) => sinEmojis(l));
  if (i < 0) return { titulo: 'Actividad del CEE', cuerpo: '' };
  const primera = sinEmojis(lineas[i]);
  if (primera.length <= 90) return { titulo: primera, cuerpo: lineas.slice(i + 1).join('\n').trim() };
  return { titulo: `${primera.slice(0, 70).replace(/[\s,.;:]+\S*$/, '')}…`, cuerpo: texto };
}

function itemActividad(p) {
  const { titulo, cuerpo } = separarTitulo(p.texto);
  return el('li', { clase: 'actividad' },
    p.imagenes.length ? carrusel(p.imagenes, titulo) : el('div', { clase: 'carrusel carrusel-vacio' }),
    el('div', { clase: 'actividad-cuerpo' },
      p.fecha ? el('time', { clase: 'ig-fecha', datetime: p.fecha.toISOString(), texto: fFecha.format(p.fecha) }) : null,
      el('h3', { clase: 'actividad-titulo', texto: titulo }),
      cuerpo ? el('p', { clase: 'actividad-texto', texto: cuerpo.replace(/\n{2,}/g, '\n') }) : null,
      el('a', { clase: 'enlace-fuerte', href: p.enlace, target: '_blank', rel: 'noopener', 'aria-label': `Ver en Instagram: ${titulo}`, texto: p.tipo === 'Video' ? 'Ver el video en Instagram' : 'Ver en Instagram' })));
}

function pintarActividadesDeInstagram(contenedor, posts) {
  const actividades = posts.filter((p) => p.fecha && esActividad(p));
  if (!actividades.length) return;
  for (const anio of new Set(actividades.map((p) => p.fecha.getFullYear()))) {
    contenedor.append(el('section', { clase: 'anio' },
      el('h2', { clase: 'anio-titulo', texto: String(anio) }),
      el('ol', { clase: 'actividades', role: 'list' }, ...actividades.filter((p) => p.fecha.getFullYear() === anio).map(itemActividad))));
  }
  contenedor.hidden = false;
}

export async function pintarInstagram() {
  const enActividades = document.getElementById('actividades-instagram');
  const seccion = document.getElementById('instagram');
  const url = enlaceSeguro(CONFIG.instagramPosts);
  const destino = seccion ?? enActividades;
  if (!destino || !url) return;
  const cantidad = Number(destino.dataset.cantidad) || 6;
  try {
    const respuesta = await fetch(`${url}?n=${cantidad}`, { signal: AbortSignal.timeout(15000) });
    const posts = limpiarPosts(await respuesta.json()).slice(0, cantidad);
    if (!posts.length) return;
    if (enActividades) return pintarActividadesDeInstagram(enActividades, posts);
    document.getElementById('lista-instagram').replaceChildren(...posts.map(tarjeta));
    seccion.hidden = false;
  } catch (error) {
    console.warn('No se pudo leer Instagram:', error);
  }
}
