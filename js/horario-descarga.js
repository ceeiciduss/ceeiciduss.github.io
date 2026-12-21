// Exportación local. El mismo modelo alimenta la grilla, las dos hojas y el PDF.
import { dias, semana, tipos, revisar, bloqueTexto, nrcTexto, diasVisibles, finModulo, minutos } from './horario.js';
import { textoCreditos } from './horario-creditos.js';
// Logo del CEE (JPEG 132×132 sobre blanco) para la cabecera del PDF; va incrustado para que también funcione sin conexión.
const LOGO = atob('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');

const tituloHorario = 'Mi horario  |  Industrial USS Concepción  |  202710';
const advertencia = 'Proyección del 1.er semestre de 2027. Confirma horarios, cupos y combinaciones de NRC en la USS.';
const fecha = 'Inscripción regular ICID · 22 dic 2026 · 11:00 a 11:45';
const etiqueta = s => s.nombre + '\n' + s.tipo + ' · ' + nrcTexto(s) + (s.docentes.length ? '\n' + s.docentes.join(', ') : '');
// Entre módulos seguidos va la pausa de 10 min; si hay módulos sin clases entremedio, se marca el tiempo libre.
// Las filas de pausa llevan `pausa = true` para dibujarlas como una franja delgada en el PDF.
function conPausas(filas, columnas) {
  const salida = [];
  filas.forEach(([hora, ...celdas], i) => {
    if (i) {
      const fin = finModulo(filas[i-1][0]);
      const libre = minutos(hora) - minutos(fin);
      if (libre > 0) {
        const franja = [fin + '–' + hora, libre === 10 ? 'Pausa de 10 min' : 'Libre de ' + fin + ' a ' + hora,
          ...Array(columnas - 1).fill('')];
        franja.pausa = true;
        salida.push(franja);
      }
    }
    salida.push([hora + '\na ' + finModulo(hora), ...celdas]);
  });
  return salida;
}
// `creditos` = resultado de creditosPlan(): agrega la columna SCT (una vez por ramo) y el total.
function tablas(plan, creditos = null) {
  const avisos = [...(creditos ? textoCreditos(creditos) : []), ...revisar(plan).avisos];
  const vistos = new Set();
  const sct = s => {
    if (vistos.has(s.codigo)) return 'Incl.';
    vistos.add(s.codigo);
    return creditos?.porCodigo.has(s.codigo) ? String(creditos.porCodigo.get(s.codigo)) : 'Por confirmar';
  };
  return {
    dias: dias.slice(0, diasVisibles(plan)),
    grilla: conPausas(semana(plan).map(f => [f.hora, ...f.celdas.slice(0, diasVisibles(plan)).map(celda =>
      celda.map(({s,fin}) => etiqueta(s) + '\nHasta ' + fin).join('\n'))]), diasVisibles(plan)),
    lista: plan.map(s => [s.nombre, tipos[s.tipo], s.seccion, s.cupo === 'pendiente' ? 'Por publicar' : s.nrc, s.bloques.map(bloqueTexto).join('\n'), s.docentes.join('\n') || 'Por confirmar', sct(s)])
      .concat(creditos ? [['Total del semestre', '', '', '', '', 'Máximo ' + creditos.tope + ' SCT', creditos.total + ' SCT']] : []),
    avisos
  };
}

