// Página «Escala de notas»: lee los campos, dibuja la tabla puntaje -> nota y responde «¿qué nota es mi puntaje?».
// Los cálculos están en escala.js (probados con node --test); aquí solo se lee la pantalla y se escribe la respuesta.

import { INICIALES, filasEscala, notaDe, notaExacta, puntajeParaAprobar, validarEscala } from './escala.js';
import { leerNota, nota1, nota2 } from './formato.js';
import { truncar2 } from './notas.js';
import { el, iniciarPagina } from './comun.js';

const CLAVE = 'ceeicid-escala';
const CAMPOS = {
  maximo: 'e-maximo', exigencia: 'e-exigencia', puntaje: 'e-puntaje',
  notaMinima: 'e-nota-minima', notaAprobacion: 'e-nota-aprobacion', notaMaxima: 'e-nota-maxima',
};
const DE_LA_ESCALA = ['maximo', 'exigencia', 'notaMinima', 'notaAprobacion', 'notaMaxima']; // sin estos no hay tabla
const FILAS_POR_TABLA = 15; // la escala se corta en tablas cortas que se ponen lado a lado

const formulario = document.getElementById('formulario-escala');
const resultado = document.getElementById('resultado-escala');
const resumen = document.getElementById('resumen-escala');
const tablas = document.getElementById('escala-tablas');
const campo = (nombre) => document.getElementById(CAMPOS[nombre]);

/** 36 -> "36" y 35.5 -> "35,5". */
const numero = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
const puntos = (n) => `${numero(n)} ${n === 1 ? 'punto' : 'puntos'}`;
const frase = (texto) => el('p', { clase: 'resultado-frase', texto });

function leerGuardado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE));
    if (guardado && typeof guardado === 'object') return { ...INICIALES, ...guardado };
  } catch { /* sin almacenamiento: se usan los valores iniciales */ }
  return { ...INICIALES };
}

function guardar(valores) {
  try { localStorage.setItem(CLAVE, JSON.stringify(valores)); } catch { /* modo privado: no pasa nada */ }
}

function leerCampos() {
  const valores = {};
  for (const nombre of Object.keys(CAMPOS)) valores[nombre] = campo(nombre).value;
  valores.paso = formulario.querySelector('input[name="paso"]:checked')?.value ?? '1';
  return valores;
}

function escribirCampos(valores) {
  for (const nombre of Object.keys(CAMPOS)) campo(nombre).value = String(valores[nombre] ?? '');
  const paso = valores.paso === '0.5' ? '0.5' : '1';
  formulario.querySelector(`input[name="paso"][value="${paso}"]`).checked = true;
}

function marcarErrores(errores) {
  for (const [nombre, id] of Object.entries(CAMPOS)) {
    const input = document.getElementById(id);
    const error = document.getElementById(`${id}-error`);
    const ayuda = (input.getAttribute('aria-describedby') ?? '').split(' ').filter((x) => x && x !== error.id);
    if (errores[nombre]) {
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', [...ayuda, error.id].join(' '));
      error.textContent = errores[nombre];
      error.hidden = false;
    } else {
      input.removeAttribute('aria-invalid');
      if (ayuda.length) input.setAttribute('aria-describedby', ayuda.join(' '));
      else input.removeAttribute('aria-describedby');
      error.textContent = '';
      error.hidden = true;
    }
  }
  // Un error escondido en «Más opciones» no se vería: se abre la sección.
  if (errores.notaMinima || errores.notaAprobacion || errores.notaMaxima) formulario.querySelector('.mas-opciones').open = true;
}

function pintarResultado(o, puntaje, aprueba) {
  if (puntaje == null) {
    resultado.className = 'resultado';
    resultado.replaceChildren(frase('Escribe tu puntaje y aquí aparece tu nota.'));
    return;
  }
  const nota = notaDe(puntaje, o);
  const exacta = truncar2(notaExacta(puntaje, o)); // cortada, no redondeada: un 3,946 no se muestra como 3,95
  const apruebas = nota >= o.notaAprobacion - 1e-9;
  const porcentaje = numero(Math.round((puntaje / o.maximo) * 1000) / 10);
  resultado.className = `resultado ${apruebas ? 'resultado-aprobado' : 'resultado-reprobado'}`;
  resultado.replaceChildren(...[
    el('p', { clase: 'resultado-cifra', texto: nota1(nota) }),
    frase(`Con ${puntos(puntaje)} de ${numero(o.maximo)} (${porcentaje}\u00a0%) tu nota es ${nota1(nota)}${apruebas ? ': apruebas.' : '.'}`),
    !apruebas && aprueba != null ? frase(`El ${nota1(o.notaAprobacion)} se logra desde los ${puntos(aprueba)}.`) : null,
    Math.abs(exacta - nota) > 1e-9 ? frase(`Antes de aproximar: ${nota2(exacta)}.`) : null,
  ].filter(Boolean));
}

