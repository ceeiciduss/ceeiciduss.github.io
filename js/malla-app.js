// Malla interactiva: paso 1, marcar lo aprobado; paso 2, armar el próximo semestre (máximo 35 SCT).
// Dos mallas: la 2024 y la antigua. Las reglas están en malla.js (probadas con node --test); aquí solo se dibuja y se responde a los toques.

import { MALLAS, mallaPorId } from './mallas.js';
import {
  MAX_SCT, crearIndice, estado, dependientes, creditos, evaluarAgregar, depurarPlan, marcarHasta, sugerirPlan, columnas,
} from './malla.js';
import { el, iniciarPagina } from './comun.js';
import { descargarMalla } from './malla-descarga.js';

const ROMANOS = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
const PREFERENCIAS = 'ceeicid-malla-preferencias';
const TEXTO_ESTADO = {
  aprobado: 'Aprobado',
  disponible: 'Puedes tomarlo',
  tav: 'Disponible en TAV',
  bloqueado: 'Bloqueado',
  plan: 'En tu semestre',
};

let actual = MALLAS[0]; // malla elegida
let indice = crearIndice(actual.ramos);
let deps = dependientes(actual.ramos);
let aprobados = new Set();
let plan = [];
let paso = 1;
let soloDisponibles = false;
let seleccionado = null;
let respaldo = null; // estado anterior, para «Deshacer»

const malla = document.getElementById('malla');
const mensaje = document.getElementById('mensaje');
const resumen = document.getElementById('resumen');
// Cada ramo tiene una o más tarjetas: los ramos comunes del X salen en todas sus alternativas.
const tarjetas = new Map(); // id -> [{ boton, celda, detalle }]
const secciones = []; // [{ seccion, ramos }], una por columna

// ---------- textos ----------

const nombre = (id) => indice.get(id)?.nombre ?? id;

/** «A», «A y B», «A, B y C» (con «e» antes de i-: «Mecánica e Inglés I»). */
function enumerar(ids) {
  const n = ids.map(nombre);
  if (n.length <= 1) return n[0] ?? '';
  const ultimo = n.at(-1);
  const conjuncion = /^h?i(?![aeouáéóú])/i.test(ultimo) ? 'e' : 'y';
  return `${n.slice(0, -1).join(', ')} ${conjuncion} ${ultimo}`;
}

const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;

/** [1..9] → «todo hasta el semestre IX»; [2, 3] → «los semestres II y III completos». */
function textoNiveles(niveles) {
  const seguidos = niveles.every((v, i) => i === 0 || v === niveles[i - 1] + 1);
  if (seguidos && niveles[0] === 1) return `todo aprobado hasta el semestre ${ROMANOS[niveles.at(-1) - 1]}`;
  const nombres = niveles.map((v) => ROMANOS[v - 1]);
  return `los semestres ${nombres.slice(0, -1).join(', ')} y ${nombres.at(-1)} completos`;
}

function textoRequisitos(r) {
  const directos = r.requisitosDirectos ?? r.requisitos;
  const partes = [];
  if (directos.length) {
    partes.push(`Requisitos: ${directos.map((q) => `${nombre(q)}, ${aprobados.has(q) ? 'aprobado' : 'falta'}`).join('; ')}.`);
  }
  if (r.niveles?.length) {
    const faltan = r.requisitos.filter((q) => !directos.includes(q) && !aprobados.has(q)).length;
    partes.push(`Pide ${textoNiveles(r.niveles)}${faltan ? `: faltan ${plural(faltan, 'ramo', 'ramos')}` : ''}.`);
  }
  if (!partes.length) partes.push('Sin requisitos.');
  return partes.join(' ');
}

// ---------- guardar en este dispositivo ----------

function leer(clave) {
  try { return JSON.parse(localStorage.getItem(clave)); } catch { return null; }
}

function escribir(clave, valor) {
  try { localStorage.setItem(clave, JSON.stringify(valor)); } catch { /* modo privado: no pasa nada */ }
}

function cargarPreferencias() {
  const p = leer(PREFERENCIAS);
  // Sin preferencias guardadas: si ya había marcas en la malla antigua (antes había una sola), se abre esa; si no, la 2024.
  const antigua = MALLAS.find((m) => m.id === 'antigua');
  actual = mallaPorId(p?.malla ?? (leer(antigua.clave)?.aprobados?.length ? 'antigua' : MALLAS[0].id));
  paso = p?.paso === 2 ? 2 : 1;
  soloDisponibles = Boolean(p?.soloDisponibles);
}

