// Reglas de la malla interactiva. Funciones puras (no tocan la página): se prueban con `node --test`.
// Reglas (Vicente, 12-nov-2026):
//   1. Un ramo se puede tomar solo si TODOS sus requisitos están aprobados.
//   2. Máximo 35 créditos SCT por semestre.
// Además: las prácticas se hacen en TAV y no se inscriben con los ramos del semestre.
// (El 15-nov se probó filtrar por semestre del año, impares en marzo y pares en agosto, y se sacó: algunos ramos se dictan en ambos.)

export const MAX_SCT = 35;

export function crearIndice(ramos) {
  return new Map(ramos.map((r) => [r.id, r]));
}

/**
 * Requisitos de nivel («Aprobado Nivel 9°» en la malla 2024): cada ramo con `niveles` pasa a pedir todos los ramos de esos
 * semestres (salvo los de una alternativa del X). Guarda la lista original en `requisitosDirectos` (la que se resalta en la malla).
 */
export function expandirNiveles(ramos) {
  return ramos.map((r) => {
    if (!r.niveles?.length) return r;
    const delNivel = ramos.filter((o) => o.id !== r.id && !o.alternativa && r.niveles.includes(o.semestre)).map((o) => o.id);
    return { ...r, requisitosDirectos: r.requisitos, requisitos: [...new Set([...r.requisitos, ...delNivel])] };
  });
}

/** Revisa la malla: ids repetidos, requisitos que no existen y ciclos. Devuelve la lista de problemas (vacía = bien). */
export function validar(ramos) {
  const problemas = [];
  const ids = new Set();
  for (const r of ramos) {
    if (ids.has(r.id)) problemas.push(`id repetido: ${r.id}`);
    ids.add(r.id);
  }
  for (const r of ramos) {
    for (const q of r.requisitos) if (!ids.has(q)) problemas.push(`${r.id} pide ${q}, que no existe`);
  }
  const indice = crearIndice(ramos);
  const estadoVisita = new Map();
  const visitar = (id, camino) => {
    if (estadoVisita.get(id) === 'listo') return;
    if (estadoVisita.get(id) === 'visitando') {
      problemas.push(`ciclo: ${[...camino, id].join(' > ')}`);
      return;
    }
    estadoVisita.set(id, 'visitando');
    for (const q of indice.get(id)?.requisitos ?? []) visitar(q, [...camino, id]);
    estadoVisita.set(id, 'listo');
  };
  for (const r of ramos) visitar(r.id, []);
  return problemas;
}

/** Requisitos de un ramo que todavía no están aprobados. */
export function faltantes(ramo, aprobados) {
  return ramo.requisitos.filter((id) => !aprobados.has(id));
}

/** 'aprobado' | 'disponible' (cumple todos los requisitos) | 'bloqueado' (le falta alguno). */
export function estado(ramo, aprobados) {
  if (aprobados.has(ramo.id)) return 'aprobado';
  return faltantes(ramo, aprobados).length ? 'bloqueado' : 'disponible';
}

/** Para cada ramo, los ramos que lo piden como requisito directo. */
export function dependientes(ramos) {
  const mapa = new Map(ramos.map((r) => [r.id, []]));
  for (const r of ramos) for (const q of r.requisitos) mapa.get(q)?.push(r.id);
  return mapa;
}

/** Para cada ramo, cuántos ramos dependen de él en cadena (directa o indirectamente). Mide qué tan "crítico" es atrasarlo. */
export function descendientes(ramos) {
  const deps = dependientes(ramos);
  const memo = new Map();
  const visitar = (id) => {
    if (memo.has(id)) return memo.get(id);
    const conjunto = new Set();
    for (const d of deps.get(id) ?? []) {
      conjunto.add(d);
      for (const x of visitar(d)) conjunto.add(x);
    }
    memo.set(id, conjunto);
    return conjunto;
  };
  return new Map(ramos.map((r) => [r.id, visitar(r.id).size]));
}

/** Suma de créditos de una lista de ramos. `sinDato`: los que no tienen créditos en la malla (no se suman). */
export function creditos(ids, indice) {
  let total = 0;
  const sinDato = [];
  for (const id of ids) {
    const r = indice.get(id);
    if (!r) continue;
    if (r.sct == null) sinDato.push(id);
    else total += r.sct;
  }
  return { total, sinDato };
}

/**
 * Columnas de la malla, como en el PDF: un semestre por columna, y el que tiene alternativas (el X) una vez por cada una.
 * Los ramos del semestre sin alternativa (Inteligencia de Negocios y Control de Gestión) aparecen en todas sus columnas.
 * Devuelve [{ semestre, alternativa (null o 'A'/'B'), ramos }].
 */
