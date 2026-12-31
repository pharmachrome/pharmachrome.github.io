// Standalone client-side A4 PDF export. Canvas is used to render readable
// Unicode text with available browser fonts. No remote PDF service or library.
import { FIELDS } from './drug-sheet-model.js';

export const PAGE = Object.freeze({ width:595.28, height:841.89 });
const M = 38, INNER = PAGE.width - 2 * M, GAP = 11, HALF = (INNER-GAP)/2;
const FONT_SIZE = 10.6, LINE_HEIGHT = 14, LABEL_INSET = 25, BOTTOM_INSET = 9;
const SCALE = 3; // about 216 dpi on A4
const slots = [
  { id:'drug-class', x:M+HALF+GAP, y:38, w:HALF, h:58 },
  { id:'generic-name', x:M, y:116, w:HALF, h:58 },
  { id:'brand-name', x:M+HALF+GAP, y:116, w:HALF, h:58 },
  { id:'dosage', x:M, y:185, w:INNER, h:118 },
  { id:'method', x:M, y:314, w:HALF, h:129 },
  { id:'adverse', x:M+HALF+GAP, y:314, w:HALF, h:129 },
  { id:'contra', x:M, y:454, w:HALF, h:129 },
  { id:'interactions', x:M+HALF+GAP, y:454, w:HALF, h:129 },
  { id:'education', x:M, y:594, w:HALF, h:184 },
  { id:'notes', x:M+HALF+GAP, y:594, w:HALF, h:184 }
];
const labels = Object.fromEntries(FIELDS.map(f=>[f.id,f.label]));
function clusters(text) {
  if (typeof Intl.Segmenter === 'function') return Array.from(new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(text), p=>p.segment);
  return Array.from(text);
}
// Wrap text using the exact same font metrics as rendering. Break long URLs
// or unspaced text at grapheme boundaries; preserve explicit newlines.
export function wrapText(text, width, measure) {
  if (!text) return [];
  const lines = [];
  for (const paragraph of String(text).replace(/\r\n?/g,'\n').split('\n')) {
    if (!paragraph) { lines.push(''); continue; }
    let line = '';
    let words = paragraph.match(/\S+\s*|\s+/gu) || [];
    for (const word of words) {
      if (measure(line + word) <= width) { line += word; continue; }
      if (line.trim()) { lines.push(line.trimEnd()); line = ''; }
      if (measure(word) <= width) { line = word.trimStart(); continue; }
      for (const char of clusters(word)) {
        if (line && measure(line + char) > width) { lines.push(line.trimEnd()); line = ''; }
        line += char;
      }
    }
    if (line || !words.length) lines.push(line.trimEnd());
  }
  return lines;
}
export function planSheetPages(drug, measure) {
  const pending = Object.fromEntries(slots.map(s=>[s.id,wrapText(drug[s.id] || '',s.w-18,measure)]));
  const capacity = h => Math.max(1,Math.floor((h-LABEL_INSET-BOTTOM_INSET)/LINE_HEIGHT)+1);
  // The first page has the familiar fixed A4 form, even when completely blank.
  const first = slots.map(s=>({...s,label:labels[s.id],lines:pending[s.id].splice(0,capacity(s.h))}));
  const result = [first];
  // Overflow pages use the available paper efficiently, grouping only the
  // fields with remaining text into full-width continuation boxes.
  while (slots.some(s=>pending[s.id].length)) {
    let y=116; const boxes=[];
    for (const s of slots) {
      const remaining=pending[s.id];
      if (!remaining.length) continue;
      const available=778-y;
      if (available < LABEL_INSET+BOTTOM_INSET+LINE_HEIGHT) break;
      const lines=remaining.splice(0,capacity(available));
      const h=Math.max(46,LABEL_INSET+BOTTOM_INSET+(lines.length-1)*LINE_HEIGHT);
      boxes.push({id:s.id,x:M,y,w:INNER,h,label:labels[s.id]+' (continued)',lines});
      y+=h+GAP;
    }
    if (!boxes.length) throw Error('Unable to fit drug sheet continuation.');
    result.push(boxes);
  }
  return result;
}
function makeCanvas() {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(PAGE.width * SCALE);
  canvas.height = Math.round(PAGE.height * SCALE);
  const ctx = canvas.getContext('2d',{alpha:false});
  if (!ctx) throw Error('This browser cannot render PDF pages.');
  ctx.scale(canvas.width/PAGE.width,canvas.height/PAGE.height);
  ctx.textBaseline = 'alphabetic';
  return {canvas,ctx};
}
function font(ctx, size=FONT_SIZE, bold=false) {
  ctx.font = (bold?'600 ':'400 ') + size + 'px Arial, "Noto Sans", sans-serif';
}
function drawBox(ctx, box) {
  const {x,y,w,h,label,lines} = box;
  ctx.strokeStyle = '#5B5549';
  ctx.lineWidth=.75;
  ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#1B2A4A';
  font(ctx,8.8,true);
  ctx.fillText(label.toUpperCase(),x+9,y+13.5);
  font(ctx);
  for(let i=0;i<lines.length;i++) ctx.fillText(lines[i],x+9,y+LABEL_INSET+i*LINE_HEIGHT);
}
function drawPage(ctx, boxes, drug, pageNo, count) {
  ctx.fillStyle='#FFFFFF'; ctx.fillRect(0,0,PAGE.width,PAGE.height);
  ctx.fillStyle='#B8935A'; ctx.fillRect(0,0,PAGE.width,9);
  ctx.fillStyle='#1B2A4A';
  font(ctx,10,true);ctx.fillText('PHARMACHROME',M,35);
  ctx.font='600 24px Georgia, serif';ctx.fillText('Pharmacology',M,65);
  font(ctx,10);ctx.fillText(pageNo===0?'Drug study sheet':`Drug study sheet · continued ${pageNo+1}/${count}`,M,83);
  ctx.strokeStyle='#B8935A';ctx.lineWidth=1.2;ctx.beginPath();ctx.moveTo(M,106);ctx.lineTo(PAGE.width-M,106);ctx.stroke();
  if (pageNo > 0) {
    font(ctx);
    const context = wrapText(drug['generic-name']||'', HALF-18, t=>ctx.measureText(t).width);
    const firstTwo = context.slice(0,2);
    if (context.length>2) {
      let last=firstTwo[1];
      while (last && ctx.measureText(last+'…').width>HALF-18) last=Array.from(last).slice(0,-1).join('');
      firstTwo[1]=last+'…';
    }
    drawBox(ctx,{x:M+HALF+GAP,y:38,w:HALF,h:58,label:'Generic name',lines:firstTwo});
  }
  boxes.forEach(b=>drawBox(ctx,b));
  font(ctx,7.5);ctx.fillStyle='#5C6659';
  ctx.fillText('Educational study notes • Verify drug information independently.',M,815);
  ctx.textAlign='right'; ctx.fillText(`${pageNo+1} / ${count}`,PAGE.width-M,815); ctx.textAlign='left';
}
async function canvasJpeg(canvas) {
  const blob = await new Promise((resolve,reject) => {
    try { canvas.toBlob(b=>b?resolve(b):reject(Error('Page image could not be generated.')),'image/jpeg',0.94); }
    catch(e){reject(e);}
  });
  return { width:canvas.width, height:canvas.height, bytes:new Uint8Array(await blob.arrayBuffer()) };
}

