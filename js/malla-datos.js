// Malla de Ingeniería Civil Industrial USS con créditos SCT.
// Fuentes (en CEEICID/, no se publican):
//   - «Malla Requisitos SCT ICID.pdf»: créditos y requisitos de los semestres I a X (alternativa B).
//   - «MALLA REQUISITOS INGENIERÍA CIVIL INDUSTRIAL.pdf» (actualizada en diciembre de 2020): agrega la alternativa A del semestre X:
//     Proyecto de Título + Inteligencia de Negocios + Control de Gestión (la B: Taller en Empresa II, esos dos y los Electivos III y IV).
// Transcrita por Claude el 12-nov-2026. La prueba tests/malla.test.mjs comprueba que cada semestre sume lo que dice el PDF.
//
// Cómo leer cada ramo:
//   requisitos: ramos que hay que tener APROBADOS antes (todos; en el PDF van separados por «/»).
//   fila: posición dentro de la columna del semestre, igual que en el PDF.
//   sct: créditos; null = la malla no lo dice.
//   tav: true = se hace en TAV (verano), no se inscribe con los ramos del semestre.
//   alternativa: 'A' o 'B' = solo existe en esa alternativa del semestre X. Los ramos del X sin alternativa van en las dos
//     (la página dibuja el X en dos columnas, como el PDF).
//
// Por confirmar con la carrera:
//   - Microeconomía: el PDF SCT pide Intro. a la Economía + Cálculo Dif. e Integral; el de 2020 solo Intro. a la Economía.
//     Se usa el SCT (más exigente).
//   - Créditos de Proyecto de Título, Práctica Industrial y Práctica Profesional (no aparecen).

export const MALLA = {
  carrera: 'Ingeniería Civil Industrial',
  universidad: 'Universidad San Sebastián',
  maximoSct: 35,
};

