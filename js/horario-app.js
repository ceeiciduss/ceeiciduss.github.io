import { iniciarPagina, el } from './comun.js';
import { cursos, dias, tipos, clave, permitida, bloqueTexto, agregar, choques, recuperar, revisar, semana, reserva, normalizarHorario, nrcTexto, diasVisibles, EQUIVALENCIAS, ELECTIVO_DGEE, ELECTIVO_I, enAlterno, combinan, pareja, codigosDeMalla, minutos, finModulo } from './horario.js';
import { descargarHorario } from './horario-descarga.js';
import { creditosPlan, textoCreditos } from './horario-creditos.js';

iniciarPagina();
const buscar = id => document.getElementById('h-' + id);
const entrada = buscar('q');
const soloIc = buscar('disponibles');
const guardado = 'ceeicid-horario-202710-TP2';
let plan = [];
let abierto = '';
let ejemplo = false;
try { plan = recuperar(JSON.parse(localStorage.getItem(guardado))); } catch { sinGuardado(); }
function sinGuardado() {
  buscar('local').textContent = 'No se pudo guardar tu selección en el navegador. Descárgala antes de salir y confirma tus ramos en el portal.';
}
function boton(texto, accion, clase = 'boton-texto') {
  const b = el('button', { type: 'button', clase, texto });
  b.addEventListener('click', accion);
  return b;
}
function actualizar(nuevo, demo = false) {
  plan = nuevo;
  ejemplo = demo;
  if (!demo) {
    try { localStorage.setItem(guardado, JSON.stringify(plan.map(s => s.nrc))); } catch { sinGuardado(); }
  }
  pintar();
}
function enfocar(codigo) {
  entrada.value = '';
  abierto = codigo;
  catalogo();
  const grupo = buscar('lista').querySelector('details[open]');
  if (grupo) grupo.querySelector('summary').focus();
  else entrada.focus();
}
function opcion(s) {
  const elegida = plan.find(r => clave(r) === clave(s));
  const cruces = choques(s, plan);
  const texto = elegida === s ? 'Quitar' : elegida ? 'Cambiar a ' + s.nrc : 'Agregar';
  const b = boton(texto, () => {
    abierto = s.codigo;
    actualizar(elegida === s ? plan.filter(r => r !== s) : agregar(plan, s.nrc));
    document.getElementById('nrc-' + s.nrc)?.focus({ preventScroll: true });
  }, 'h-elegir');
  b.id = 'nrc-' + s.nrc;
  b.setAttribute('aria-label', texto + ' · ' + s.nombre + ' · NRC ' + s.nrc);
  b.disabled = !permitida(s);
  if (b.disabled) b.textContent = 'Período especial';
  return el('div', { clase: 'h-opcion' + (elegida === s ? ' h-seleccion' : '') },
    el('div', { clase: 'h-fila' }, el('strong', { texto: s.cupo === 'pendiente' ? s.seccion : 'NRC ' + s.nrc + ' · ' + s.seccion }), b),
    ...s.bloques.map(bloque => el('div', { texto: bloqueTexto(bloque) })),
    el('div', { clase: 'h-docente', texto: profe(s) }),
    el('small', { texto: reserva(s) }),
    ...pareja(s, plan).map(r => combinan(s, r)
      ? el('small', { clase: 'h-verde', texto: 'Se combina con tu NRC ' + r.nrc })
      : el('strong', { clase: 'h-rojo', texto: 'No va con tu NRC ' + r.nrc + ' (' + tipos[r.tipo].toLowerCase() + ')' })),
    cruces.length && permitida(s) ? el('strong', { clase: 'h-rojo', texto: 'Tope con ' + [...new Set(cruces.map(x => x.otro.nombre))].join(', ') }) : null);
}
// ---------- semestre armado en la malla interactiva (misma web, mismo navegador) ----------
let deMalla = { malla: '', ramos: [] };
try { deMalla = JSON.parse(localStorage.getItem('ceeicid-semestre-malla')) || deMalla; } catch { /* sin almacenamiento */ }
const codigosMalla = new Set(deMalla.ramos.flatMap(codigosDeMalla));
function verRamosDe(codigos) {
  if (codigos.length === 1) return enfocar(codigos[0]);
  entrada.value = codigos[0].split(' ')[0];       // DGEE o CFIN: muestra todas las opciones del electivo
  abierto = '';
  catalogo();
  buscar('lista').scrollTop = 0;
  entrada.focus();
}
function pintarMalla() {
  const caja = buscar('malla');
  if (!deMalla.ramos.length) {
    caja.replaceChildren(el('p', {}, el('strong', { texto: '¿Ya armaste tu semestre? ' }),
      el('span', { texto: 'Elige tus ramos en la ' }), el('a', { href: 'malla.html', texto: 'malla interactiva' }),
      el('span', { texto: ' y vuelve: aquí verás cuáles se dictan, sus secciones y profes.' })));
    return;
  }
  const chips = deMalla.ramos.map(nombre => {
    const codigos = codigosDeMalla(nombre);
    if (!codigos.length) return el('li', { clase: 'h-chip h-chip-no', texto: nombre +
      (enAlterno(nombre) ? ' · semestre alterno solicitado, horario por informar' : ' · no se dicta este semestre') });
    const listo = plan.some(s => codigos.includes(s.codigo));
    const b = boton((listo ? '✓ ' : '') + nombre, () => verRamosDe(codigos), 'h-chip' + (listo ? ' h-chip-ok' : ''));
    b.setAttribute('aria-label', nombre + (listo ? ', ya está en tu horario' : ', ver secciones'));
    return el('li', {}, b);
  });
  caja.replaceChildren(el('p', {}, el('strong', { texto: 'Tu semestre en la ' + (deMalla.malla || 'malla') + ': ' }),
    el('span', { texto: 'toca un ramo para ver sus secciones. ' }), el('a', { href: 'malla.html', texto: 'Cambiar en la malla' })),
    el('ul', { clase: 'h-chips' }, ...chips));
}
// Plan de estudios para contar créditos: el elegido aquí, el del semestre armado en la malla o el último abierto en la malla.
// Sin ninguno, la 2024. Los créditos cambian entre planes (ej. Gestión Logística: 5 en la antigua, 8 en la 2024).
const NOMBRE_MALLA = { '2024': 'Malla 2024', antigua: 'Malla antigua' };
function mallaElegida() {
  try {
    const propia = localStorage.getItem('ceeicid-horario-malla');
    if (propia) return propia;
    if (deMalla.malla) return deMalla.malla;
    return NOMBRE_MALLA[JSON.parse(localStorage.getItem('ceeicid-malla-preferencias'))?.malla] || '';
  } catch { return deMalla.malla || ''; }
}
function selectorMalla(actual) {
  const lista = el('select', { id: 'h-plan-malla' },
    el('option', { value: 'Malla 2024', texto: 'Malla 2024' }),
    el('option', { value: 'Malla antigua', texto: 'Malla antigua (plan 2019)' }));
  lista.value = actual;
  lista.addEventListener('change', () => {
    try { localStorage.setItem('ceeicid-horario-malla', lista.value); } catch { /* sin almacenamiento */ }
    pintar();
    document.getElementById('h-plan-malla')?.focus();
  });
  return el('label', { clase: 'h-sct-malla' }, el('span', { texto: 'Contar créditos con: ' }), lista);
}
function profe(s) {
  if (s.cupo === 'pendiente') return 'Docente por confirmar';
  return (s.docentes.length > 1 ? 'Docentes: ' : 'Docente: ') + (s.docentes.join(', ') || 'por confirmar');
}
function catalogo() {
  const q = normalizarHorario(entrada.value);
  const resultado = [];
  // Primero los ramos del semestre armado en la malla; el resto, en orden alfabético.
  for (const [codigo, grupo] of [...cursos].sort((a, b) => codigosMalla.has(b[0]) - codigosMalla.has(a[0]))) {
    const nombre = grupo[0].nombre;
    const antiguos = EQUIVALENCIAS[codigo] || [];
    const porAntiguo = Boolean(q) && antiguos.some(a => normalizarHorario(a).includes(q)) && !normalizarHorario(nombre).includes(q);
    const incluye = porAntiguo || normalizarHorario(nombre + ' ' + codigo).includes(q) || normalizarHorario(codigo.replace(' ', '')).includes(q);
    const secciones = grupo.filter(s => (!soloIc.checked || permitida(s)) && (incluye || s.nrc.includes(q) ||
      (q.length > 2 && normalizarHorario(s.docentes.join(' ')).includes(q))));
    if (!secciones.length) continue;
    const cuantos = plan.filter(s => s.codigo === codigo).length;
    const detalle = el('details', { clase: 'h-ramo' }, el('summary', {},
      el('span', { texto: nombre }), el('small', { texto: (codigosMalla.has(codigo) ? 'En tu malla · ' : '') +
        (cuantos ? cuantos + ' en plan' : secciones.length + ' NRC') })));
    detalle.open = codigo === abierto || Boolean(q && (q.length > 2 || !incluye));
    detalle.addEventListener('toggle', () => {
      if (detalle.isConnected && detalle.open) abierto = codigo;
    });
    if (antiguos.length) detalle.append(el('p', { clase: 'h-nota', texto: (porAntiguo ? 'Equivale a «' + antiguos[0] + '» del plan 2019. ' : '') +
      'Plan 2019: inscríbelo con este código (' + codigo.replace(' ', '') + ').' }));
    if (ELECTIVO_DGEE.includes(codigo)) detalle.append(el('p', { clase: 'h-nota', texto:
      'Electivo Gestión Personal y Habilidades para la Vida (plan 2024): inscribe solo uno de los tres ramos DGEE 0001, 0002 o 0003.' }));
    if (ELECTIVO_I.includes(codigo)) detalle.append(el('p', { clase: 'h-nota', texto:
      'Electivo I conducente a diplomado (Electivo de Profundización I, 4 SCT). Para obtener el diplomado, los electivos 1, 2 y 3 deben ser de la misma línea.' }));
    if (grupo.every(s => s.cupo === 'pendiente')) detalle.append(el('p', { clase: 'h-nota', texto:
      'Pendiente de programación: se dicta en este horario, pero todavía no tiene NRC en el sistema.' }));
    if (new Set(grupo.map(s => s.tipo)).size > 1) {
      detalle.append(el('p', { clase: 'h-nota', texto: 'Revisa si debes tomar ambos componentes y qué secciones van juntas.' }));
      if (!incluye) detalle.append(boton('Ver todas las secciones del ramo', () => enfocar(codigo)));
    }
    for (const [tipo, nombreTipo] of Object.entries(tipos)) {
      const lista = secciones.filter(s => s.tipo === tipo);
      if (lista.length) detalle.append(el('h3', { texto: nombreTipo + ' · ' + tipo }), ...lista.map(opcion));
    }
    resultado.push(detalle);
  }
  buscar('cantidad').textContent = resultado.length + (resultado.length === 1 ? ' ramo' : ' ramos') + ' · Campus TP2';
  buscar('lista').replaceChildren(...resultado);
  if (!resultado.length) buscar('lista').append(el('p', { texto: 'No hay coincidencias. Prueba otro nombre o revisa el filtro de cupos.' }));
}
function claseDe(s) { return 'h-bloque h-' + s.tipo; }
function agenda(informe) {
  const filas = semana(plan);
  const caja = buscar('semana');
  const vistos = dias.slice(0, diasVisibles(plan));
  const tabla = el('table', { clase: 'h-tabla', 'aria-label': 'Horario de lunes a ' + vistos.at(-1).toLowerCase() });
  const encabezado = el('tr', {}, ...['Módulo', ...vistos].map(texto => el('th', { texto, scope: 'col' })));
  tabla.append(el('thead', {}, encabezado));
  const cuerpo = el('tbody');
  const movil = el('div', { clase: 'h-movil' });
  const cols = dias.map(d => el('section', {}, el('h3', { texto: d })));
  const guias = ['08:00','09:30','11:00','12:30','14:00','15:30','17:00','18:30'];
  let anterior = null;
  for (const hora of [...new Set([...guias, ...filas.map(f => f.hora)])].sort()) {
    // Entre dos módulos seguidos queda la pausa de 10 minutos.
    if (anterior && minutos(hora) - minutos(anterior) === 90) {
      cuerpo.append(el('tr', { clase: 'h-pausa', 'aria-hidden': 'true' },
        el('th', { texto: finModulo(anterior) + '–' + hora }), el('td', { colspan: vistos.length, texto: 'Pausa de 10 min' })));
    }
    anterior = hora;
    const tr = el('tr', {}, el('th', { scope: 'row', 'aria-label': 'De ' + hora + ' a ' + finModulo(hora) },
      el('span', { texto: hora }), el('small', { texto: 'a ' + finModulo(hora) })));
    const fila = filas.find(f => f.hora === hora);
    vistos.forEach((_, i) => {
      const td = el('td');
      for (const {s, fin} of fila?.celdas[i] || []) {
        const tope = informe.topes.some(t => t.dia === i && [t.s,t.otro].includes(s) && hora < t.fin && fin > t.inicio);
        const b = el('div', { clase: claseDe(s) + (tope ? ' h-tope' : '') },
          el('strong', { texto: s.nombre }), el('span', { texto: s.cupo === 'pendiente' ? 'Sin NRC aún' : s.tipo + ' · ' + s.nrc }),
          el('span', { texto: hora + '–' + fin }), s.docentes.length ? el('span', { clase: 'h-profe', texto: s.docentes.join(', ') }) : null,
          tope ? el('strong', { texto: 'Tope' }) : null);
        td.append(b);
        cols[i].append(b.cloneNode(true));
      }
      tr.append(td);
    });
    cuerpo.append(tr);
  }
  tabla.append(cuerpo);
  movil.append(...cols.filter(col => col.childElementCount > 1));
  caja.replaceChildren(tabla, movil);
}
function pintar() {
  const informe = revisar(plan);
  buscar('salto').textContent = plan.length ? 'Ver mi semana · ' + plan.length + ' NRC' : 'Ver mi semana';
  const estado = buscar('estado');
  const resumen = buscar('resumen');
  const lista = buscar('lista');
  const posicion = lista.scrollTop;
  catalogo();
  lista.scrollTop = posicion;
  estado.replaceChildren();
  resumen.replaceChildren();
  if (!plan.length) {
    estado.append(el('span', { texto: 'Elige una sección para ver todos sus bloques.' }),
      boton('Ver ejemplo del video', () => actualizar(recuperar(['5942','26552','27529']), true)));
  } else {
    if (ejemplo) estado.append(el('strong', { texto: 'Ejemplo del video. ' }), boton('Volver a mi horario', () => actualizar([])));
    // Créditos SCT con la malla elegida en la malla interactiva (o la 2024); tope de 35 por semestre.
    const sct = creditosPlan(plan, mallaElegida());
    const [total, ...notas] = textoCreditos(sct);
    estado.append(el('div', { clase: 'h-sct' + (sct.exceso ? ' h-sct-alto' : '') },
      el('strong', { texto: total }),
      el('span', { clase: 'h-sct-barra', 'aria-hidden': 'true' }, el('span', { style: 'width:' + Math.min(100, sct.total / sct.tope * 100) + '%' })),
      ...notas.map((t, i) => el(sct.exceso && !i ? 'strong' : 'small', { clase: sct.exceso && !i ? 'h-rojo' : '', texto: t })),
      selectorMalla(sct.malla)));
    if (informe.avisos.length) {
      const ul = el('ul', { clase: 'h-alertas' });
      for (const texto of informe.avisos) ul.append(el('li', { texto }));
      for (const f of informe.faltan) ul.append(el('li', {}, boton('Ver ' + tipos[f.tipo].toLowerCase() + ' de ' + cursos.get(f.codigo)[0].nombre, () => enfocar(f.codigo))));
      estado.append(ul);
    } else estado.append(el('span', { clase: 'h-ok', texto: 'Sin topes en los bloques informados.' }));
    if (plan.some(s => plan.some(r => r.codigo === s.codigo && r.tipo !== s.tipo))) {
      estado.append(el('p', { clase: 'h-peq', texto: 'Confirma en la USS que los NRC de cada ramo se puedan inscribir juntos.' }));
    }
  }
  const sctRamo = creditosPlan(plan, mallaElegida()).porCodigo;
  for (const s of plan) {
    const ir = boton('Cambiar', () => enfocar(s.codigo));
    const quitar = boton('Quitar', () => actualizar(plan.filter(r => r !== s)));
    for (const b of [ir, quitar]) b.setAttribute('aria-label', b.textContent + ' ' + nrcTexto(s));
    resumen.append(el('div', { clase: 'h-resumen' }, el('div', {},
      el('strong', { texto: s.nombre }), el('div', { texto: (s.cupo === 'pendiente' ? tipos[s.tipo] + ' · ' + s.seccion : tipos[s.tipo] + ' · ' + s.seccion + ' · ' + nrcTexto(s)) +
        (plan.find(r => r.codigo === s.codigo) === s ? ' · ' + (sctRamo.has(s.codigo) ? sctRamo.get(s.codigo) + ' SCT' : 'SCT por confirmar') : '') }),
      el('small', { texto: profe(s) }),
      ...s.bloques.filter(b => b[0] < 0).map(b => el('small', { texto: bloqueTexto(b) }))), ir, quitar));
  }
  buscar('elegidos').textContent = 'Mis NRC' + (plan.length ? ' (' + plan.length + ')' : '');
  buscar('borrar').hidden = !plan.length;
  buscar('pdf').disabled = buscar('xlsx').disabled = !plan.length;
  agenda(informe);
  pintarMalla();
}
for (const [n,evento] of [[entrada,'input'],[soloIc,'change']]) n.addEventListener(evento, () => {
  abierto = '';
  catalogo();
  buscar('lista').scrollTop = 0;
});
buscar('borrar').onclick = () => { if (ejemplo || confirm('¿Quitar todas las secciones de tu horario?')) actualizar([]); };
for (const formato of ['pdf','xlsx']) buscar(formato).onclick = () => descargarHorario(plan, formato, creditosPlan(plan, mallaElegida()));
pintar();
