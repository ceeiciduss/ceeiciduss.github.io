// Fechas clave del semestre (sin pantalla, para probarlas en Node): la cuenta regresiva de la portada,
// «Tus primeras fechas» de la bienvenida a mechones y el enlace «Agregar a Google Calendar» de cada evento.

const DIA = 24 * 60 * 60 * 1000;

// Lo que un estudiante no se puede perder. Los feriados no cuentan (ya salen en el calendario).
const CLAVE = /inicio de clases|inscripci[oó]n (?:de asignaturas|regular de Industrial|con beneficio de prioridad)|toma de ramos|solemne|receso|vacaciones|[uú]ltimo d[ií]a de clases|eliminaci[oó]n de asignaturas|matr[ií]cula|bienvenida/i;

/** ¿Es una fecha clave? Recibe un evento con { titulo, tipo }. */
export function esHito(e) {
  return Boolean(e?.titulo) && !/^feriado/i.test(e.tipo ?? '') && CLAVE.test(e.titulo);
}

/** Días enteros entre dos fechas sin hora (resistente al cambio de horario de verano). */
export function diasEntre(desde, hasta) {
  return Math.round((Date.UTC(hasta.getFullYear(), hasta.getMonth(), hasta.getDate())
    - Date.UTC(desde.getFullYear(), desde.getMonth(), desde.getDate())) / DIA);
}

/**
 * La próxima fecha clave: la que está en curso o la primera que empieza desde hoy.
 * eventos: [{ inicio: Date, fin: Date|null, titulo, tipo }] ordenados o no. Devuelve { evento, dias, enCurso } o null.
 * excluir: eventos que ya se muestran al lado (en la portada, las 3 de «Lo próximo»), para no repetirlos.
 */
export function proximoHito(eventos, hoy, excluir = []) {
  const candidatos = eventos
    .filter((e) => e.inicio && esHito(e) && (e.fin || e.inicio) >= hoy && !excluir.includes(e))
    .sort((a, b) => a.inicio - b.inicio);
  const evento = candidatos[0];
  if (!evento) return null;
  const enCurso = evento.inicio <= hoy;
  return { evento, dias: enCurso ? 0 : diasEntre(hoy, evento.inicio), enCurso };
}

/** «Faltan 12 días», «Mañana», «Hoy» o «Ahora, hasta el …» (el formato de la fecha de término lo pone quien llama). */
export function textoCuenta({ dias, enCurso }, finTexto = '') {
  if (enCurso) return finTexto ? `En curso, hasta el ${finTexto}` : 'Hoy';
  if (dias === 0) return 'Hoy';
  if (dias === 1) return 'Mañana';
  return `Faltan ${dias} días`;
}

const aaaammdd = (f) => `${f.getFullYear()}${String(f.getMonth() + 1).padStart(2, '0')}${String(f.getDate()).padStart(2, '0')}`;

/**
 * Enlace que abre Google Calendar con el evento listo para guardar (todo el día; el fin de Google es el día siguiente).
 * Admite rangos como «11:00–11:45» y reserva una hora si solo hay inicio, en hora de Chile.
 */
export function enlaceGoogleCalendar(e) {
  const finDia = new Date(e.fin || e.inicio);
  finDia.setDate(finDia.getDate() + 1);
  let fechas = `${aaaammdd(e.inicio)}/${aaaammdd(finDia)}`;
  const valorHora = String(e.hora ?? '');
  const apertura = valorHora.startsWith('Desde ');
  const hora = valorHora.replace(/^Desde /, '').match(/^(\d{1,2}):(\d{2})(?:[–-](\d{1,2}):(\d{2}))?$/);
  if (hora && !e.fin) {
    const h = Number(hora[1]);
    const m = hora[2];
    const dos = (n) => String(n).padStart(2, '0');
    fechas = `${aaaammdd(e.inicio)}T${dos(h)}${m}00/${aaaammdd(e.inicio)}T${dos(hora[3] ?? (apertura ? h : Math.min(h + 1, 23)))}${hora[4] ?? m}00`;
  }
  const p = new URLSearchParams({ action: 'TEMPLATE', text: e.titulo, dates: fechas });
  if (hora && !e.fin) p.set('ctz', 'America/Santiago');
  if (e.descripcion) p.set('details', e.descripcion);
  if (e.lugar) p.set('location', e.lugar);
  return `https://calendar.google.com/calendar/render?${p}`;
}

/** Enlaces para suscribirse al calendario (.ics) desde Google Calendar y desde el iPhone o el Mac. */
export function enlacesSuscripcion(urlIcs) {
  const webcal = urlIcs.replace(/^https?:/, 'webcal:');
  return {
    google: `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcal)}`,
    apple: webcal,
    directo: urlIcs,
  };
}