function cargarMalla() {
  indice = crearIndice(actual.ramos);
  deps = dependientes(actual.ramos);
  const g = leer(actual.clave);
  aprobados = new Set((g?.aprobados ?? []).filter((id) => indice.has(id)));
  plan = (g?.plan ?? []).filter((id) => indice.has(id));
  respaldo = null;
  seleccionado = null;
}

function guardar() {
  escribir(actual.clave, { aprobados: [...aprobados], plan });
  escribir(PREFERENCIAS, { malla: actual.id, paso, soloDisponibles });
  // Mi horario lee este resumen (mismo sitio) para mostrar las secciones de los ramos elegidos aquí.
  escribir('ceeicid-semestre-malla', { malla: actual.nombre, ramos: plan.map((id) => indice.get(id)?.nombre ?? id) });
}

// ---------- mensajes y deshacer ----------

function avisar(texto, conDeshacer = false) {
  mensaje.replaceChildren(el('span', { texto }));
  if (conDeshacer && respaldo) {
    const boton = el('button', { type: 'button', clase: 'boton-texto', texto: 'Deshacer' });
    boton.addEventListener('click', () => {
      if (!respaldo) return;
      ({ aprobados, plan } = respaldo);
      respaldo = null;
      avisar('Listo, volvimos a como estaba.');
      actualizar();
    });
    mensaje.append(' ', boton);
  }
}

function guardarRespaldo() {
  respaldo = { aprobados: new Set(aprobados), plan: [...plan] };
}

// ---------- dibujar la malla ----------

// Una columna por semestre y el X una vez por alternativa, como en la malla oficial. columnas() está en malla.js.
function construir() {
  malla.replaceChildren();
  tarjetas.clear();
  secciones.length = 0;
  const cols = columnas(actual.ramos);
  malla.dataset.columnas = String(cols.length); // 11 en la antigua, 13 en la 2024 (el CSS elige desde qué ancho van en columnas)
  cols.forEach((col, i) => {
    const conCreditos = col.ramos.filter((r) => !r.tav);
    const total = conCreditos.reduce((t, r) => t + (r.sct ?? 0), 0);
    const sinDato = conCreditos.some((r) => r.sct == null); // el Proyecto de Título de la malla antigua no trae créditos
    const sufijo = col.alternativa ? `-${col.alternativa.toLowerCase()}` : '';
    const lista = el('ul', { clase: 'semestre-ramos', role: 'list' });
    for (const r of col.ramos) {
      const idDetalle = `detalle-${r.id}${sufijo}`;
      const boton = el('button', { type: 'button', clase: 'ramo', 'data-id': r.id, 'aria-describedby': idDetalle },
        el('span', { clase: 'ramo-nombre', texto: r.nombre }),
        r.tav ? el('span', { clase: 'ramo-nota', texto: `En TAV, después del semestre ${ROMANOS[r.semestre - 1]}` }) : null,
        el('span', { clase: 'ramo-sct', texto: r.sct == null ? 'SCT sin dato' : `${r.sct} SCT` }),
        el('span', { clase: 'ramo-estado' }));
      boton.addEventListener('click', () => tocar(r.id));
      boton.addEventListener('mouseenter', () => resaltar(r.id));
      boton.addEventListener('focus', () => resaltar(r.id));
      const detalle = el('span', { clase: 'oculto-visual', id: idDetalle });
      const celda = el('li', { clase: `celda${r.tav ? ' celda-tav' : ''}`, style: `--fila: ${r.fila + 1}` }, boton, detalle);
      if (!tarjetas.has(r.id)) tarjetas.set(r.id, []);
      tarjetas.get(r.id).push({ boton, celda, detalle });
      lista.append(celda);
    }
    const idTitulo = `semestre-${col.semestre}${sufijo}`;
    const seccion = el('section', { clase: 'semestre', style: `--columna: ${i + 1}`, 'aria-labelledby': idTitulo },
      el('h2', { clase: 'semestre-titulo', id: idTitulo },
        el('span', { texto: `Semestre ${ROMANOS[col.semestre - 1]}${col.alternativa ? ` (alt. ${col.alternativa})` : ''}` }),
        el('span', { clase: 'semestre-sct', texto: sinDato ? 'SCT sin dato' : `${total} SCT` })),
      lista);
    secciones.push({ seccion, ramos: col.ramos });
    malla.append(seccion);
  });
  llenarHasta(cols);
}