function pintarTablas(o, puntaje, aprueba) {
  const filas = filasEscala(o);
  const cantidad = Math.ceil(filas.length / FILAS_POR_TABLA);
  const porTabla = Math.ceil(filas.length / cantidad);
  const piezas = [];
  for (let i = 0; i < filas.length; i += porTabla) {
    const trozo = filas.slice(i, i + porTabla);
    piezas.push(el('table', { clase: 'escala-tabla' },
      el('caption', { clase: 'oculto-visual', texto: `Puntajes ${numero(trozo[0].puntaje)} a ${numero(trozo[trozo.length - 1].puntaje)}` }),
      el('thead', {}, el('tr', {}, el('th', { scope: 'col', texto: 'Puntaje' }), el('th', { scope: 'col', texto: 'Nota' }))),
      el('tbody', {}, ...trozo.map((f) => {
        const tuyo = puntaje != null && Math.abs(f.puntaje - puntaje) < 1e-9;
        const clases = [
          f.nota < o.notaAprobacion - 1e-9 ? 'reprueba' : 'aprueba',
          f.puntaje === aprueba ? 'desde-aqui' : '',
          tuyo ? 'es-tuyo' : '',
        ].filter(Boolean).join(' ');
        return el('tr', { clase: clases },
          el('td', {}, numero(f.puntaje), tuyo ? el('span', { clase: 'oculto-visual', texto: ' (tu puntaje)' }) : null),
          el('td', { texto: nota1(f.nota) }));
      }))));
  }
  tablas.replaceChildren(...piezas);
}

function recalcular() {
  const valores = leerCampos();
  guardar(valores);
  const r = validarEscala(valores);
  marcarErrores(r.errores);
  if (DE_LA_ESCALA.some((nombre) => r.errores[nombre])) {
    resultado.className = 'resultado resultado-errores';
    resultado.replaceChildren(frase('Revisa los campos marcados en rojo.'));
    resumen.textContent = '';
    tablas.replaceChildren();
    return;
  }
  const o = r.opciones;
  const aprueba = puntajeParaAprobar(o);
  resumen.textContent = `Con ${puntos(o.maximo)} y ${numero(o.exigencia)}\u00a0% de exigencia, el ${nota1(o.notaAprobacion)} se logra desde los ${puntos(aprueba)}. `
    + `Las notas bajo ${nota1(o.notaAprobacion)} van en rojo.`;
  if (r.errores.puntaje) {
    resultado.className = 'resultado resultado-errores';
    resultado.replaceChildren(frase(r.errores.puntaje));
  } else {
    pintarResultado(o, r.puntaje, aprueba);
  }
  pintarTablas(o, r.puntaje, aprueba);
}

// Al salir de un campo de nota, «40» se muestra como «4,0», igual que en la calculadora.
function normalizarNota(input) {
  const n = leerNota(input.value);
  if (n != null && !Number.isNaN(n) && n >= 1 && n <= 7 && Math.abs(n * 10 - Math.round(n * 10)) < 1e-9) input.value = nota1(n);
}

function iniciar() {
  escribirCampos(leerGuardado());
  formulario.addEventListener('input', recalcular);
  formulario.addEventListener('change', (e) => {
    if (['notaMinima', 'notaAprobacion', 'notaMaxima'].includes(e.target.name)) normalizarNota(e.target);
    recalcular();
  });
  formulario.addEventListener('submit', (e) => e.preventDefault());
  document.getElementById('reiniciar-escala').addEventListener('click', () => {
    escribirCampos(INICIALES);
    recalcular();
    campo('maximo').focus();
  });
  recalcular();
}

iniciarPagina();
iniciar();
