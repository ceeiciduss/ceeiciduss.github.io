// Página «Calculadora de notas»: dibuja las evaluaciones, guarda lo escrito en el dispositivo y explica el resultado.
// Los cálculos están en notas.js (probados con node --test); aquí solo se lee la pantalla y se escribe la respuesta.

import { leerNumero, leerNota, nota1, nota2 } from './formato.js';
import { calcular, truncar2 } from './notas.js';
import { el, iniciarPagina } from './comun.js';

const CLAVE_CALCULADORA = 'ceeicid-calculadora';
const FILAS_INICIALES = [
  { nombre: 'Solemne 1', nota: '', peso: '30' },
  { nombre: 'Solemne 2', nota: '', peso: '30' },
  { nombre: 'Examen', nota: '', peso: '40' },
];

function leerGuardado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_CALCULADORA));
    if (Array.isArray(guardado?.filas) && guardado.filas.length) return guardado;
  } catch { /* sin almacenamiento: se usa lo inicial */ }
  return null;
}

function guardar(estado) {
  try { localStorage.setItem(CLAVE_CALCULADORA, JSON.stringify(estado)); } catch { /* modo privado: no pasa nada */ }
}

// Al salir del campo, "30" se muestra como "3,0" y "39,5" como "3,95": así el estudiante ve cómo se leyó su nota.
// Solo se reescribe si es una nota válida con uno o dos decimales (no toca textos con error).
function normalizarNota(texto) {
  const n = leerNota(texto);
  if (n == null || Number.isNaN(n) || n < 1 || n > 7) return texto;
  if (Math.abs(n * 10 - Math.round(n * 10)) < 1e-9) return nota1(n);
  if (Math.abs(n * 100 - Math.round(n * 100)) < 1e-9) return nota2(n);
  return texto;
}