// PDF con texto seleccionable en Windows-1252 y paginación por fila completa.
export function pdfHorario(plan, creditos = null) {
  const {grilla, lista, avisos, dias: vistos} = tablas(plan, creditos);
  const objetos = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
    '<< /Type /XObject /Subtype /Image /Width 132 /Height 132 /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
      LOGO.length + ' >>\nstream\n' + LOGO + '\nendstream'];
  const paginas = [];
  const azul = '0.05 0.24 0.59', tinta = '0.06 0.14 0.31', blanco = '1 1 1';
  let contenido = '', y;
  function texto(x, top, s, tam=10, color=tinta, negrita=false) {
    const limpio = s.replaceAll('–','-').replace(/[\\()]/g,'\\$&');
    contenido += 'BT /F' + (negrita ? 2 : 1) + ' ' + tam + ' Tf ' + color + ' rg ' +
      x + ' ' + (595-top) + ' Td (' + limpio + ') Tj ET\n';
  }
  function rect(x,top,w,h,color) {
    contenido += color + ' rg ' + x + ' ' + (595-top-h) + ' ' + w + ' ' + h + ' re f\n';
  }
  function cerrar() {
    texto(25,575,advertencia,9);
    texto(770,575,'Pág. ' + (paginas.length+1),9);
    const id = objetos.push('<< /Length ' + contenido.length + ' >>\nstream\n' + contenido + 'endstream');
    paginas.push(objetos.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> /XObject << /Logo 5 0 R >> >> /Contents ' + id + ' 0 R >>'));
    contenido = '';
  }
  function iniciar() {
    rect(0,0,842,60,azul);
    rect(20,7,46,46,blanco);
    contenido += 'q 44 0 0 44 21 ' + (595-52) + ' cm /Logo Do Q\n';
    texto(78,37,tituloHorario,17,blanco,true);
    texto(530,35,fecha,10,blanco);
    y = 78;
  }
  function distribuir(valores,anchos) {
    return valores.map((s,i) => {
      const n = Math.floor((anchos[i]-12)/5.6);
      return s.split('\n').flatMap(frase => {
        const trozos = [''];
        for (const palabra of frase.split(' ')) {
          if ((trozos.at(-1)+' '+palabra).length > n) trozos.push(palabra);
          else trozos[trozos.length-1] = (trozos.at(-1)+' '+palabra).trim();
        }
        return trozos;
      });
    });
  }
  const altura = lineas => 12 + Math.max(...lineas.map(c => c.length))*11;
  function fila(valores,anchos,titulo=false) {
    const lineas = distribuir(valores,anchos);
    const h = altura(lineas);
    if (y+h > 554) { cerrar(); iniciar(); if (!titulo) fila(cabecera,anchos,true); }
    let x = 25;
    lineas.forEach((col,i) => {
      const color = titulo ? tinta : i === 0 ? '0.83 0.9 1' : !valores[i] ? '0.97 0.98 0.99' :
        valores[i].includes('LAB ·') ? '1 0.94 0.74' : '0.88 0.95 0.97';
      rect(x,y,anchos[i]-1,h-1,color);
      col.forEach((l,j) => texto(x+6,y+14+j*11,l,9.5,titulo ? blanco : tinta,titulo || i===0));
      x += anchos[i];
    });
    y += h;
  }
  iniciar();
  let cabecera = ['Módulo', ...vistos];
  const anchos = [57, ...vistos.map(() => vistos.length > 5 ? 122 : 147)];
  fila(cabecera,anchos,true);
  for (const bloque of grilla) {
    if (!bloque.pausa) { fila(bloque,anchos); continue; }
    if (y+14 > 554) continue;  // una pausa nunca abre una página nueva
    const total = anchos.reduce((a,b) => a+b, 0);
    rect(25,y,total-1,13,'0.91 0.94 0.97');
    texto(31,y+10,bloque[0],7.5,'0.28 0.35 0.49');
    texto(25+anchos[0]+6,y+10,bloque[1],7.5,'0.28 0.35 0.49');
    y += 14;
  }
  y += 16;
  cabecera = ['Asignatura','Componente','Sección','NRC','Bloques','Docente','SCT'];
  const columnas = [180,80,64,58,190,158,62];
  // Si la lista completa cabe en la página siguiente, evita partirla entre dos páginas.
  const altoLista = [cabecera,...lista].reduce((alto,f) => alto + altura(distribuir(f,columnas)),0);
  if (y + 80 > 554 || (altoLista <= 476 && y + altoLista > 554)) { cerrar(); iniciar(); }
  fila(cabecera,columnas,true);
  for (const s of lista) fila(s,columnas);
  y += 12;
  for (const aviso of avisos) {
    if (y+20>554) { cerrar(); iniciar(); }
    texto(25,y+10,aviso,10,'0.5 0.1 0.18',true);
    y+=17;
  }
  cerrar();
  objetos[0] = '<< /Type /Catalog /Pages 2 0 R >>';
  objetos[1] = '<< /Type /Pages /Count ' + paginas.length + ' /Kids [' + paginas.map(i => i+' 0 R').join(' ') + '] >>';
  let pdf = '%PDF-1.4\n';
  const refs = ['0000000000 65535 f \n'];
  objetos.forEach((obj,i) => {
    refs.push(String(pdf.length).padStart(10,'0')+' 00000 n \n');
    pdf += (i+1)+' 0 obj\n'+obj+'\nendobj\n';
  });
  const pos = pdf.length;
  pdf += 'xref\n0 '+refs.length+'\n'+refs.join('')+'trailer\n<< /Size '+refs.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n';
  return new Blob([Uint8Array.from(pdf,c => c.charCodeAt(0))],{type:'application/pdf'});
}

