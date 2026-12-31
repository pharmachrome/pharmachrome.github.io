import {preparePDFScene} from './graph-print.js';
import { escapeHtml } from './site-content.js';
import { PAPER } from './graph-model.js';
const n=value=>Number(value.toFixed(8)).toString();
const color=hex=>[1,3,5].map(i=>n(parseInt(hex.slice(i,i+2),16)/255)).join(' ');
const pathSVG=lines=>lines.map(([a,b,c,d])=>`M${n(a)} ${n(b)}L${n(c)} ${n(d)}`).join(' ');
export function graphSVG(scene,{preview=false,fullPage=false}={}) {
  const {paper,groups,polylines,circles}=scene;
  const crop=preview&&!fullPage;
  const lines=crop?scene.lines.slice(0,scene.previewLineCount):scene.lines;
  const texts=crop?scene.texts.slice(0,scene.previewTextCount):scene.texts;
  const shapes=scene.shapes||[];
  // Both views and downloads retain the same millimetre geometry and strokes.
  const view=crop?scene.preview:{x:0,y:0,width:paper.width,height:paper.height};
  const sizing=preview?`class="graph-screen-svg" width="${n(view.width)}" height="${n(view.height)}"`:`width="${paper.width}mm" height="${paper.height}mm"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" ${sizing} viewBox="${n(view.x)} ${n(view.y)} ${n(view.width)} ${n(view.height)}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${escapeHtml(scene.title)}: ${scene.pointCount} ${scene.type&&scene.type!=='linear'?'observations plotted':'plotted coordinates on metric graph paper'}"><title>${escapeHtml(scene.title)}</title><rect width="${paper.width}" height="${paper.height}" fill="white"/>${groups.map(g=>`<path d="${pathSVG(g.lines)}" fill="none" stroke="${g.color}" stroke-width="${g.width}"/>`).join('')}${shapes.map(s=>`<path d="${s.commands.map(c=>c[0]+c.slice(1).map(n).join(' ')).join(' ')}" fill="${s.fill||'none'}" stroke="${s.stroke||'none'}" stroke-width="${n(s.width)}"/>`).join('')}${lines.map(l=>`<path d="${pathSVG([l.coords])}" fill="none" stroke="${l.color}" stroke-width="${l.width}"/>`).join('')}${polylines.map(p=>`<polyline points="${p.points.map(pt=>n(pt.x)+','+n(pt.y)).join(' ')}" fill="none" stroke="${p.color}" stroke-width="${p.width}" stroke-linejoin="round"/>`).join('')}${circles.map(c=>`<circle cx="${n(c.x)}" cy="${n(c.y)}" r="${c.r}" fill="${c.fill}" stroke="${c.stroke}" stroke-width="${c.width}"/>`).join('')}${texts.map(t=>`<text x="${n(t.x)}" y="${n(t.y)}" text-anchor="${t.anchor}" font-family="Arial, Helvetica, sans-serif" font-size="${n(t.size)}" font-weight="${t.bold?'bold':'normal'}" fill="${t.color}"${t.angle?` transform="rotate(${t.angle} ${n(t.x)} ${n(t.y)})"`:''}>${escapeHtml(t.str)}</text>`).join('')}</svg>`;
}