export const RAMOS = [
  // Semestre I (31 SCT)
  { id: 'intro-calculo', nombre: 'Introducción al Cálculo', semestre: 1, fila: 1, sct: 10, requisitos: [] },
  { id: 'algebra', nombre: 'Álgebra', semestre: 1, fila: 2, sct: 10, requisitos: [] },
  { id: 'intro-ing-industrial', nombre: 'Introducción a la Ingeniería Industrial', semestre: 1, fila: 3, sct: 5, requisitos: [] },
  { id: 'estrategias-aprendizaje', nombre: 'Estrategias del Aprendizaje', semestre: 1, fila: 4, sct: 4, requisitos: [] },
  { id: 'taller-intro-ingenieria', nombre: 'Taller de Introducción a la Ingeniería', semestre: 1, fila: 6, sct: 2, requisitos: [] },

  // Semestre II (30 SCT)
  { id: 'calculo-dif-integral', nombre: 'Cálculo Diferencial e Integral', semestre: 2, fila: 1, sct: 10, requisitos: ['intro-calculo'] },
  { id: 'algebra-lineal', nombre: 'Álgebra Lineal', semestre: 2, fila: 2, sct: 6, requisitos: ['algebra'] },
  { id: 'quimica-general', nombre: 'Química General', semestre: 2, fila: 3, sct: 6, requisitos: [] },
  { id: 'lab-quimica-general', nombre: 'Laboratorio de Química General', semestre: 2, fila: 4, sct: 2, requisitos: [] },
  { id: 'intro-programacion', nombre: 'Introducción a la Programación', semestre: 2, fila: 5, sct: 4, requisitos: [] },
  { id: 'taller-trabajo-equipo', nombre: 'Taller de Trabajo en Equipo', semestre: 2, fila: 6, sct: 2, requisitos: ['taller-intro-ingenieria'] },

  // Semestre III (31 SCT)
  { id: 'calculo-multivariable', nombre: 'Cálculo Multivariable', semestre: 3, fila: 1, sct: 6, requisitos: ['calculo-dif-integral'] },
  { id: 'mecanica', nombre: 'Mecánica', semestre: 3, fila: 2, sct: 6, requisitos: ['calculo-dif-integral', 'algebra-lineal'] },
  { id: 'lab-mecanica', nombre: 'Laboratorio de Mecánica', semestre: 3, fila: 3, sct: 2, requisitos: ['calculo-dif-integral', 'algebra-lineal'] },
  { id: 'contabilidad-costos', nombre: 'Contabilidad y Costos', semestre: 3, fila: 4, sct: 6, requisitos: [] },
  { id: 'tec-digitales', nombre: 'Tecnologías Digitales para la Ingeniería', semestre: 3, fila: 5, sct: 4, requisitos: ['intro-programacion'] },
  { id: 'taller-liderazgo', nombre: 'Taller de Liderazgo y Negociación', semestre: 3, fila: 6, sct: 2, requisitos: ['taller-intro-ingenieria'] },
  { id: 'ingles-1', nombre: 'Inglés I', semestre: 3, fila: 7, sct: 5, requisitos: [] },

  // Semestre IV (29 SCT)
  { id: 'ecuaciones-diferenciales', nombre: 'Ecuaciones Diferenciales', semestre: 4, fila: 1, sct: 6, requisitos: ['calculo-dif-integral', 'algebra-lineal'] },
  { id: 'electricidad-magnetismo', nombre: 'Electricidad y Magnetismo', semestre: 4, fila: 2, sct: 6, requisitos: ['mecanica'] },
  { id: 'lab-electricidad', nombre: 'Laboratorio de Electricidad y Magnetismo', semestre: 4, fila: 3, sct: 2, requisitos: ['lab-mecanica'] },
  { id: 'probabilidades', nombre: 'Probabilidades para Ingeniería', semestre: 4, fila: 4, sct: 4, requisitos: ['calculo-dif-integral'] },
  { id: 'taller-programacion', nombre: 'Taller de Programación Aplicada', semestre: 4, fila: 5, sct: 4, requisitos: ['tec-digitales'] },
  { id: 'taller-sustentabilidad', nombre: 'Taller de Ingeniería y Sustentabilidad', semestre: 4, fila: 6, sct: 2, requisitos: [] },
  { id: 'ingles-2', nombre: 'Inglés II', semestre: 4, fila: 7, sct: 5, requisitos: ['ingles-1'] },

  // Semestre V (29 SCT)
  { id: 'optimizacion', nombre: 'Optimización', semestre: 5, fila: 1, sct: 6, requisitos: ['algebra-lineal'] },
  { id: 'termodinamica', nombre: 'Termodinámica', semestre: 5, fila: 2, sct: 5, requisitos: ['mecanica', 'calculo-multivariable'] },
  { id: 'estadistica', nombre: 'Estadística para Ingeniería', semestre: 5, fila: 3, sct: 4, requisitos: ['probabilidades'] },
  { id: 'intro-economia', nombre: 'Introducción a la Economía', semestre: 5, fila: 4, sct: 7, requisitos: [] },
  { id: 'taller-emprendimiento-1', nombre: 'Taller de Emprendimiento e Innovación I', semestre: 5, fila: 6, sct: 2, requisitos: ['taller-liderazgo', 'taller-programacion'] },
  { id: 'ingles-3', nombre: 'Inglés III', semestre: 5, fila: 7, sct: 5, requisitos: ['ingles-2'] },

  // Semestre VI (31 SCT) + Práctica Industrial en TAV
  { id: 'ciencia-materiales', nombre: 'Ciencia de los Materiales', semestre: 6, fila: 1, sct: 4, requisitos: ['quimica-general', 'mecanica'] },
  { id: 'mecanica-fluidos', nombre: 'Mecánica de Fluidos', semestre: 6, fila: 2, sct: 4, requisitos: ['mecanica', 'calculo-multivariable'] },
  { id: 'lab-mecanica-fluidos', nombre: 'Laboratorio de Mecánica de Fluidos', semestre: 6, fila: 3, sct: 2, requisitos: ['lab-mecanica', 'calculo-multivariable'] },
  { id: 'microeconomia', nombre: 'Microeconomía', semestre: 6, fila: 4, sct: 7, requisitos: ['intro-economia', 'calculo-dif-integral'] },
  { id: 'modelos-estocasticos', nombre: 'Modelos Estocásticos', semestre: 6, fila: 5, sct: 7, requisitos: ['optimizacion', 'probabilidades'] },
  { id: 'taller-emprendimiento-2', nombre: 'Taller de Emprendimiento e Innovación II', semestre: 6, fila: 6, sct: 2, requisitos: ['taller-emprendimiento-1'] },
  { id: 'ingles-tecnico', nombre: 'Inglés Técnico', semestre: 6, fila: 7, sct: 5, requisitos: ['ingles-3'] },
  { id: 'practica-industrial', nombre: 'Práctica Industrial', semestre: 6, fila: 8, sct: null, tav: true, requisitos: ['optimizacion', 'termodinamica', 'estadistica', 'taller-emprendimiento-1'] },

  // Semestre VII (32 SCT)
  { id: 'ingenieria-economica', nombre: 'Ingeniería Económica', semestre: 7, fila: 1, sct: 6, requisitos: ['calculo-dif-integral', 'contabilidad-costos'] },
  { id: 'gestion-financiera', nombre: 'Gestión Financiera', semestre: 7, fila: 2, sct: 5, requisitos: ['calculo-dif-integral', 'contabilidad-costos'] },
  { id: 'gestion-estrategica', nombre: 'Gestión Estratégica', semestre: 7, fila: 3, sct: 5, requisitos: ['intro-economia'] },
  { id: 'tec-gestion-empresarial', nombre: 'Tecnologías en Gestión Empresarial', semestre: 7, fila: 4, sct: 4, requisitos: ['tec-digitales'] },
  { id: 'electivo-prof-1', nombre: 'Electivo de Profundización I', semestre: 7, fila: 5, sct: 4, requisitos: ['ecuaciones-diferenciales', 'taller-emprendimiento-1'] },
  { id: 'antropologia', nombre: 'Antropología', semestre: 7, fila: 6, sct: 4, requisitos: [] },
  { id: 'ingles-especialidad', nombre: 'Inglés de Especialidad', semestre: 7, fila: 7, sct: 4, requisitos: ['ingles-3'] },

  // Semestre VIII (29 SCT) + Práctica Profesional en TAV
  { id: 'formulacion-proyectos', nombre: 'Formulación y Evaluación de Proyectos', semestre: 8, fila: 1, sct: 5, requisitos: ['ingenieria-economica', 'gestion-financiera'] },
  { id: 'marketing-estrategico', nombre: 'Marketing Estratégico', semestre: 8, fila: 2, sct: 5, requisitos: ['gestion-estrategica'] },
  { id: 'gestion-operaciones', nombre: 'Gestión de Operaciones', semestre: 8, fila: 3, sct: 7, requisitos: ['modelos-estocasticos', 'estadistica'] },
  { id: 'ti-empresarial', nombre: 'TI Empresarial', semestre: 8, fila: 4, sct: 4, requisitos: ['tec-gestion-empresarial'] },
  { id: 'electivo-prof-2', nombre: 'Electivo de Profundización II', semestre: 8, fila: 5, sct: 4, requisitos: ['ecuaciones-diferenciales', 'taller-emprendimiento-1'] },
  { id: 'etica', nombre: 'Ética', semestre: 8, fila: 6, sct: 4, requisitos: ['antropologia'] },
  { id: 'practica-profesional', nombre: 'Práctica Profesional', semestre: 8, fila: 8, sct: null, tav: true, requisitos: ['practica-industrial', 'ingenieria-economica', 'gestion-estrategica', 'tec-gestion-empresarial'] },

  // Semestre IX (28 SCT)
  { id: 'gestion-talento', nombre: 'Gestión de Talento Humano', semestre: 9, fila: 1, sct: 4, requisitos: ['practica-industrial'] },
  { id: 'gestion-calidad', nombre: 'Gestión de la Calidad', semestre: 9, fila: 2, sct: 5, requisitos: ['probabilidades'] },
  { id: 'gestion-logistica', nombre: 'Gestión Logística', semestre: 9, fila: 3, sct: 5, requisitos: ['gestion-operaciones'] },
  { id: 'taller-empresa-1', nombre: 'Taller en Empresa I', semestre: 9, fila: 4, sct: 5, requisitos: ['ingenieria-economica', 'gestion-financiera', 'gestion-estrategica'] },
  { id: 'taller-simulacion', nombre: 'Taller de Simulación', semestre: 9, fila: 5, sct: 5, requisitos: ['modelos-estocasticos'] },
  { id: 'electivo-formacion-integral', nombre: 'Electivo de Formación Integral', semestre: 9, fila: 6, sct: 4, requisitos: ['etica'] },

  // Semestre X (29 SCT en la alternativa B)
  { id: 'taller-empresa-2', nombre: 'Taller en Empresa II', semestre: 10, fila: 1, sct: 5, alternativa: 'B', requisitos: ['taller-empresa-1'] },
  { id: 'inteligencia-negocios', nombre: 'Inteligencia de Negocios', semestre: 10, fila: 2, sct: 5, requisitos: ['estadistica'] },
  { id: 'control-gestion', nombre: 'Control de Gestión', semestre: 10, fila: 3, sct: 5, requisitos: ['gestion-operaciones', 'gestion-financiera'] },
  { id: 'electivo-prof-3', nombre: 'Electivo de Profundización III', semestre: 10, fila: 4, sct: 7, alternativa: 'B', requisitos: ['formulacion-proyectos'] },
  { id: 'electivo-prof-4', nombre: 'Electivo de Profundización IV', semestre: 10, fila: 5, sct: 7, alternativa: 'B', requisitos: ['formulacion-proyectos'] },
  { id: 'proyecto-titulo', nombre: 'Proyecto de Título', semestre: 10, fila: 1, sct: null, alternativa: 'A', requisitos: ['taller-empresa-1'] },
];
