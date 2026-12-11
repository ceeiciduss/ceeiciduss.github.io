// ÚNICO archivo que se edita para conectar la página con el CEE.
// La página no guarda claves: todo lo de aquí es público.

export const CONFIG = {
  // URL CSV de cada pestaña de la planilla del CEE.
  // En Google Sheets: Archivo > Compartir > Publicar en la web > elegir la pestaña > "Valores separados por comas (.csv)" > Publicar.
  // Si una queda vacía, esa sección usa el archivo de docs/contenido/ con el mismo nombre.
  planilla: {
    eventos: '',
    avisos: '',
    convenios: '',
    directiva: '',
    propuestas: '',
    faq: '',
    actividades: '',
    recursos: '',
    material: '',
    clubes: '',
    mercado: '',
    practicas: '',
  },
  instagram: 'https://www.instagram.com/ceeiciduss/',
  // URL /exec del Apps Script de Instagram (pasos: CEEICID/Instagram - activar.md). Vacío = la sección no aparece.
  instagramPosts: 'https://script.google.com/macros/s/AKfycby9TSRnCpfdkwahH4-zNqLhR1pufl5OwghrgXWOHjiqQKaLsnc8h7bnHre_TvaQv4rE/exec',
  // Publicaciones que no deben salir en Actividades: el código que va en su enlace, instagram.com/p/CODIGO/ (ejemplo: ['DgN7nzVslUM']).
  instagramOcultar: [
    'DbweszeNbwh', 'DbweXm0t6rX', 'DbwdlZoNmnp', 'DbwZ7K1veeY', 'DbwUuNzPtq3', 'DbwjgPBjW0y', // clips de la bienvenida de agosto (queda el álbum y el video final)
    'Dbq8Fr-D1AI', // anuncio de la bienvenida
    'DbcEe3eDdA9', 'DbUXBwWjbxz', 'DbRw6GLDbOA', // guías de toma de ramos
    'DZocUH6tB42', 'DZbCYUjvdqo', // campaña y convenio de junio
  ],
  buzon: '', // enlace al Google Forms de sugerencias del CEE (por ejemplo https://forms.gle/...)
  // Contador de visitas: el código de la cuenta de GoatCounter del CEE (lo que va antes de .goatcounter.com). Vacío = no se cuenta nada.
  // Pasos: CEEICID/Estadisticas - activar.md.
  estadisticas: '',
  correo: 'listaceeicid@gmail.com', // correo de contacto del CEE (se muestra en el pie y en Tutorías); vacío = no se muestra
  // URL de la aplicación web del Apps Script de tutorías (termina en /exec). Pasos: CEEICID/Tutorias - activar.md.
  // Vacío = no se muestra el formulario (no se piden datos que no llegarían a nadie), solo cómo escribirle al CEE.
  tutorias: 'https://script.google.com/macros/s/AKfycbwZS66-psGUTX8XIZ1JJHNmQejN_NSwRZrMNwmRtLTe4cjSE1axQaNiFqpXLpllVBo/exec',
  // Panel de la directiva (panel.html): URL /exec del Apps Script del calendario y el ID de cliente de «Acceder con Google».
  // Los dos son públicos (no son claves). Vacíos = el panel dice que aún no está activado y el calendario usa solo el CSV.
  // Pasos: CEEICID/Calendario - activar.md.
  calendarioPanel: 'https://script.google.com/macros/s/AKfycbwABat0EuMBv3X8QhGSBkDWBNaTSSLKtQdeJ7jNpglj1SGuCdA6tlmcREz86WBznLSg/exec',
  googleClientId: '135057128257-jomaqrt4613liqrm7g495b25sddc9lr9.apps.googleusercontent.com',
};
