import assert from 'node:assert/strict';
import {preparePDFScene} from '../js/core/graph-print.js';
import {graphSVG,graphPDF} from '../js/core/graph-export.js';
import {writeFile} from 'node:fs/promises';

const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-6,`${a} != ${b}`);
export async function auditPDFLayout(source){
 const original=graphSVG(source),both=[];
 const defaultPDF=await graphPDF(source);
 const exactPDF=await graphPDF(source,{layout:'metric'});
 assert.deepEqual(new Uint8Array(await defaultPDF.arrayBuffer()),new Uint8Array(await exactPDF.arrayBuffer()),'default export is not exact metric');
 for(const layout of ['metric','fit']){
  const s=preparePDFScene(source,layout);
  const scientific=source.groups.some(g=>g.tier==='major'),p=s.plot,o=source.plot;
  assert.equal(s.calibration,null);
  assert.equal(s.axes,source.axes);
  assert.ok(!s.texts.some(t=>t.str==='20 mm'||t.str.includes('20 mm check square')));
  assert.ok(s.texts.every(t=>t.x>=10&&t.x<=200&&t.y>=10&&t.y<=287&&t.size>0));
  if(source.axisTitles){
   assert.ok(s.axisTitles.x.y-p.y-p.height<=13);
   assert.ok(p.x-s.axisTitles.y.x<=22);
  }
  if(scientific){
   if(layout==='metric'){near(p.width,o.width);near(p.height,o.height);}
   else{
    assert.ok(p.width>=o.width-1e-6&&p.height>=o.height-1e-6,'fit should not shrink the original plot');
    near(p.width/o.width,p.height/o.height);
    near(p.width/p.height,o.width/o.height);
    assert.ok(p.x+p.width<=196.000001&&p.y+p.height<=276.500001);
    assert.match(s.texts.map(t=>t.str).join(' '),/not 1 mm metric paper/);
   }
   for(const dir of ['x','y']){
    const ratio=dir==='x'?p.width/o.width:p.height/o.height;
    assert.equal(s.ticks[dir].length,source.ticks[dir].length);
    s.ticks[dir].forEach((t,i)=>{
     const old=source.ticks[dir][i];assert.equal(t.value,old.value);assert.equal(t.label.str,old.label.str);near(t.pos,old.pos*ratio);
     assert.ok(s.texts.includes(t.label));
     const bold=source.groups.filter(g=>g.tier==='major'||g.tier==='axis').flatMap(g=>g.lines);
     const mapped=s.groups.filter(g=>g.tier==='major'||g.tier==='axis').flatMap(g=>g.lines);
     const oldPos=l=>dir==='x'&&l[0]===l[2]?l[0]-o.x:dir==='y'&&l[1]===l[3]?o.y+o.height-l[1]:Infinity;
     const newPos=l=>dir==='x'&&l[0]===l[2]?l[0]-p.x:dir==='y'&&l[1]===l[3]?p.y+p.height-l[1]:Infinity;
     if(bold.some(l=>Math.abs(oldPos(l)-old.pos)<1e-7))assert.ok(mapped.some(l=>Math.abs(newPos(l)-t.pos)<1e-6),'number separated from bold line');
    });
   }
   for(const [i,c] of s.circles.entries()){
    near((c.x-p.x)/p.width,(source.circles[i].x-o.x)/o.width);
    near((c.y-p.y)/p.height,(source.circles[i].y-o.y)/o.height);
    near(c.r,source.circles[i].r);
   }
   for(let i=0;i<s.polylines.length;i++)for(let j=0;j<s.polylines[i].points.length;j++){
    const a=s.polylines[i].points[j],b=source.polylines[i].points[j];
    near((a.x-p.x)/p.width,(b.x-o.x)/o.width);near((a.y-p.y)/p.height,(b.y-o.y)/o.height);
   }
  }
  const pdf=await graphPDF(source,{layout});
  const body=await pdf.text();assert.match(body,/^%PDF-1\.4/);assert.match(body,/\/PrintScaling \/None/);
  if(process.env.GRAPH_AUDIT_DIR)await writeFile(process.env.GRAPH_AUDIT_DIR+'/'+source.type+(source.categoryKey?'-keyed':'')+'-'+layout+'.pdf',new Uint8Array(await pdf.arrayBuffer()));
  both.push(s);
 }
 assert.equal(graphSVG(source),original,'PDF layout altered source SVG');
 return both;
}
