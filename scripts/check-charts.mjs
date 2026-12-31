import {makeGraphScene} from '../js/core/graph-model.js';
import {auditScene} from './audit-ruling.mjs';
import {auditPDFLayout} from './audit-pdf-layout.mjs';
import {writeFile} from 'node:fs/promises';
// Regression tests: numeric calculations, input validation, print layout,
// axis geometry, vector pie/bar/box drawing and export compatibility.
import assert from 'node:assert/strict';
import {CHART_TYPES,parseChartRows,makeFullPageChart,fitRegression,histogramBins,boxStatistics} from '../js/core/graph-charts.js';
import {getAutoAxes} from '../js/core/graph-model.js';
import {graphPDF,graphSVG} from '../js/core/graph-export.js';
const near=(a,b,eps=1e-8)=>assert.ok(Math.abs(a-b)<=eps*Math.max(1,Math.abs(a),Math.abs(b)),a+' != '+b);
assert.equal(CHART_TYPES.length,26);
assert.equal(parseChartRows('loglog',[{x:'0',y:'1'},{x:'1',y:'-2'}]).errors.length,2);
assert.equal(parseChartRows('semilogy',[{x:'0',y:'1'}]).errors.length,0);
assert.equal(parseChartRows('semilogx',[{x:'0',y:'1'}]).errors.length,1);
assert.equal(parseChartRows('pie',[{x:'A',y:'-1'}]).errors.length,1);
assert.equal(parseChartRows('bar',[{x:'A',y:'-2'}]).errors.length,0);
assert.equal(parseChartRows('bar',[{x:'A',y:'2'},{x:'A',y:'3'}]).errors.length,1);
assert.equal(parseChartRows('box',[{x:'A',y:'2'},{x:'A',y:'3'}]).errors.length,0);
assert.equal(parseChartRows('histogram',[{x:'2',y:''},{x:'-1',y:''}]).entries.length,2);
assert.equal(parseChartRows('histogram',[{x:'NaN',y:''}]).errors.length,1);
assert.throws(()=>histogramBins([1,2],0),/bin count/);
let h=histogramBins([0,1,2,3,4],4);
assert.deepEqual(h.counts,[1,1,1,2]);
assert.equal(h.counts.reduce((a,b)=>a+b,0),5);
h=histogramBins([5,5,5]);assert.deepEqual(h.counts,[3]);
assert.equal(histogramBins([.1,.2,.3,.4],3).counts.reduce((a,b)=>a+b,0),4);
const fit=fitRegression([{x:1,y:3},{x:2,y:5},{x:3,y:7},{x:4,y:9}]);
near(fit.slope,2);near(fit.intercept,1);near(fit.r2,1);near(fit.predict(5),11);
assert.equal(fitRegression([{x:1,y:5},{x:2,y:5}]).r2,null);
assert.throws(()=>fitRegression([{x:1,y:1},{x:1,y:2}]),/distinct X/);
const box=boxStatistics([1,2,3,4,5,6,7,100]);
near(box.q1,2.75);near(box.median,4.5);near(box.q3,6.25);assert.equal(box.low,1);assert.equal(box.high,7);assert.deepEqual(box.outliers,[100]);
assert.throws(()=>boxStatistics([1,2,3]),/four measurements/);
const pts=[{x:0,y:0},{x:11,y:7}],axes=getAutoAxes(pts);
const linear=makeFullPageChart({type:'linear',points:pts,axes});
assert.equal(linear.axes.x.max,12);assert.equal(linear.axes.y.max,10);
assert.deepEqual(linear.plot,{x:52,y:107,width:120,height:100});
const grid=linear.groups.flatMap(g=>g.lines);
assert.equal(grid.length,121+101);
assert.equal(new Set(grid.map(l=>l.join())).size,grid.length);
const xs=grid.filter(l=>l[0]===l[2]).map(l=>l[0]).sort((a,b)=>a-b);
const ys=grid.filter(l=>l[1]===l[3]).map(l=>l[1]).sort((a,b)=>a-b);
for(let i=1;i<xs.length;i++)near(xs[i]-xs[i-1],1);
for(let i=1;i<ys.length;i++)near(ys[i]-ys[i-1],1);
near(linear.circles[1].x,linear.plot.x+linear.plot.width*11/12);
near(linear.circles[1].y,linear.plot.y+linear.plot.height*(1-7/10));
const log=makeFullPageChart({type:'loglog',entries:[{x:1,y:.1},{x:10,y:1},{x:100,y:10}]});
near(log.circles[1].x,log.plot.x+log.plot.width/2);near(log.circles[1].y,log.plot.y+log.plot.height/2);
assert.ok(log.axes.x.log&&log.axes.y.log);
const logX2=log.plot.x+log.plot.width*Math.log10(2)/2;
assert.ok(log.groups.flatMap(g=>g.lines).some(l=>Math.abs(l[0]-logX2)<1e-8&&l[0]===l[2]));
const logy=makeFullPageChart({type:'semilogy',entries:[{x:0,y:100},{x:10,y:10}]});
assert.equal(logy.axes.x.max,10);assert.equal(logy.axes.y.min,10);
assert.ok(logy.axes.y.log&&!logy.axes.x.log);
const logx=makeFullPageChart({type:'semilogx',entries:[{x:1,y:0},{x:100,y:10}]});
assert.ok(logx.axes.x.log&&!logx.axes.y.log);
assert.throws(()=>makeFullPageChart({type:'loglog',entries:[{x:1e-12,y:1},{x:1e12,y:2}]}),/12 decades/);
const category=[{label:'Control',value:2},{label:'Formulation A',value:4},{label:'Formulation B',value:3}];
const bar=makeFullPageChart({type:'bar',entries:category});
assert.equal(bar.shapes.length,3);
assert.equal(makeFullPageChart({type:'bar',entries:[{label:'A',value:-5},{label:'B',value:2}]}).shapes.length,2);
const hist=makeFullPageChart({type:'histogram',entries:[0,1,2,3,4].map(value=>({value})),bins:4});
assert.deepEqual(hist.stats.counts,[1,1,1,2]);
const pie=makeFullPageChart({type:'pie',entries:category});
assert.equal(pie.stats.total,9);
assert.equal(pie.shapes.filter(s=>s.commands.some(c=>c[0]==='C')).length,3);
assert.throws(()=>makeFullPageChart({type:'pie',entries:[{label:'A',value:0}]}),/positive total/);
const calibration=makeFullPageChart({type:'calibration',entries:[{x:1,y:3},{x:2,y:5},{x:3,y:7}]});
near(calibration.stats.slope,2);near(calibration.stats.intercept,1);near(calibration.stats.r2,1);
assert.equal(calibration.polylines.length,1);
const boxes=makeFullPageChart({type:'box',entries:[1,2,3,4,5,6,7,100].map(value=>({label:'A',value}))});
assert.deepEqual(boxes.stats[0].outliers,[100]);assert.equal(boxes.circles.length,1);
const keyed=makeFullPageChart({type:'bar',entries:Array.from({length:12},(_,i)=>({label:'Long formulation group '+(i+1),value:i+1}))});
assert.ok(keyed.categoryKey);assert.equal(keyed.plot.height,158);
for(const s of [linear,log,logx,logy,bar,hist,pie,calibration,boxes,keyed]){
 auditScene(s);
 await auditPDFLayout(s);
 assert.deepEqual(s.paper,{width:210,height:297});
 assert.equal(s.calibration.width,20);assert.equal(s.calibration.height,20);
 for(const g of s.groups)for(const seg of g.lines){assert.ok(seg[0]>=10&&seg[2]<=200&&seg[1]>=10&&seg[3]<=287);}
 for(const l of s.lines){const [x,y,x2,y2]=l.coords;assert.ok(Math.min(x,x2)>=10&&Math.max(x,x2)<=200&&Math.min(y,y2)>=10&&Math.max(y,y2)<=287);}
 assert.ok(s.texts.every(t=>t.x>=10&&t.x<=200&&t.y>=10&&t.y<=287));
 const svg=graphSVG(s),pdf=await graphPDF(s),body=await pdf.text();
 if(process.env.GRAPH_AUDIT_DIR){await writeFile(process.env.GRAPH_AUDIT_DIR+'/'+s.type+(s.categoryKey?'-keyed':'')+'.pdf',new Uint8Array(await pdf.arrayBuffer()));}
 assert.match(svg,/width="210mm" height="297mm" viewBox="0 0 210 297"/);
 assert.match(body,/^%PDF-1\.4/);assert.match(body,/\/PrintScaling \/None/);
 assert.ok(!body.includes('/Subtype /Image'));
 assert.ok(graphSVG(s,{preview:true,fullPage:true}).includes('viewBox="0 0 210 297"'));
}
console.log('PASS: 9 general graph types, input validation, regression, histogram, pie, box statistics, full-page margins, exact metric and log geometry, and vector SVG/PDF exports.');