// Contenedor ZIP sin compresión para el conjunto pequeño de archivos XML de Excel.
function paquete(archivos) {
  const utf = new TextEncoder();
  const u16 = n => [n&255,n>>>8&255];
  const u32 = n => [...u16(n),...u16(n>>>16)];
  const central = [], partes = [];
  let pos = 0;
  for (const [ruta,xml] of Object.entries(archivos)) {
    const nombre = utf.encode(ruta), datos = utf.encode(xml);
    let crc = -1;
    for (const byte of datos) {
      crc ^= byte;
      for (let i=0; i<8; i++) crc = (crc>>>1) ^ (crc&1 ? 0xedb88320 : 0);
    }
    const comun = [...u16(20),0,0,0,0,0,0,33,0,...u32(~crc),...u32(datos.length),...u32(datos.length),...u16(nombre.length),0,0];
    const local = new Uint8Array([80,75,3,4,...comun,...nombre]);
    partes.push(local,datos);
    central.push(80,75,1,2,20,0,...comun,...Array(10).fill(0),...u32(pos),...nombre);
    pos += local.length + datos.length;
  }
  const n = Object.keys(archivos).length;
  partes.push(new Uint8Array(central),new Uint8Array([80,75,5,6,0,0,0,0,...u16(n),...u16(n),...u32(central.length),...u32(pos),0,0]));
  return new Blob(partes,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}

const ns = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const rel = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const pkg = 'http://schemas.openxmlformats.org/package/2006/';
const escapar = s => s.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
function hoja(filas, anchos) {
  const columnas = anchos.map((w,i) => '<col min="'+(i+1)+'" max="'+(i+1)+'" width="'+w+'" customWidth="1"/>').join('');
  let xml = '<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>'+columnas+'</cols><sheetData>';
  filas.forEach((fila,i) => {
    const alto = Math.max(26,...fila.map((s,j) => 8+17*s.split('\n').reduce((n,l) => n+Math.max(1, Math.ceil(l.length/(anchos[j]-4))),0)));
    xml+='<row r="'+(i+1)+'" ht="'+alto+'" customHeight="1">';
    fila.forEach((s,j) => {
      const estilo = !i ? 1 : j===0 ? 2 : s.includes('LAB ·') ? 3 : 0;
      xml+='<c r="'+String.fromCharCode(65+j)+(i+1)+'" t="inlineStr" s="'+estilo+'"><is><t>'+escapar(s)+'</t></is></c>';
    });
    xml+='</row>';
  });
  return xml+'</sheetData><pageSetup orientation="landscape" fitToWidth="1"/></worksheet>';
}
export function excelHorario(plan, creditos = null) {
  const {grilla, lista, avisos, dias: vistos} = tablas(plan, creditos);
  const archivos = {};
  const hojas = ['Semana','Mis NRC','Avisos'];
  const elementos = ['workbook','styles',...hojas.map((_,i) => 'worksheets/sheet'+(i+1))];
  const tiposXml = ['sheet.main','styles','worksheet','worksheet','worksheet'];
  archivos['[Content_Types].xml']='<Types xmlns="'+pkg+'content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>'+
    elementos.map((s,i) => '<Override PartName="/xl/'+s+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.'+tiposXml[i]+'+xml"/>').join('')+'</Types>';
  const vinculos = pares => '<Relationships xmlns="'+pkg+'relationships">'+pares.map(([tipo,dest],i) => '<Relationship Id="rId'+(i+1)+'" Type="'+rel+'/'+tipo+'" Target="'+dest+'.xml"/>').join('')+'</Relationships>';
  archivos['_rels/.rels']=vinculos([['officeDocument','xl/workbook']]);
  archivos['xl/workbook.xml']='<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+hojas.map((s,i) => '<sheet name="'+s+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets></workbook>';
  archivos['xl/_rels/workbook.xml.rels']=vinculos([...elementos.slice(2).map(s => ['worksheet',s]),['styles','styles']]);
  archivos['xl/styles.xml']='<styleSheet xmlns="'+ns+'"><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="12"/><name val="Calibri"/></font></fonts><fills count="5"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill>'+
    ['0C3F9B','D7E8FD','FFECB8'].map(c => '<fill><patternFill patternType="solid"><fgColor rgb="FF'+c+'"/></patternFill></fill>').join('')+
    '</fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="4">'+
    [0,2,3,4].map(n => '<xf numFmtId="0" fontId="'+(n===2?1:0)+'" fillId="'+n+'" borderId="0" xfId="0" applyAlignment="1" applyFill="1" applyFont="1"><alignment vertical="center" horizontal="center" wrapText="1"/></xf>').join('')+
    '</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>';
  archivos['xl/worksheets/sheet1.xml']=hoja([['Módulo',...vistos],...grilla],[12,...vistos.map(() => 34)]);
  archivos['xl/worksheets/sheet2.xml']=hoja([['Ramo','Componente','Sección','NRC','Bloques','Docente','SCT'],...lista],[39,20,14,13,37,38,14]);
  archivos['xl/worksheets/sheet3.xml']=hoja([[tituloHorario],[fecha],[advertencia],...avisos.map(a => [a])],[110]);
  return paquete(archivos);
}
export function descargarHorario(plan, formato, creditos = null) {
  if (!plan.length) return;
  const archivo = formato === 'pdf' ? pdfHorario(plan, creditos) : excelHorario(plan, creditos);
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = 'Mi horario ICID 202710.' + formato;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60000);
}
