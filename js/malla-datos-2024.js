// Malla 2024 de Ingeniería Civil Industrial USS (plan nuevo), con créditos SCT.
// Fuente (en CEEICID/, no se publica): «MALLA REQUISITOS PLAN 2024.xlsx». Transcrita por Claude el 15-nov-2026.
// La prueba tests/malla.test.mjs comprueba que cada semestre sume la fila «TOTAL SCT» de la planilla.
//
// Igual que en malla-datos.js:
//   requisitos: ramos que hay que tener APROBADOS antes (todos).
//   fila: posición dentro de la columna del semestre, igual que en la planilla.
//   tav: true = se hace en TAV (verano), no se inscribe con los ramos del semestre.
//   alternativa: 'A', 'B', 'C' o 'D' = solo existe en esa alternativa del semestre X (la página las dibuja en cuatro columnas).
// Nuevo en esta malla:
//   niveles: semestres que hay que tener COMPLETOS aprobados («Req. Aprobado Nivel 9°»). La página los convierte en la lista de
//   ramos con expandirNiveles() de malla.js.
//
// Por confirmar con la carrera:
//   - «Aprobado Nivel N°» se leyó como «todo aprobado hasta el semestre N» (Proyecto de Título, Práctica Industrial y Profesional),
//     y «Aprobado Nivel 2° y 3°» / «6° y 7°» como esos dos semestres completos (los dos Hitos Evaluativos).
//   - Créditos de las prácticas: la planilla trae un 6 una columna a la derecha de cada una (O31 y S31); se asignó a la práctica.