// El atajo «Aprobé todo hasta el…»: semestres I a IX y el X por cada alternativa de esta malla.
function llenarHasta(cols) {
  const select = document.getElementById('hasta');
  const elegido = select.value || '4';
  select.replaceChildren();
  for (let s = 1; s <= 9; s++) select.append(el('option', { value: String(s), texto: `Semestre ${ROMANOS[s - 1]}` }));
  for (const c of cols.filter((x) => x.semestre === 10 && x.alternativa)) {
    select.append(el('option', { value: `10-${c.alternativa}`, texto: `Semestre X (alternativa ${c.alternativa})` }));
  }
  select.value = [...select.options].some((o) => o.value === elegido) ? elegido : '4';
}

// Ilumina los requisitos directos del ramo (aprobados o que faltan) y los ramos que lo piden.
function resaltar(id) {
  for (const lista of tarjetas.values()) for (const { boton } of lista) boton.classList.remove('es-activo', 'es-requisito', 'es-falta', 'lo-pide');
  const r = id && indice.get(id);
  if (!r) return;
  const marcar = (otro, clase) => tarjetas.get(otro)?.forEach(({ boton }) => boton.classList.add(clase));
  marcar(id, 'es-activo');
  for (const q of r.requisitosDirectos ?? r.requisitos) marcar(q, aprobados.has(q) ? 'es-requisito' : 'es-falta');
  for (const d of deps.get(id)) if ((indice.get(d).requisitosDirectos ?? indice.get(d).requisitos).includes(id)) marcar(d, 'lo-pide');
}

// ---------- actualizar estados y paneles ----------

function estadoVisible(r) {
  if (plan.includes(r.id)) return 'plan';
  const e = estado(r, aprobados);
  return e === 'disponible' && r.tav ? 'tav' : e;
}

function actualizar() {
  const { total, sinDato } = creditos(plan, indice);
  let disponibles = 0;
  for (const r of actual.ramos) {
    const visible = estadoVisible(r);
    if (visible === 'disponible') disponibles++;
    const etiqueta = TEXTO_ESTADO[visible];
    const textoDetalle = textoRequisitos(r);
    for (const { boton, celda, detalle } of tarjetas.get(r.id)) {
      boton.dataset.estado = visible;
      celda.dataset.estado = visible;
      boton.querySelector('.ramo-estado').textContent = etiqueta;
      boton.setAttribute('aria-pressed', String(paso === 1 ? aprobados.has(r.id) : plan.includes(r.id)));
      detalle.textContent = textoDetalle;
    }
  }

  malla.dataset.paso = String(paso);
  const filtrar = soloDisponibles && paso === 2;
  malla.classList.toggle('solo-disponibles', filtrar);
  for (const { seccion, ramos } of secciones) {
    seccion.hidden = filtrar && !ramos.some((r) => ['disponible', 'tav', 'plan'].includes(tarjetas.get(r.id)[0].celda.dataset.estado));
  }

  document.querySelectorAll('[data-ir-paso]').forEach((b) => b.setAttribute('aria-pressed', String(Number(b.dataset.irPaso) === paso)));
  document.getElementById('panel-1').hidden = paso !== 1;
  document.getElementById('panel-2').hidden = paso !== 2;
  document.getElementById('solo-disponibles').checked = soloDisponibles;
  document.querySelectorAll('input[name="malla"]').forEach((i) => { i.checked = i.value === actual.id; });
  pintarPlan(total, sinDato);
  pintarResumen(total, disponibles);
  resaltar(seleccionado);
  guardar();
}

function pintarPlan(total, sinDato) {
  const lista = document.getElementById('lista-plan');
  lista.replaceChildren();
  if (!plan.length) {
    lista.append(el('li', { clase: 'vacio', texto: 'Todavía no agregas ramos. Toca los que dicen «Puedes tomarlo» o usa «Sugerir un semestre».' }));
  }
  for (const id of plan) {
    const r = indice.get(id);
    const quitar = el('button', { type: 'button', clase: 'quitar', texto: 'Quitar', 'aria-label': `Quitar ${r.nombre}` });
    quitar.addEventListener('click', () => {
      plan = plan.filter((p) => p !== id);
      avisar(`Sacaste ${r.nombre} de tu semestre.`);
      actualizar();
      document.getElementById('plan-titulo').focus();
    });
    lista.append(el('li', { clase: 'plan-item' },
      el('span', { clase: 'plan-nombre', texto: r.nombre }),
      el('span', { clase: 'plan-sct', texto: r.sct == null ? 'SCT sin dato' : `${r.sct} SCT` }),
      quitar));
  }
  const extra = sinDato.length ? `, más ${enumerar(sinDato)} (sin dato de créditos)` : '';
  document.getElementById('plan-total').textContent = `${total} de ${MAX_SCT} SCT${extra}`;
  document.getElementById('copiar-plan').hidden = !plan.length;
  document.getElementById('vaciar-plan').hidden = !plan.length;
}