for(const n of [0,9.5,10,11,12,13,16,17,18,19,30,36,100,999982,9999999]){
 const s=makeFullPageChart({points:[{x:n,y:n}]});
 auditScene(s);
 assert.equal(s.axes.x.max,n<=10?10:Math.floor(n)+1);
 assert.equal(s.axes.y.max,s.axes.x.max);
 near(s.circles[0].x,s.plot.x+s.plot.width*n/s.axes.x.max);
 near(s.circles[0].y,s.plot.y+s.plot.height*(1-n/s.axes.y.max));
}
const manual=makeFullPageChart({axes:{x:{end:30,step:3},y:{end:70,step:7}},manual:true,points:[{x:15,y:35}]});
auditScene(manual);assert.equal(manual.plot.width,100);assert.equal(manual.plot.height,100);
console.log('PASS: exact numeric tick alignment, both preview variants, 10 mm page margins, partial divisions and manual scale.');

for(const [max,expected] of [[0,10],[11,12]]){
 const s=makeFullPageChart({points:[{x:max,y:max}]});
 assert.equal(s.plot.width,10*expected);assert.equal(s.plot.height,10*expected);
 for(const dir of ['x','y']){
  assert.deepEqual(s.ticks[dir].map(t=>t.label.str),Array.from({length:expected+1},(_,i)=>String(i)));
  assert.deepEqual(s.ticks[dir].map(t=>t.pos.toFixed(7)),Array.from({length:expected+1},(_,i)=>(i*10).toFixed(7)));
 }
 auditScene(s);
}
console.log('PASS: all 11 default or 13 expanded labels on both axes, each at an exact 10 mm bold line.');

