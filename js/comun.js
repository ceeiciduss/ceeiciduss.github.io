// Piezas compartidas por todas las páginas: crear elementos, menú del celular, y contacto del CEE.

import { CONFIG } from './config.js';
import { enlaceSeguro } from './formato.js';

/** Crea un elemento: el('a', { clase: 'boton', texto: 'Ir', href: '#x' }, hijo1, hijo2). El texto siempre va como texto, nunca como HTML. */
export function el(etiqueta, opciones = {}, ...hijos) {
  const nodo = document.createElement(etiqueta);
  const { clase, texto, ...atributos } = opciones;
  if (clase) nodo.className = clase;
  if (texto != null) nodo.textContent = texto;
  for (const [nombre, valor] of Object.entries(atributos)) {
    if (valor == null || valor === false) continue;
    nodo.setAttribute(nombre, valor === true ? '' : String(valor));
  }
  for (const hijo of hijos) if (hijo != null && hijo !== false) nodo.append(hijo);
  return nodo;
}

/**
 * Menú de la cabecera.
 * - Celular: el botón «Menú» abre y cierra el panel; se cierra al elegir una página o con Escape.
 * - Escritorio: cada grupo (Tus ramos, Vida universitaria, El CEE) es un botón que despliega sus páginas. Se abre uno
 *   a la vez y se cierra con Escape (el foco vuelve al botón), al tocar fuera o al salir del grupo con el tabulador.
 */
export function iniciarMenu() {
  const cabecera = document.getElementById('cabecera');
  if (!cabecera) return;
  const boton = cabecera.querySelector('.menu-boton');
  const grupos = [...cabecera.querySelectorAll('.menu-grupo-boton')];
  const abierto = (b) => b.getAttribute('aria-expanded') === 'true';
  const cerrar = () => { cabecera.removeAttribute('data-abierto'); boton.setAttribute('aria-expanded', 'false'); };
  const cerrarGrupos = (salvo = null) => grupos.forEach((g) => { if (g !== salvo) g.setAttribute('aria-expanded', 'false'); });

  boton.addEventListener('click', () => {
    if (abierto(boton)) cerrar();
    else { cabecera.setAttribute('data-abierto', ''); boton.setAttribute('aria-expanded', 'true'); }
  });
  for (const g of grupos) {
    g.addEventListener('click', () => {
      const abrir = !abierto(g);
      cerrarGrupos(g);
      g.setAttribute('aria-expanded', String(abrir));
    });
    // Al salir del grupo con el tabulador, se cierra (relatedTarget es adonde va el foco).
    g.parentElement.addEventListener('focusout', (e) => {
      if (!g.parentElement.contains(e.relatedTarget)) g.setAttribute('aria-expanded', 'false');
    });
  }
  cabecera.querySelectorAll('nav a').forEach((a) => a.addEventListener('click', () => { cerrar(); cerrarGrupos(); }));
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.menu-grupo')) cerrarGrupos();
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    const desplegado = grupos.find(abierto);
    if (desplegado) { cerrarGrupos(); desplegado.focus(); return; }
    if (abierto(boton)) { cerrar(); boton.focus(); }
  });
}

/** Instagram y correo del CEE salen de config.js: los enlaces con data-enlace="instagram" o "correo" se completan aquí. */
export function pintarContacto() {
  const instagram = enlaceSeguro(CONFIG.instagram);
  document.querySelectorAll('a[data-enlace="instagram"]').forEach((a) => {
    if (instagram) a.href = instagram;
    a.target = '_blank';
    a.rel = 'noopener';
  });
  const correo = String(CONFIG.correo || '').trim();
  const valido = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
  if (valido) {
    document.querySelectorAll('a[data-enlace="correo"]').forEach((a) => {
      a.href = `mailto:${correo}`;
      a.textContent = correo;
    });
  }
  // Lo que solo tiene sentido con correo (en el pie y en el buzón) aparece si config.js lo trae.
  document.querySelectorAll('[data-si-correo]').forEach((n) => { n.hidden = !valido; });
}

/**
 * Contador de visitas de GoatCounter (sin cookies y sin guardar datos que identifiquen a nadie). Solo se activa si
 * config.js trae el código de la cuenta del CEE (lo que va antes de «.goatcounter.com»). El panel de la directiva no se cuenta.
 */
export function iniciarEstadisticas(codigo = CONFIG.estadisticas, pagina = location.pathname) {
  const c = String(codigo ?? '').trim().toLowerCase();
  if (!/^[a-z0-9][a-z0-9-]{1,48}$/.test(c) || /panel\.html$/.test(pagina)) return null;
  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://gc.zgo.at/count.js';
  script.dataset.goatcounter = `https://${c}.goatcounter.com/count`;
  document.head.append(script);
  return script;
}

/** Lo que toda página hace al abrirse. */
export function iniciarPagina() {
  iniciarMenu();
  pintarContacto();
  iniciarEstadisticas();
}