export function columnas(ramos) {
  const salida = [];
  for (const semestre of [...new Set(ramos.map((r) => r.semestre))].sort((a, b) => a - b)) {
    const delSemestre = ramos.filter((r) => r.semestre === semestre).sort((a, b) => a.fila - b.fila);
    const alternativas = [...new Set(delSemestre.map((r) => r.alternativa).filter(Boolean))].sort();
    if (!alternativas.length) salida.push({ semestre, alternativa: null, ramos: delSemestre });
    for (const alternativa of alternativas) {
      salida.push({ semestre, alternativa, ramos: delSemestre.filter((r) => !r.alternativa || r.alternativa === alternativa) });
    }
  }
  return salida;
}

/**
 * ¿Se puede agregar este ramo al próximo semestre?
 * Devuelve { ok: true, total } o { ok: false, motivo, ... } con motivo:
 *   'aprobado' | 'ya-en-plan' | 'bloqueado' (con `faltan`) | 'tav' |
 *   'otra-alternativa' (con `otra`: el ramo de la otra alternativa que ya está en el semestre) | 'excede' (con `total`, `nuevo`, `max`).
 */
export function evaluarAgregar(id, { indice, aprobados, plan, max = MAX_SCT }) {
  const r = indice.get(id);
  if (!r) return { ok: false, motivo: 'desconocido' };
  if (aprobados.has(id)) return { ok: false, motivo: 'aprobado' };
  if (plan.includes(id)) return { ok: false, motivo: 'ya-en-plan' };
  const faltan = faltantes(r, aprobados);
  if (faltan.length) return { ok: false, motivo: 'bloqueado', faltan };
  if (r.tav) return { ok: false, motivo: 'tav' };
  // En el semestre X se sigue una sola alternativa: no se mezcla el Proyecto de Título (A) con el Taller en Empresa II (B).
  const otra = r.alternativa && plan.find((p) => indice.get(p)?.alternativa && indice.get(p).alternativa !== r.alternativa);
  if (otra) return { ok: false, motivo: 'otra-alternativa', otra };
  const { total } = creditos(plan, indice);
  const nuevo = total + (r.sct ?? 0);
  if (nuevo > max) return { ok: false, motivo: 'excede', total, nuevo, max };
  return { ok: true, total: nuevo };
}

/**
 * Deja en el plan solo lo que todavía se puede tomar (por ejemplo, si se desmarcó un requisito),
 * respetando el orden en que se agregó y el máximo de créditos.
 */
export function depurarPlan(plan, { indice, aprobados, max = MAX_SCT }) {
  const quedan = [];
  const quitados = [];
  for (const id of plan) {
    const ev = evaluarAgregar(id, { indice, aprobados, plan: quedan, max });
    (ev.ok ? quedan : quitados).push(id);
  }
  return { plan: quedan, quitados };
}

/**
 * Atajo «aprobé todo hasta el semestre N»: ramos de los semestres 1..N; en el X, los de la alternativa elegida (B si no se dice).
 * Una práctica en TAV cuenta solo si ya pasó su verano (Práctica Industrial, desde el semestre VII).
 */
export function marcarHasta(ramos, semestre, alternativa = 'B') {
  return new Set(
    ramos
      .filter((r) => (!r.alternativa || r.alternativa === alternativa) && (r.tav ? r.semestre < semestre : r.semestre <= semestre))
      .map((r) => r.id),
  );
}

/**
 * Sugerencia de semestre (heurística voraz, no óptimo garantizado):
 * toma los ramos disponibles empezando por los de semestres más atrasados y, dentro de cada semestre,
 * los que desbloquean más ramos en cadena; agrega cada uno si cabe en el máximo de créditos.
 * Opción `alternativa`: la del semestre X que se sigue (la B si no se dice).
 */
export function sugerirPlan(ramos, aprobados, max = MAX_SCT, { alternativa = 'B' } = {}) {
  const desc = descendientes(ramos);
  const candidatos = ramos
    .filter((r) => !r.tav && (!r.alternativa || r.alternativa === alternativa) && r.sct != null
      && estado(r, aprobados) === 'disponible')
    .sort((a, b) => a.semestre - b.semestre || desc.get(b.id) - desc.get(a.id) || a.fila - b.fila);
  const plan = [];
  let total = 0;
  for (const r of candidatos) {
    if (total + r.sct <= max) {
      plan.push(r.id);
      total += r.sct;
    }
  }
  return { plan, total };
}