function pintarResumen(total, disponibles) {
  resumen.replaceChildren();
  if (paso === 1) {
    const sct = [...aprobados].reduce((t, id) => t + (indice.get(id)?.sct ?? 0), 0);
    resumen.append(el('p', { clase: 'barra-cifra' },
      el('strong', { texto: plural(aprobados.size, 'ramo aprobado', 'ramos aprobados') }),
      ` (${sct} SCT). Puedes tomar ${plural(disponibles, 'ramo', 'ramos')}.`));
    const siguiente = el('button', { type: 'button', clase: 'boton boton-principal', texto: 'Arma tu semestre' });
    siguiente.addEventListener('click', () => irAPaso(2));
    resumen.append(siguiente);
  } else {
    resumen.append(
      el('p', { clase: 'barra-cifra' },
        el('strong', { texto: `${total} de ${MAX_SCT} SCT` }),
        total < MAX_SCT ? ` Te quedan ${MAX_SCT - total}.` : ' Llegaste al máximo.'),
      el('progress', { max: String(MAX_SCT), value: String(Math.min(total, MAX_SCT)), 'aria-label': 'Créditos de tu semestre' }));
  }
}

// ---------- acciones ----------

/** La alternativa del X que ya eligió el estudiante (por lo aprobado o lo que tiene en el semestre); la B si ninguna. */
function alternativaElegida() {
  for (const id of [...aprobados, ...plan]) {
    const a = indice.get(id)?.alternativa;
    if (a) return a;
  }
  return 'B';
}

function motivoBloqueo(r, faltan) {
  if (faltan.length > 4) {
    const pide = r.niveles?.length ? ` (pide ${textoNiveles(r.niveles)})` : '';
    return `Para tomar ${r.nombre}${pide} te faltan ${faltan.length} ramos, entre ellos ${enumerar(faltan.slice(0, 3))}.`;
  }
  return `Para tomar ${r.nombre} te falta aprobar ${enumerar(faltan)}.`;
}

function tocar(id) {
  seleccionado = id;
  const r = indice.get(id);
  if (paso === 1) {
    if (aprobados.has(id)) {
      aprobados.delete(id);
      avisar(`Quitaste ${r.nombre} de tus aprobados.`);
    } else {
      aprobados.add(id);
      avisar(`Marcaste ${r.nombre} como aprobado.`);
    }
    limpiarPlan();
  } else if (plan.includes(id)) {
    plan = plan.filter((p) => p !== id);
    avisar(`Sacaste ${r.nombre} de tu semestre.`);
  } else {
    const ev = evaluarAgregar(id, { indice, aprobados, plan });
    if (ev.ok) {
      plan.push(id);
      avisar(r.sct == null
        ? `Agregaste ${r.nombre}. Sus créditos no están en la malla, así que no se sumaron. Llevas ${ev.total} de ${MAX_SCT} SCT.`
        : `Agregaste ${r.nombre} (${r.sct} SCT). Llevas ${ev.total} de ${MAX_SCT} SCT.`);
    } else {
      avisar({
        aprobado: `Ya aprobaste ${r.nombre}.`,
        bloqueado: motivoBloqueo(r, ev.faltan ?? []),
        tav: `${r.nombre} se hace en TAV (verano); no se inscribe con los ramos del semestre.`,
        'otra-alternativa': `${r.nombre} es de la alternativa ${r.alternativa} del semestre X, y en tu semestre ya está ${nombre(ev.otra)}, `
          + `de la alternativa ${indice.get(ev.otra)?.alternativa}. Se sigue una sola: saca ese ramo primero.`,
        excede: `Con ${r.nombre} llegarías a ${ev.nuevo} SCT y el máximo es ${MAX_SCT}. Saca otro ramo primero.`,
      }[ev.motivo] ?? 'No se pudo agregar ese ramo.');
    }
  }
  actualizar();
}

// Si cambian los aprobados, se saca del semestre lo que ya no corresponde.
function limpiarPlan() {
  const { plan: nuevo, quitados } = depurarPlan(plan, { indice, aprobados });
  plan = nuevo;
  if (quitados.length) {
    mensaje.append(el('span', { texto: ` Sacamos ${enumerar(quitados)} de tu semestre porque ya no se puede tomar.` }));
  }
}