// Standard Helvetica WinAnsi code points. Convert the common Greek mu to
// the equivalent micro sign; anything outside WinAnsi uses a small high
// resolution image for that label only. The entire grid remains vector.
const EXTRA=new Map(Object.entries({'€':128,'‚':130,'ƒ':131,'„':132,'…':133,'†':134,'‡':135,'ˆ':136,'‰':137,'Š':138,'‹':139,'Œ':140,'Ž':142,'‘':145,'’':146,'“':147,'”':148,'•':149,'–':150,'—':151,'˜':152,'™':153,'š':154,'›':155,'œ':156,'ž':158,'Ÿ':159,'μ':181,'−':45}));
export function winAnsi(text) {
  const bytes=[];
  for(const c of text){
    const code=c.codePointAt(0);
    if(EXTRA.has(c))bytes.push(EXTRA.get(c));
    else if(code>=32&&code<=126||code>=160&&code<=255)bytes.push(code);
    else return null;
  }
  return bytes.map(v=>v.toString(16).padStart(2,'0')).join('');
}
// Widths of standard Helvetica ASCII glyphs (per 1000 units); uncommon
// Latin symbols have a conservative fallback. Used only for text alignment.
const WIDTHS=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
function widthOf(s,size,bold=false){
  return Array.from(s).reduce((sum,c)=>sum+(WIDTHS[c.charCodeAt(0)-32]||600),0)/1000*size*(bold?1.035:1);
}
const UNIT=72/25.4;
function asPath(lines) {
  return lines.map(([x,y,x2,y2])=>`${n(x)} ${n(y)} m ${n(x2)} ${n(y2)} l`).join('\n');
}
function transform(t) {
  const ang=t.angle*Math.PI/180,cos=n(Math.cos(ang)),sin=n(Math.sin(ang));
  return `${cos} ${sin} ${n(-Math.sin(ang))} ${cos} ${n(t.x)} ${n(t.y)} cm\n`;
}
async function rasterLabel(t) {
  if(typeof document==='undefined')throw Error('Non-Latin labels require a browser with canvas support; use the SVG download instead.');
  const density=18, font=`${t.bold?'bold':'normal'} ${t.size*density}px Arial, sans-serif`;
  const canvas=document.createElement('canvas'),m=canvas.getContext('2d');
  if(!m)throw Error('Could not render the label. Download SVG instead.');
  m.font=font;
  const metrics=m.measureText(t.str),space=3;
  const left=Math.max(0,metrics.actualBoundingBoxLeft||0), ascent=metrics.actualBoundingBoxAscent||t.size*density,descent=metrics.actualBoundingBoxDescent||t.size*density*.3;
  canvas.width=Math.max(1,Math.ceil(Math.max(metrics.width,metrics.actualBoundingBoxRight||0)+left+space*2));
  canvas.height=Math.max(1,Math.ceil(ascent+descent+space*2));
  const ctx=canvas.getContext('2d');ctx.fillStyle='#fff';ctx.fillRect(0,0,canvas.width,canvas.height);
  ctx.fillStyle=t.color;ctx.font=font;ctx.textBaseline='alphabetic';ctx.fillText(t.str,left+space,space+ascent);
  const blob=await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(Error('Could not render a PDF label.')),'image/jpeg',.97));
  const align=t.anchor==='middle'?-metrics.width/2:t.anchor==='end'?-metrics.width:0;
  return {width:canvas.width,height:canvas.height,bytes:new Uint8Array(await blob.arrayBuffer()),x:(align-left-space)/density,y:-(space+ascent)/density,w:canvas.width/density,h:canvas.height/density};
}
export async function graphPDF(scene,{layout='metric'}={}) {
  scene=preparePDFScene(scene,layout);
  // Set the A4 media box in exact points and apply one mm-to-pt transform.
  // All paths remain native PDF paths at measured physical coordinates.
  const scale=n(UNIT), pageW=n(PAPER.width*UNIT),pageH=n(PAPER.height*UNIT);
  let content=`q\n${scale} 0 0 -${scale} 0 ${pageH} cm\n0 J 0 j\n`;
  for(const g of scene.groups)content+=`${color(g.color)} RG ${n(g.width)} w\n${asPath(g.lines)}\nS\n`;
  for(const shape of scene.shapes||[]) {
    if(shape.fill)content+=color(shape.fill)+' rg\n';
    if(shape.stroke)content+=color(shape.stroke)+' RG '+n(shape.width)+' w\n';
    for(const cmd of shape.commands) {
      if(cmd[0]==='Z')content+='h\n';
      else content+=cmd.slice(1).map(n).join(' ')+' '+({M:'m',L:'l',C:'c'}[cmd[0]])+'\n';
    }
    content+=(shape.fill&&shape.stroke?'B':shape.fill?'f':'S')+'\n';
  }
  for(const l of scene.lines)content+=`${color(l.color)} RG ${n(l.width)} w\n${asPath([l.coords])}\nS\n`;
  for(const p of scene.polylines) {
    const coords=p.points.map((pt,i)=>`${n(pt.x)} ${n(pt.y)} ${i===0?'m':'l'}`).join('\n');
    content+=`${color(p.color)} RG ${n(p.width)} w 1 j\n${coords}\nS\n`;
  }
  // Bezier approximation of each accurately positioned observation marker.
  for(const c of scene.circles){
    const {x,y,r}=c,k=r*.5522847498;
    content+=`${color(c.fill)} rg ${color(c.stroke)} RG ${c.width} w\n${n(x+r)} ${n(y)} m\n${n(x+r)} ${n(y+k)} ${n(x+k)} ${n(y+r)} ${n(x)} ${n(y+r)} c\n${n(x-k)} ${n(y+r)} ${n(x-r)} ${n(y+k)} ${n(x-r)} ${n(y)} c\n${n(x-r)} ${n(y-k)} ${n(x-k)} ${n(y-r)} ${n(x)} ${n(y-r)} c\n${n(x+k)} ${n(y-r)} ${n(x+r)} ${n(y-k)} ${n(x+r)} ${n(y)} c\nh B\n`;
  }
  const images=[];
  for(const t of scene.texts) {
    const hex=winAnsi(t.str);
    if(hex===null) {
      const img=await rasterLabel(t);
      const id=images.length;images.push(img);
      content+=`q\n${transform(t)}${n(img.w)} 0 0 -${n(img.h)} ${n(img.x)} ${n(img.y+img.h)} cm\n/I${id} Do\nQ\n`;
    } else {
      const width=widthOf(t.str,t.size,t.bold),offset=t.anchor==='middle'?-width/2:t.anchor==='end'?-width:0;
      content+=`q\n${transform(t)}${color(t.color)} rg\nBT /${t.bold?'F2':'F1'} ${n(t.size)} Tf 1 0 0 -1 ${n(offset)} 0 Tm <${hex}> Tj ET\nQ\n`;
    }
  }
  content+='Q\n';
  const enc=new TextEncoder(),chunks=[],offsets=[0];let size=0;
  const push=d=>{const bytes=typeof d==='string'?enc.encode(d):d;chunks.push(bytes);size+=bytes.length;};
  function object(i,a,b=null,c=''){offsets[i]=size;push(i+' 0 obj\n'+a);if(b)push(b);if(c)push(c);push('\nendobj\n');}
  push('%PDF-1.4\n%Pharmachrome vector graph\n');
  object(1,'<< /Type /Catalog /Pages 2 0 R /ViewerPreferences << /PrintScaling /None >> >>');
  object(2,'<< /Type /Pages /Count 1 /Kids [3 0 R] >>');
  const xObjects=images.length?' /XObject << '+images.map((_,i)=>'/I'+i+' '+(7+i)+' 0 R').join(' ')+' >>':'';
  object(3,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /Font << /F1 5 0 R /F2 6 0 R >>${xObjects} >> /Contents 4 0 R >>`);
  object(4,`<< /Length ${enc.encode(content).length} >>\nstream\n`+content+'endstream');
  object(5,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
  object(6,'<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
  images.forEach((img,i)=>object(7+i,`<< /Type /XObject /Subtype /Image /Width ${img.width} /Height ${img.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${img.bytes.length} >>\nstream\n`,img.bytes,'\nendstream'));
  const xref=size;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`);
  for(let i=1;i<offsets.length;i++)push(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`);
  return new Blob(chunks,{type:'application/pdf'});
}