const firstDraft=makeGraphScene();
const restored=makeFullPageChart();
assert.deepEqual(restored.plot,firstDraft.plot);
assert.deepEqual(restored.preview,firstDraft.preview);
assert.deepEqual(restored.groups,firstDraft.groups);
assert.deepEqual(restored.texts.slice(0,restored.previewTextCount),firstDraft.texts.slice(0,firstDraft.previewTextCount));
assert.deepEqual(restored.lines.slice(0,restored.previewLineCount),[]);
assert.equal(restored.texts.filter(t=>t.str==='0').length,1);
assert.equal(restored.previewTextCount,23+1); // title, shared zero, 20 numbers and 2 axis titles
assert.equal(makeFullPageChart({points:[{x:11,y:11}]}).classicInitial,undefined);
await auditPDFLayout(restored);
console.log('PASS: original 0–10 plot, viewport, ruling and labels restored exactly; expanded graph unchanged. PDF metric/proportional layouts and source preservation verified.');

const supplied=makeFullPageChart({points:[{x:7,y:8},{x:11,y:3},{x:5,y:4}],connect:true});
const [exact,fitPage]=await auditPDFLayout(supplied);
assert.equal(exact.plot.width,120);assert.equal(exact.plot.height,100);
for(const [dir,end] of [['x',12],['y',10]]) {
 assert.deepEqual(exact.ticks[dir].map(t=>t.label.str),Array.from({length:end+1},(_,i)=>String(i)));
 assert.deepEqual(exact.ticks[dir].map(t=>t.pos.toFixed(6)),Array.from({length:end+1},(_,i)=>(i*10).toFixed(6)));
}
near(fitPage.plot.width/fitPage.plot.height,1.2);
console.log('PASS: supplied 0–12 by 0–10 graph preserved exactly; any enlargement is uniform on X and Y.');
