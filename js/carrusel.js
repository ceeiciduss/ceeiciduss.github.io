// Carrusel de fotos que avanza solo. Reglas (nota «Movimiento accesible»): se puede pausar, no avanza si el equipo pide reducir
// el movimiento, solo se mueve cuando está a la vista y se detiene al tocarlo o al enfocar las flechas.

import { el } from './comun.js';

const CADA = 1000;
const reducido = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)'); // en las pruebas de Node no existe
let pausado = false; // el botón de pausa de cualquiera detiene todos
const avisar = new EventTarget();

export function carrusel(fotos, titulo, videos = []) {
  const pista = el('ul', { clase: 'carrusel-pista', role: 'list' });
  const contador = el('span', { clase: 'carrusel-contador', 'aria-hidden': 'true' });
  const anterior = el('button', { type: 'button', clase: 'carrusel-flecha carrusel-anterior', 'aria-label': 'Foto anterior', texto: '‹' });
  const siguiente = el('button', { type: 'button', clase: 'carrusel-flecha carrusel-siguiente', 'aria-label': 'Foto siguiente', texto: '›' });
  const pausa = el('button', { type: 'button', clase: 'carrusel-pausa' });
  const caja = el('div', { clase: 'carrusel', role: 'group', 'aria-label': `Fotos: ${titulo}` }, pista, contador, anterior, siguiente, pausa);

  const total = () => pista.children.length;
  const actual = () => Math.min(total() - 1, Math.max(0, Math.round(pista.scrollLeft / (pista.clientWidth || 1))));
  const contar = () => {
    const varias = total() > 1;
    contador.textContent = `${actual() + 1} / ${total()}`;
    for (const n of [contador, anterior, siguiente]) n.hidden = !varias;
    pausa.hidden = !varias || reducido.matches;
  };
  const ir = (i, automatico = false) => pista.scrollTo({ left: ((i + total()) % total()) * pista.clientWidth, behavior: automatico || reducido.matches ? 'instant' : 'smooth' });

  fotos.forEach((src, i) => {
    if (videos[i]) {
      const video = el('video', { src: videos[i], poster: src, controls: true, playsinline: true, preload: 'none', 'aria-label': `Video de ${titulo}` });
      video.addEventListener('play', () => manual(0));
      pista.append(el('li', {}, video));
      return;
    }
    const img = el('img', { src, alt: fotos.length > 1 ? `Foto ${i + 1} de ${fotos.length}: ${titulo}` : titulo, loading: 'lazy', referrerpolicy: 'no-referrer', width: '640', height: '800' });
    const item = el('li', {}, img);
    // Una foto horizontal se muestra completa sobre el fondo azul, en vez de recortada
    img.addEventListener('load', () => { if (img.naturalWidth > img.naturalHeight * 1.05) img.classList.add('foto-entera'); });
    img.addEventListener('error', () => { item.remove(); if (total()) contar(); else caja.classList.add('carrusel-vacio'); });
    pista.append(item);
  });

  // ---- avance automático ----
  let aLaVista = false;
  let conFoco = false;
  let enManual = false; // si la persona elige una foto, este carrusel ya no avanza solo
  let reloj = 0;
  const programar = () => {
    clearInterval(reloj);
    if (aLaVista && !conFoco && !enManual && !pausado && !reducido.matches) reloj = setInterval(() => { if (!document.hidden && total() > 1) ir(actual() + 1, true); }, CADA);
  };
  const pintarPausa = () => {
    pausa.textContent = pausado ? '▶' : '❚❚';
    pausa.setAttribute('aria-label', pausado ? 'Reanudar el paso automático de fotos' : 'Pausar el paso automático de fotos');
  };
  const manual = (salto) => { enManual = true; programar(); if (salto) ir(actual() + salto); };
  anterior.addEventListener('click', () => manual(-1));
  siguiente.addEventListener('click', () => manual(1));
  pista.addEventListener('pointerdown', () => manual(0));
  pista.addEventListener('scroll', () => {
    contar();
    for (const video of pista.querySelectorAll('video')) {
      if (!video.paused && video.parentElement !== pista.children[actual()]) video.pause();
    }
  }, { passive: true });
  pausa.addEventListener('click', () => { pausado = !pausado; if (!pausado) enManual = false; avisar.dispatchEvent(new Event('pausa')); });
  avisar.addEventListener('pausa', () => { pintarPausa(); programar(); });
  reducido.addEventListener('change', () => { contar(); programar(); });
  caja.addEventListener('focusin', (e) => { if (e.target !== pausa) { conFoco = true; programar(); } });
  caja.addEventListener('focusout', () => { conFoco = false; programar(); });
  new IntersectionObserver(([v]) => { aLaVista = v.isIntersecting; programar(); }, { threshold: 0.5 }).observe(caja);
  pintarPausa();
  contar();
  return caja;
}
