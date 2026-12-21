// Exportación local. El mismo modelo alimenta la grilla, las dos hojas y el PDF.
import { dias, semana, tipos, revisar, bloqueTexto, reserva, nrcTexto, diasVisibles } from './horario.js';

const tituloHorario = 'Mi horario  |  Industrial USS Concepción  |  202710';
const advertencia = 'Proyección del 1.er semestre de 2027. Confirma horarios, cupos y combinaciones de NRC en la USS.';
const fecha = 'Inscripción regular ICID · 22 dic 2026 · 11:00 a 11:45';
const etiqueta = s => s.nombre + '\n' + s.tipo + ' · ' + nrcTexto(s);
function tablas(plan) {
  const {avisos} = revisar(plan);
  return {
    dias: dias.slice(0, diasVisibles(plan)),
    grilla: semana(plan).map(f => [f.hora, ...f.celdas.slice(0, diasVisibles(plan)).map(celda =>
      celda.map(({s,fin}) => etiqueta(s) + '\nHasta ' + fin).join('\n'))]),
    lista: plan.map(s => [s.nombre, tipos[s.tipo], s.seccion, s.cupo === 'pendiente' ? 'Por publicar' : s.nrc, s.bloques.map(bloqueTexto).join('\n'), s.docentes.join('\n') || 'Por confirmar']),
    avisos
  };
}

// PDF con texto seleccionable en Windows-1252 y paginación por fila completa.
export function pdfHorario(plan) {
  const {grilla, lista, avisos, dias: vistos} = tablas(plan);
  const objetos = ['', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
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
    paginas.push(objetos.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 842 595] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + id + ' 0 R >>'));
    contenido = '';
  }
  function iniciar() {
    rect(0,0,842,60,azul);
    texto(25,37,tituloHorario,17,blanco,true);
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
  let cabecera = ['Inicio', ...vistos];
  const anchos = [57, ...vistos.map(() => vistos.length > 5 ? 122 : 147)];
  fila(cabecera,anchos,true);
  for (const bloque of grilla) fila(bloque,anchos);
  y += 16;
  cabecera = ['Asignatura','Componente','Sección','NRC','Bloques','Docente'];
  const columnas = [192,97,61,66,212,164];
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
export function excelHorario(plan) {
  const {grilla, lista, avisos, dias: vistos} = tablas(plan);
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
  archivos['xl/worksheets/sheet1.xml']=hoja([['Inicio',...vistos],...grilla],[12,...vistos.map(() => 34)]);
  archivos['xl/worksheets/sheet2.xml']=hoja([['Ramo','Componente','Sección','NRC','Bloques','Docente'],...lista],[39,20,14,13,37,38]);
  archivos['xl/worksheets/sheet3.xml']=hoja([[tituloHorario],[fecha],[advertencia],...avisos.map(a => [a])],[110]);
  return paquete(archivos);
}
export function descargarHorario(plan, formato) {
  if (!plan.length) return;
  const archivo = formato === 'pdf' ? pdfHorario(plan) : excelHorario(plan);
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(archivo);
  enlace.download = 'Mi horario ICID 202710.' + formato;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 60000);
}
