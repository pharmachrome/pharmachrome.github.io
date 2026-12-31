// PDF page layout is intentionally separate from the exact metric SVG scene.
// Data, ruling and ticks are mapped by one shared uniform scale;
// fonts, stroke widths and point symbols retain their physical sizes.
import {PAPER,INK} from './graph-model.js';

const textWidth=(text,size)=>[...String(text)].reduce((sum,c)=>sum+(/[ilI.,:; ]/.test(c)?.30:/[MW@]/.test(c)?.90:.63),0)*size;
function label(str,x,y,size=2.5,anchor='start',bold=false,maxWidth=188,angle=0){
 return {str:String(str),x,y,size:Math.min(size,maxWidth/(textWidth(str,1)||1)),anchor,bold,angle,color:INK};
}
const fmt=n=>String(Number(n.toPrecision(7)));
function scaleText(axes,plot){
 if(!axes)return '';
 const part=(a,len)=>fmt(len)+' mm = '+(a.log?(a.highExp-a.lowExp)+' log10 decade'+(a.highExp-a.lowExp===1?'':'s'):fmt(a.max-a.min)+' units');
 return [axes.x?'X: '+part(axes.x,plot.width):'',axes.y?'Y: '+part(axes.y,plot.height):''].filter(Boolean).join(' | ');
}
function header(source,extras,scaled){
 const info=source.pdfInfo;
 const texts=[label(source.title,105,14.8,4.3,'middle',true,188)];
 let y=20;
 for(const t of extras){
  texts.push(label(t.str,t.bold?105:11,y,Math.min(2.65,t.size),t.bold?'middle':'start',t.bold,188));y+=4;
 }
 if(info.note){
  const note=scaled&&info.note.startsWith('Base-10 logarithmic ruling')?'Base-10 logarithmic axes use logarithmically spaced divisions.':info.note;
  texts.push(label(note,11,y,2.35));y+=4;
 }
 // Reserve two compact rows for the printed scales and print instruction.
 const scaleY=y;
 if(source.axes)y+=4;
 const instructionY=y;
 return {texts,scaleY,instructionY,top:y+5};
}
function finishHeader(s,h,scaled,scientific){
 const scale=scaleText(s.axes,s.plot);
 if(scale)s.texts.push(label(scale,199,h.scaleY,2.55,'end'));
 const note=scientific?(scaled?'A4 • Proportionally enlarged ruling (not 1 mm metric paper) • Print Actual size (100%).':'A4 • Exact metric/logarithmic ruling • Print Actual size (100%).'):'A4 • Print Actual size (100%).';
 s.texts.push(label(note,199,h.instructionY,2.35,'end'));
 s.previewTextCount=s.texts.length;s.previewLineCount=s.lines.length;
 return s;
}
function yNumberWidth(source){
 return Math.max(2,...(source.ticks?.y||[]).map(t=>textWidth(t.label.str,t.label.size)));
}
function attachTitles(s,source,closeX,closeY){
 if(!source.axisTitles)return;
 const p=s.plot,b=p.y+p.height;
 const original=source.axisTitles;
 const yWidth=yNumberWidth(source);
 const yX=Math.max(13.5,p.x-2.5-yWidth-3.2);
 s.axisTitles={
  x:label(original.x.str,p.x+p.width/2,b+closeX,3.3,'middle',true,p.width),
  y:label(original.y.str,closeY??yX,p.y+p.height/2,3.3,'middle',true,p.height-8,-90)
 };
 s.texts.push(s.axisTitles.x,s.axisTitles.y);
}
// Every full centimetre must coincide with a labelled bold line on
// either linear axis. Both axes must use the SAME physical multiplier;
// log ruling is intentionally nonuniform and is checked separately.
function verifyMetricRuling(scene,factor){
 const p=scene.plot,b=p.y+p.height,major=scene.groups.filter(g=>g.tier==='major'||g.tier==='axis').flatMap(g=>g.lines);
 const near=(a,b)=>Math.abs(a-b)<1e-6;
 for(const dir of ['x','y']){
  if(scene.axes[dir].log)continue;
  const len=dir==='x'?p.width:p.height;
  const lines=major.filter(l=>dir==='x'?near(l[0],l[2]):near(l[1],l[3])).map(l=>dir==='x'?l[0]-p.x:b-l[1]).sort((a,b)=>a-b);
  const count=Math.floor(len/(10*factor)+1e-8)+1;
  if(lines.length!==count||lines.some((pos,i)=>!near(pos,i*10*factor)||!scene.ticks[dir].some(t=>near(t.pos,pos))))throw Error('The graph grid failed its square-ruling check. Please refresh and try again.');
 }
}
function scientificPDF(source,layout){
 const old=source.plot,info=source.pdfInfo;
 const tickLabels=new Set(Object.values(source.ticks||{}).flatMap(a=>a.map(t=>t.label)));
 const titles=new Set(Object.values(source.axisTitles||{}));
 const extras=source.texts.slice(1,info.textCount).filter(t=>!tickLabels.has(t)&&!titles.has(t));
 const scaled=layout==='fit',h=header(source,extras,scaled);
 const xAlternate=(source.ticks?.x||[]).some(t=>t.alternate);
 const titleOffset=xAlternate?13:9;
 const minLeft=Math.max(23,13.5+3.2+yNumberWidth(source)+2.5);
 const right=196, bottom=285.5-titleOffset;
 // Preserve the original physical scale by default. The optional fit
 // uses one common factor, so horizontal and vertical intervals cannot
 // stretch independently and the plot never changes its aspect ratio.
 const availableWidth=right-minLeft,availableHeight=bottom-h.top;
 const factor=scaled?Math.min(availableWidth/old.width,availableHeight/old.height):1;
 const width=old.width*factor,height=old.height*factor;
 const p={x:scaled?minLeft+(availableWidth-width)/2:Math.min(right-width,Math.max(minLeft,(PAPER.width-width)/2)),y:h.top,width,height};
 const sx=factor,sy=factor;
 const point=(x,y)=>({x:p.x+(x-old.x)*factor,y:p.y+(y-old.y)*factor});
 const coords=([x,y,x2,y2])=>{const a=point(x,y),b=point(x2,y2);return [a.x,a.y,b.x,b.y]};
 const marks=new Set(Object.values(source.ticks).flatMap(t=>t.map(v=>v.mark).filter(Boolean)));
 const s={...source,plot:p,pdfLayout:layout,calibration:null,preview:{x:0,y:0,width:PAPER.width,height:PAPER.height},
  groups:source.groups.map(g=>({...g,lines:g.lines.map(coords)})),
  lines:source.lines.slice(0,info.lineCount).filter(l=>!marks.has(l)).map(l=>({...l,coords:coords(l.coords)})),
  polylines:source.polylines.map(l=>({...l,points:l.points.map(v=>point(v.x,v.y))})),
  circles:source.circles.map(c=>({...c,...point(c.x,c.y)})),
  shapes:(source.shapes||[]).map(shape=>({...shape,commands:shape.commands.map(([cmd,...v])=>{
   const mapped=[];for(let i=0;i<v.length;i+=2){const pt=point(v[i],v[i+1]);mapped.push(pt.x,pt.y);}return [cmd,...mapped];
  })})),texts:[...h.texts],ticks:{}};
 const b=p.y+p.height,shared=source.classicInitial;
 let origin=null;
 for(const dir of ['x','y']){
  const vertical=dir==='y',factor=vertical?sy:sx;
  s.ticks[dir]=source.ticks[dir].map((t,i)=>{
   const pos=t.pos*factor;let text,mark=null;
   if(i===0&&shared){
    if(!origin){origin=label('0',p.x-3,b+4.5,2.65,'middle',false,8);s.texts.push(origin);}
    text=origin;
   }else if(vertical){
    const y=b-pos;text=label(t.label.str,p.x-2.5,y+(t.alternate?-3.2:.8),t.label.size,'end',false,14);
   }else{
    text=label(t.label.str,p.x+pos,b+(t.alternate?8.5:4.5),t.label.size,t.alternate?'end':'middle',false,t.alternate?16:8);
   }
   if(text!==origin)s.texts.push(text);
   if(t.mark){
    mark={...t.mark,coords:vertical?[p.x-1.3,b-pos,p.x,b-pos]:[p.x+pos,b,p.x+pos,b+1.3]};s.lines.push(mark);
   }
   return {...t,pos,label:text,mark};
  });
 }
 verifyMetricRuling(s,factor);
 attachTitles(s,source,titleOffset);
 return finishHeader(s,h,scaled,true);
}
function conventionalPDF(source){
 const info=source.pdfInfo,titles=new Set(Object.values(source.axisTitles||{}));
 const h=header(source,[],false);
 const s={...source,pdfLayout:'chart',calibration:null,
  preview:{x:0,y:0,width:PAPER.width,height:PAPER.height},
  texts:[...h.texts,...source.texts.slice(1,info.textCount).filter(t=>!titles.has(t))],
  lines:source.lines.slice(0,info.lineCount)
 };
 attachTitles(s,source,source.ticks?.x?.some(t=>t.alternate)?13:9);
 return finishHeader(s,h,false,false);
}
/** Default: keep the precise original metric size. Fit: use one common scale
 * to maximize the A4 area without distortion. Both omit the square; neither changes
 * numeric axes, observations, fitted lines, or the source SVG drawing. */
export function preparePDFScene(source,layout='metric'){
 if(!source.pdfInfo||source.pdfLayout)return source;
 return source.groups.some(g=>g.tier==='major')&&source.axes?.x&&source.axes?.y?
  scientificPDF(source,layout==='fit'?'fit':'metric'):conventionalPDF(source);
}