function iniciarCalculadora() {
  const lista = document.getElementById('evaluaciones');
  const meta = document.getElementById('meta');
  const resultado = document.getElementById('resultado');
  const casillaAproximar = document.getElementById('aproximar');
  const guardado = leerGuardado();
  let filas = guardado ? guardado.filas.map((f) => ({ nombre: String(f.nombre ?? ''), nota: String(f.nota ?? ''), peso: String(f.peso ?? '') })) : structuredClone(FILAS_INICIALES);
  if (guardado?.meta) meta.value = String(guardado.meta);
  if (typeof guardado?.aproximar === 'boolean') casillaAproximar.checked = guardado.aproximar;
  let contador = 0;

  function dibujarFilas() {
    lista.replaceChildren();
    filas.forEach((fila, i) => {
      const id = `ev-${++contador}`;
      const quitar = el('button', { type: 'button', clase: 'quitar', 'aria-label': `Quitar ${fila.nombre || `evaluación ${i + 1}`}`, texto: 'Quitar' });
      quitar.addEventListener('click', () => {
        filas.splice(i, 1);
        if (!filas.length) filas.push({ nombre: '', nota: '', peso: '' });
        dibujarFilas();
        recalcular();
        document.getElementById('agregar-evaluacion').focus();
      });
      const campo = (clave, etiqueta, extra = {}) => {
        const input = el('input', { id: `${id}-${clave}`, value: fila[clave], autocomplete: 'off', 'data-indice': i, 'data-campo': clave, ...extra });
        input.addEventListener('input', () => { fila[clave] = input.value; recalcular(); });
        if (clave === 'nota') {
          input.addEventListener('change', () => { input.value = normalizarNota(input.value); fila.nota = input.value; recalcular(); });
        }
        return el('div', { clase: `campo campo-${clave}` },
          el('label', { for: `${id}-${clave}`, texto: etiqueta }),
          input,
          el('p', { clase: 'error-campo', id: `${id}-${clave}-error`, hidden: true }));
      };
      lista.append(el('li', { clase: 'evaluacion' },
        campo('nombre', 'Evaluación', { placeholder: `Evaluación ${i + 1}` }),
        campo('nota', 'Nota', { inputmode: 'decimal', placeholder: 'Sin nota' }),
        campo('peso', 'Pondera (%)', { inputmode: 'decimal' }),
        quitar));
    });
  }

  function marcarErrores(errores) {
    lista.querySelectorAll('input').forEach((input) => {
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
      const error = document.getElementById(`${input.id}-error`);
      error.hidden = true;
      error.textContent = '';
    });
    for (const e of errores) {
      const input = lista.querySelector(`input[data-indice="${e.indice}"][data-campo="${e.campo}"]`);
      if (!input) continue;
      const error = document.getElementById(`${input.id}-error`);
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', error.id);
      error.textContent = e.mensaje;
      error.hidden = false;
    }
  }

  function recalcular() {
    // Notas: "45" o "4,5" (leerNota). Ponderaciones: "30" es 30 % (leerNumero).
    const evaluaciones = filas.map((f) => ({ nota: leerNota(f.nota), peso: leerNumero(f.peso) }));
    let valorMeta = leerNota(meta.value);
    const metaValida = valorMeta != null && !Number.isNaN(valorMeta) && valorMeta >= 1 && valorMeta <= 7;
    meta.toggleAttribute('aria-invalid', !metaValida);
    if (!metaValida) valorMeta = 4;
    const aproximar = casillaAproximar.checked;
    let r = calcular(evaluaciones, valorMeta, { aproximar });
    marcarErrores(r.errores);
    guardar({ filas, meta: meta.value, aproximar });
    // Sin ninguna nota escrita, decir «necesitas 3,95» es cierto pero no ayuda: primero se piden las notas.
    if (['posible', 'asegurado', 'imposible'].includes(r.estado) && r.promedioActual == null) r = { ...r, estado: 'sin-notas' };

    const m = nota1(valorMeta);
    // Con aproximación basta 0,05 menos que la meta: «3,95, que se aproxima a 4,0».
    const objetivo = aproximar ? `${nota2(r.umbral)}, que se aproxima a ${m}` : m;
    const pendiente = `${String(Math.round(r.pesoPendiente * 10) / 10).replace('.', ',')} % del ramo`;
    const cifra = (texto, clase = '') => el('p', { clase: `resultado-cifra ${clase}`.trim(), texto });
    const frase = (texto) => el('p', { clase: 'resultado-frase', texto });
    // Los promedios se cortan a dos decimales (un 3,946 se ve 3,94, no 3,95, que aprobaría).
    const promedio = r.promedioActual != null ? frase(`Llevas un promedio de ${nota2(truncar2(r.promedioActual))} en lo que ya tienes.`) : null;
    const unDecimal = r.necesariaUnDecimal != null && r.necesariaUnDecimal > r.necesaria + 1e-9
      ? frase(`Si la nota se pone con un decimal, necesitas un ${nota1(r.necesariaUnDecimal)}.`)
      : null;
    const final = r.notaFinal != null ? nota2(truncar2(r.notaFinal)) : '';
    const aproximada = r.notaFinalAproximada != null ? nota1(r.notaFinalAproximada) : '';
    resultado.className = `resultado resultado-${r.estado}`;
    const piezas = {
      'sin-datos': [frase('Escribe al menos una evaluación con su ponderación.')],
      'sin-notas': [frase('Escribe las notas que ya tienes. Deja en blanco las que faltan y aquí aparece cuánto necesitas en ellas.')],
      errores: [frase('Revisa los campos marcados en rojo.')],
      'pesos-invalidos': [frase(`Las ponderaciones suman ${String(Math.round(r.pesoTotal * 10) / 10).replace('.', ',')} %; tienen que sumar 100 %.`)],
      aprobado: [cifra(final), frase(aproximar
        ? `Es tu promedio final y se aproxima a ${aproximada}: llegas a la meta de ${m}.`
        : `Es tu promedio final: llegas a la meta de ${m}.`)],
      reprobado: [cifra(final), frase(aproximar
        ? `Es tu promedio final y se aproxima a ${aproximada}: no llegas a ${m}.`
        : `Es tu promedio final: no llegas a ${m}.`)],
      asegurado: [cifra('1,0'), frase(`Ya llegas a ${objetivo}: te basta cualquier nota en lo que falta.`), promedio],
      posible: [cifra(nota2(r.necesaria ?? 0)), frase(`Es lo mínimo que necesitas, en promedio, en lo que te falta (${pendiente}) para terminar con ${objetivo}.`), unDecimal, promedio],
      imposible: [cifra('Más de 7,0', 'resultado-cifra-texto'), frase(`Ni con 7,0 en lo que falta llegas a ${objetivo}: necesitarías ${nota2(r.necesaria ?? 0)}. Habla con tu profesor o con el CEE para ver tus opciones.`), promedio],
    }[r.estado];
    resultado.replaceChildren(...piezas.filter(Boolean));
  }

  document.getElementById('agregar-evaluacion').addEventListener('click', () => {
    filas.push({ nombre: '', nota: '', peso: '' });
    dibujarFilas();
    recalcular();
    lista.querySelector('li:last-child input')?.focus();
  });
  document.getElementById('reiniciar-calculadora').addEventListener('click', () => {
    filas = structuredClone(FILAS_INICIALES);
    meta.value = '4,0';
    casillaAproximar.checked = true;
    dibujarFilas();
    recalcular();
    lista.querySelector('input')?.focus();
  });
  meta.addEventListener('input', recalcular);
  meta.addEventListener('change', () => { meta.value = normalizarNota(meta.value); recalcular(); });
  casillaAproximar.addEventListener('change', recalcular);
  document.getElementById('formulario-notas').addEventListener('submit', (e) => e.preventDefault());
  dibujarFilas();
  recalcular();
}

iniciarPagina();
iniciarCalculadora();