// Embed each JPEG as an A4 image XObject. The byte offsets in the xref
// table are computed from encoded bytes rather than JS character lengths.
export function makePdf(images) {
  if (!images.length) throw Error('No PDF pages to export.');
  const enc = new TextEncoder(), chunks=[], offsets=[0]; let size=0;
  function push(data) { const bytes=typeof data==='string'?enc.encode(data):data;chunks.push(bytes);size+=bytes.length; }
  function object(n, start, binary=null, end='') {
    offsets[n]=size; push(n+' 0 obj\n'+start);
    if(binary) push(binary);
    if(end) push(end);
    push('\nendobj\n');
  }
  push('%PDF-1.4\n%Pharmachrome\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  const refs=images.map((_,i)=>(3+i*3)+' 0 R').join(' ');
  object(2,`<< /Type /Pages /Count ${images.length} /Kids [${refs}] >>`);
  for(let i=0;i<images.length;i++) {
    const img=images[i], n=3+i*3;
    object(n,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE.width} ${PAGE.height}] /Resources << /XObject << /Im0 ${n+1} 0 R >> >> /Contents ${n+2} 0 R >>`);
    object(n+1,`<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`,img.bytes,'\nendstream');
    const content=`q\n${PAGE.width} 0 0 ${PAGE.height} 0 0 cm\n/Im0 Do\nQ\n`;
    object(n+2,`<< /Length ${enc.encode(content).length} >>\nstream\n`+content+'endstream');
  }
  const xref=size;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for(let i=1;i<offsets.length;i++) push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks,{type:'application/pdf'});
}
export async function generateDrugSheetPDF(sheets, progress=()=>{}) {
  if (!sheets.length) throw Error('Save at least one drug sheet first.');
  const {canvas,ctx}=makeCanvas();
  const images=[];
  for (let d=0;d<sheets.length;d++) {
    font(ctx);
    const pages=planSheetPages(sheets[d],t=>ctx.measureText(t).width);
    for(let i=0;i<pages.length;i++) {
      progress(d+1,sheets.length,i+1,pages.length);
      drawPage(ctx,pages[i],sheets[d],i,pages.length);
      images.push(await canvasJpeg(canvas));
    }
  }
  return makePdf(images);
}