export const RAMOS_2024 = [
  // Semestre I (30 SCT)
  { id: 'intro-calculo', nombre: 'Introducción al Cálculo', semestre: 1, fila: 1, sct: 8, requisitos: [] },
  { id: 'algebra', nombre: 'Álgebra', semestre: 1, fila: 2, sct: 8, requisitos: [] },
  { id: 'intro-ing-industrial', nombre: 'Introducción a la Ingeniería Industrial', semestre: 1, fila: 3, sct: 5, requisitos: [] },
  { id: 'taller-aptitudes', nombre: 'Taller de Aptitudes Lógicas y Matemáticas', semestre: 1, fila: 4, sct: 4, requisitos: [] },
  { id: 'taller-programacion-1', nombre: 'Taller de Programación I', semestre: 1, fila: 6, sct: 5, requisitos: [] },

  // Semestre II (30 SCT)
  { id: 'calculo-dif-integral', nombre: 'Cálculo Diferencial e Integral', semestre: 2, fila: 1, sct: 8, requisitos: ['intro-calculo'] },
  { id: 'algebra-lineal', nombre: 'Álgebra Lineal', semestre: 2, fila: 2, sct: 7, requisitos: ['algebra'] },
  { id: 'quimica-general', nombre: 'Química General', semestre: 2, fila: 3, sct: 6, requisitos: [] },
  { id: 'antropologia', nombre: 'Antropología', semestre: 2, fila: 4, sct: 3, requisitos: [] },
  { id: 'taller-programacion-2', nombre: 'Taller de Programación II', semestre: 2, fila: 6, sct: 6, requisitos: ['taller-programacion-1'] },

  // Semestre III (30 SCT)
  { id: 'calculo-multivariable', nombre: 'Cálculo Multivariable', semestre: 3, fila: 1, sct: 6, requisitos: ['calculo-dif-integral'] },
  { id: 'fisica', nombre: 'Física', semestre: 3, fila: 2, sct: 6, requisitos: ['algebra-lineal'] },
  { id: 'bases-datos', nombre: 'Bases de Datos', semestre: 3, fila: 3, sct: 6, requisitos: [] },
  { id: 'etica', nombre: 'Ética', semestre: 3, fila: 4, sct: 3, requisitos: ['antropologia'] },
  { id: 'gestion-personal', nombre: 'Gestión Personal y Habilidades para la Vida', semestre: 3, fila: 5, sct: 4, requisitos: [] },
  { id: 'taller-tec-digitales', nombre: 'Taller de Tecnologías Digitales', semestre: 3, fila: 6, sct: 5, requisitos: ['taller-programacion-2'] },

  // Semestre IV (30 SCT)
  { id: 'ecuaciones-diferenciales', nombre: 'Ecuaciones Diferenciales', semestre: 4, fila: 1, sct: 5, requisitos: ['algebra-lineal'] },
  { id: 'electricidad-magnetismo', nombre: 'Electricidad y Magnetismo', semestre: 4, fila: 2, sct: 6, requisitos: ['fisica'] },
  { id: 'probabilidades', nombre: 'Probabilidades y Estadística', semestre: 4, fila: 3, sct: 6, requisitos: ['calculo-dif-integral'] },
  { id: 'economia', nombre: 'Economía', semestre: 4, fila: 5, sct: 5, requisitos: [] },
  { id: 'taller-sustentabilidad', nombre: 'Taller de Sustentabilidad', semestre: 4, fila: 6, sct: 4, requisitos: [] },
  { id: 'hito-integrativo', nombre: 'Hito Evaluativo Integrativo', semestre: 4, fila: 7, sct: 4, requisitos: [], niveles: [2, 3] },

  // Semestre V (28 SCT)
  { id: 'optimizacion', nombre: 'Optimización', semestre: 5, fila: 1, sct: 6, requisitos: ['calculo-multivariable'] },
  { id: 'contabilidad-costos', nombre: 'Contabilidad y Costos', semestre: 5, fila: 2, sct: 5, requisitos: [] },
  { id: 'estadistica-avanzada', nombre: 'Estadística Avanzada', semestre: 5, fila: 3, sct: 5, requisitos: ['probabilidades'] },
  { id: 'persona-sociedad', nombre: 'Persona y Sociedad', semestre: 5, fila: 4, sct: 3, requisitos: ['etica'] },
  { id: 'fenomenos-transporte', nombre: 'Fenómenos de Transporte', semestre: 5, fila: 5, sct: 5, requisitos: ['calculo-multivariable'] },
  { id: 'taller-innovacion', nombre: 'Taller de Innovación', semestre: 5, fila: 6, sct: 4, requisitos: ['taller-tec-digitales'] },

  // Semestre VI (27 SCT) + Práctica Industrial en TAV
  { id: 'optimizacion-aplicada', nombre: 'Optimización Aplicada', semestre: 6, fila: 1, sct: 5, requisitos: ['optimizacion'] },
  { id: 'modelos-estocasticos', nombre: 'Modelos Estocásticos', semestre: 6, fila: 2, sct: 6, requisitos: ['optimizacion'] },
  { id: 'electivo-fi-1', nombre: 'Electivo I: Formación Integral', semestre: 6, fila: 4, sct: 3, requisitos: [] },
  { id: 'gestion-estrategica', nombre: 'Gestión Estratégica', semestre: 6, fila: 5, sct: 5, requisitos: [] },
  { id: 'taller-emprendimiento', nombre: 'Taller de Emprendimiento', semestre: 6, fila: 6, sct: 4, requisitos: ['taller-innovacion'] },
  { id: 'gestion-equipos', nombre: 'Gestión en Equipos para el Alto Desempeño', semestre: 6, fila: 7, sct: 4, requisitos: [] },
  { id: 'practica-industrial', nombre: 'Práctica Industrial', semestre: 6, fila: 8, sct: 6, tav: true, requisitos: [], niveles: [1, 2, 3, 4, 5] },

  // Semestre VII (28 SCT)
  { id: 'finanzas', nombre: 'Finanzas', semestre: 7, fila: 1, sct: 5, requisitos: ['contabilidad-costos'] },
  { id: 'taller-simulacion', nombre: 'Taller de Simulación', semestre: 7, fila: 2, sct: 5, requisitos: ['modelos-estocasticos'] },
  { id: 'analitica-datos', nombre: 'Analítica y Ciencia de Datos', semestre: 7, fila: 3, sct: 5, requisitos: ['estadistica-avanzada'] },
  { id: 'electivo-fi-2', nombre: 'Electivo II: Formación Integral', semestre: 7, fila: 4, sct: 3, requisitos: [] },
  { id: 'marketing-analytics', nombre: 'Marketing Analytics', semestre: 7, fila: 5, sct: 5, requisitos: ['gestion-estrategica'] },
  { id: 'taller-erp', nombre: 'Taller ERP', semestre: 7, fila: 6, sct: 5, requisitos: [] },

  // Semestre VIII (29 SCT) + Práctica Profesional en TAV
  { id: 'gestion-operaciones', nombre: 'Gestión de Operaciones', semestre: 8, fila: 1, sct: 6, requisitos: ['optimizacion-aplicada'] },
  { id: 'formulacion-proyectos', nombre: 'Formulación y Evaluación de Proyectos', semestre: 8, fila: 2, sct: 7, requisitos: [] },
  { id: 'inteligencia-negocios', nombre: 'Inteligencia de Negocios', semestre: 8, fila: 3, sct: 5, requisitos: ['analitica-datos'] },
  { id: 'electivo-fi-3', nombre: 'Electivo III: Formación Integral', semestre: 8, fila: 4, sct: 4, requisitos: [] },
  { id: 'desarrollo-sostenible', nombre: 'Gestión para el Desarrollo Sostenible', semestre: 8, fila: 5, sct: 3, requisitos: [] },
  { id: 'hito-interprofesional', nombre: 'Hito de Evaluación Integrativo Interprofesional', semestre: 8, fila: 7, sct: 4, requisitos: [], niveles: [6, 7] },
  { id: 'practica-profesional', nombre: 'Práctica Profesional', semestre: 8, fila: 8, sct: 6, tav: true, requisitos: [], niveles: [1, 2, 3, 4, 5, 6, 7] },

  // Semestre IX (30 SCT)
  { id: 'gestion-logistica', nombre: 'Gestión Logística', semestre: 9, fila: 1, sct: 8, requisitos: ['gestion-operaciones'] },
  { id: 'taller-empresa-1', nombre: 'Taller en Empresa I', semestre: 9, fila: 2, sct: 7, requisitos: ['formulacion-proyectos'] },
  { id: 'gestion-calidad', nombre: 'Gestión de la Calidad', semestre: 9, fila: 3, sct: 7, requisitos: ['estadistica-avanzada'] },
  { id: 'electivo-prof-1', nombre: 'Electivo de Profundización I', semestre: 9, fila: 5, sct: 4, requisitos: [] },
  { id: 'electivo-prof-2', nombre: 'Electivo de Profundización II', semestre: 9, fila: 6, sct: 4, requisitos: [] },

  // Semestre X (30 SCT en cada alternativa): A Proyecto de Título · B Taller en Empresa II y dos electivos · C Proyecto de
  // Emprendimiento · D Proyecto Trainee. Gestión de Talento Humano y Gestión de Carrera van en las cuatro.
  { id: 'proyecto-titulo', nombre: 'Proyecto de Título', semestre: 10, fila: 1, sct: 21, alternativa: 'A', requisitos: [], niveles: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'taller-empresa-2', nombre: 'Taller en Empresa II', semestre: 10, fila: 1, sct: 13, alternativa: 'B', requisitos: ['taller-empresa-1'] },
  { id: 'proyecto-emprendimiento', nombre: 'Proyecto de Emprendimiento', semestre: 10, fila: 1, sct: 21, alternativa: 'C', requisitos: [], niveles: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'proyecto-trainee', nombre: 'Proyecto Trainee', semestre: 10, fila: 1, sct: 21, alternativa: 'D', requisitos: [], niveles: [1, 2, 3, 4, 5, 6, 7, 8, 9] },
  { id: 'gestion-talento', nombre: 'Gestión de Talento Humano', semestre: 10, fila: 2, sct: 5, requisitos: [] },
  { id: 'gestion-carrera', nombre: 'Gestión de Carrera y Desarrollo Profesional', semestre: 10, fila: 3, sct: 4, requisitos: [] },
  { id: 'electivo-prof-3', nombre: 'Electivo de Profundización III', semestre: 10, fila: 4, sct: 4, alternativa: 'B', requisitos: [] },
  { id: 'electivo-prof-4', nombre: 'Electivo de Profundización IV', semestre: 10, fila: 5, sct: 4, alternativa: 'B', requisitos: [] },
];