function irAPaso(n) {
  paso = n;
  avisar(n === 1
    ? 'Toca los ramos que ya aprobaste.'
    : 'Toca los ramos que dicen «Puedes tomarlo» para armar tu semestre.');
  actualizar();
  document.querySelector(`[data-ir-paso="${n}"]`).focus();
}

function iniciarControles() {
  document.getElementById('descargar-malla').addEventListener('click', async () => {
    try {
      await descargarMalla(actual, columnas(actual.ramos), (ramo) => {
        const clave = estadoVisible(ramo);
        return { clave, etiqueta: TEXTO_ESTADO[clave] };
      });
    } catch {
      avisar('No se pudo crear la imagen de tu malla. Intenta la descarga de nuevo.');
    }
  });
  document.querySelectorAll('[data-ir-paso]').forEach((b) => b.addEventListener('click', () => irAPaso(Number(b.dataset.irPaso))));

  document.querySelectorAll('input[name="malla"]').forEach((i) => i.addEventListener('change', () => {
    if (!i.checked || i.value === actual.id) return;
    guardar();
    actual = mallaPorId(i.value);
    cargarMalla();
    construir();
    avisar(aprobados.size
      ? `Cambiaste a la ${actual.nombre.toLowerCase()}: retomamos lo que habías marcado en ella.`
      : `Cambiaste a la ${actual.nombre.toLowerCase()}. Marca los ramos que ya aprobaste.`);
    actualizar();
  }));

  document.getElementById('marcar-hasta').addEventListener('click', () => {
    // «4» = hasta el semestre IV; «10-A»… = hasta el X por esa alternativa.
    const [numero, alternativa] = document.getElementById('hasta').value.split('-');
    const hasta = Number(numero);
    const cual = `${ROMANOS[hasta - 1]}${alternativa ? `, alternativa ${alternativa}` : ''}`;
    guardarRespaldo();
    const nuevos = [...marcarHasta(actual.ramos, hasta, alternativa || 'B')].filter((id) => !aprobados.has(id));
    nuevos.forEach((id) => aprobados.add(id));
    avisar(nuevos.length
      ? `Marcaste ${plural(nuevos.length, 'ramo', 'ramos')} como aprobados (semestres I a ${cual}). Toca los que te falten para desmarcarlos.`
      : `Ya tenías aprobados todos los ramos hasta el semestre ${cual}.`, nuevos.length > 0);
    limpiarPlan();
    actualizar();
  });

  document.getElementById('borrar-todo').addEventListener('click', () => {
    if (!aprobados.size && !plan.length) return avisar('No hay nada que borrar.');
    guardarRespaldo();
    aprobados = new Set();
    plan = [];
    avisar('Borraste tus ramos aprobados y tu semestre.', true);
    actualizar();
  });

  document.getElementById('sugerir').addEventListener('click', () => {
    const { plan: sugerido, total } = sugerirPlan(actual.ramos, aprobados, MAX_SCT, { alternativa: alternativaElegida() });
    if (!sugerido.length) return avisar('No hay ramos disponibles para sugerir.');
    guardarRespaldo();
    plan = sugerido;
    avisar(`Te sugerimos ${plural(sugerido.length, 'ramo', 'ramos')} (${total} SCT): primero los de semestres anteriores `
      + 'y los que desbloquean más ramos. Ajusta lo que quieras.', true);
    actualizar();
  });

  document.getElementById('solo-disponibles').addEventListener('change', (e) => {
    soloDisponibles = e.target.checked;
    actualizar();
  });

  document.getElementById('vaciar-plan').addEventListener('click', () => {
    guardarRespaldo();
    plan = [];
    avisar('Vaciaste tu semestre.', true);
    actualizar();
    document.getElementById('plan-titulo').focus();
  });

  document.getElementById('copiar-plan').addEventListener('click', async () => {
    const { total } = creditos(plan, indice);
    const texto = [
      `Mi próximo semestre (${actual.nombre}, ${total} SCT):`,
      ...plan.map((id) => `- ${nombre(id)} (${indice.get(id).sct ?? 'sin dato'} SCT)`),
    ].join('\n');
    try {
      await navigator.clipboard.writeText(texto);
      avisar('Copiado. Pégalo donde quieras.');
    } catch {
      avisar('No se pudo copiar automáticamente: selecciona la lista de tu semestre y cópiala.');
    }
  });
}

// ---------- arranque ----------

iniciarPagina();
cargarPreferencias();
cargarMalla();
construir();
iniciarControles();
malla.addEventListener('mouseleave', () => resaltar(seleccionado));
avisar(aprobados.size ? 'Retomamos lo que habías marcado en este dispositivo.' : 'Empieza marcando los ramos que ya aprobaste.');
actualizar();
