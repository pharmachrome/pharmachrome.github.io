// Dependency-free checks for the fixed origin, exact metric grid and exports.
import assert from 'node:assert/strict';
import {PAPER,PLOT,GRID,PREVIEW,readPoints,getAxes,getAutoAxes,pointInside,mapPoint,makeGraphScene} from '../js/core/graph-model.js';
import {graphSVG,graphPDF} from '../js/core/graph-export.js';
assert.deepEqual(PAPER,{width:210,height:297});
assert.deepEqual(PLOT,{x:55,y:70,width:100,height:100});
const parsed=readPoints([{x:'0',y:'0'},{x:'2.25',y:'5.5'},{x:'10',y:'10'},{x:'',y:''}]);
assert.deepEqual(parsed,{points:[{x:0,y:0},{x:2.25,y:5.5},{x:10,y:10}],errors:[]});
assert.equal(readPoints([{x:'1',y:''},{x:'2',y:'Infinity'},{x:'1',y:'3',badInput:true},{x:'-1',y:'1'}]).errors.length,4);
const axes=getAxes();
assert.deepEqual(axes,{x:{start:0,step:1,divisions:10,end:10},y:{start:0,step:1,divisions:10,end:10}});
assert.deepEqual(mapPoint({x:0,y:0},axes),{x:PLOT.x,y:PLOT.y+PLOT.height});
assert.deepEqual(mapPoint({x:2.25,y:5.5},axes),{x:77.5,y:115});
assert.deepEqual(mapPoint({x:10,y:10},axes),{x:155,y:70});
assert.ok(!pointInside({x:10.1,y:5},axes));
assert.ok(!pointInside({x:-0.01,y:5},axes));
assert.throws(()=>mapPoint({x:11,y:1},axes),/outside/);
for(const bad of [0,-1,0.5,2.25,'',Infinity,1000001])assert.throws(()=>getAxes({xStep:bad}),/whole number/);
// Each automatic range uses the next integer, independently.
assert.deepEqual(getAutoAxes(),axes);
assert.deepEqual(getAutoAxes([{x:10,y:10}]),axes);
assert.deepEqual(getAutoAxes([{x:'11',y:''}]),{x:{start:0,step:1,divisions:12,end:12},y:axes.y});
assert.deepEqual(getAutoAxes([{x:3,y:11}]),{x:axes.x,y:{start:0,step:1,divisions:12,end:12}});
assert.deepEqual(getAutoAxes([{x:11,y:80},{x:21,y:3}]),{x:{start:0,step:2,divisions:11,end:22},y:{start:0,step:4,divisions:20.25,end:81}});
assert.equal(getAutoAxes([{x:20,y:50}]).x.end,21);
assert.equal(getAutoAxes([{x:20,y:50}]).y.end,51);
assert.equal(getAutoAxes([{x:20.25,y:50.75}]).x.end,21);
assert.equal(getAutoAxes([{x:20.25,y:50.75}]).y.end,51);
assert.equal(getAutoAxes([{x:10000000,y:0}]).x.end,10000001);
assert.throws(()=>getAutoAxes([{x:10000001,y:0}]),/supported graph maximum/);
assert.deepEqual(getAutoAxes([{x:9.8,y:2.1}]),axes);
const autoscaled=makeGraphScene({points:[{x:11,y:7}]});
assert.equal(autoscaled.axes.x.end,12);
assert.equal(autoscaled.axes.y.end,10);
assert.equal(autoscaled.plot.width,120);
assert.equal(autoscaled.plot.height,100);
assert.equal(autoscaled.circles[0].x,155);
assert.equal(autoscaled.circles[0].y,100);
assert.ok(autoscaled.texts.some(t=>t.str==='12'));
assert.equal(autoscaled.texts.filter(t=>/^\d+\.\d+$/.test(t.str)).length,0);
function verifyGrid(scene){
 const {x,y,width:w,height:h}=scene.plot,bottom=y+h,right=x+w;
 const vertical=[],horizontal=[],segments=new Set();
 const epsilon=1e-7;
 const near=(a,b)=>assert.ok(Math.abs(a-b)<epsilon,`${a} != ${b}`);
 assert.ok(w<=160+epsilon && h<=210+epsilon && x>=31 && y>=29);
 for(const g of scene.groups)for(const l of g.lines){
  assert.ok(!segments.has(l.join()));
  segments.add(l.join());
  const [a,b,c,d]=l;
  const v=a===c,offset=v?a-x:bottom-b,i=Math.round(offset);
  near(offset,i);
  assert.equal(g.tier,i===0?'axis':i%10===0?'major':i%5===0?'medium':'minor');
  if(v){vertical.push(i);near(b,y);near(d,bottom);}
  else{horizontal.push(i);near(a,x);near(c,right);near(b,d);}
 }
 assert.deepEqual(vertical.sort((a,b)=>a-b),Array.from({length:Math.floor(w+1e-9)+1},(_,i)=>i));
 assert.deepEqual(horizontal.sort((a,b)=>a-b),Array.from({length:Math.floor(h+1e-9)+1},(_,i)=>i));
}
for(const [x,y] of [[0,0],[11,2],[2,11],[15,20],[16,21],[35,75],[99,99],[10000000,10000000],[10.25,10.75]]){
 const s=makeGraphScene({points:[{x,y}]});
 verifyGrid(s);
 assert.equal(s.axes.x.end,x<=10?10:Math.floor(x)+1);
 assert.equal(s.axes.y.end,y<=10?10:Math.floor(y)+1);
 assert.ok(s.texts.some(t=>t.str===String(s.axes.x.end)));
 assert.ok(s.texts.some(t=>t.str===String(s.axes.y.end)));
 const end=mapPoint({x:s.axes.x.end,y:s.axes.y.end},s.axes);
 assert.ok(Math.abs(end.x-(s.plot.x+s.plot.width))<1e-7);
 assert.ok(Math.abs(end.y-s.plot.y)<1e-7);
}
const larger=getAxes({xStep:10,yStep:5});
assert.deepEqual(larger.x,{start:0,step:10,divisions:10,end:100});
assert.deepEqual(larger.y,{start:0,step:5,divisions:10,end:50});
assert.deepEqual(mapPoint({x:100,y:50},larger),{x:155,y:70});
const scene=makeGraphScene({points:parsed.points,axes,connect:true,title:'Concentration vs time',xLabel:'Time (min)',yLabel:'Concentration (mg/L)'});
const blank=makeGraphScene();
assert.deepEqual(scene.groups,blank.groups);
assert.deepEqual(scene.axes,blank.axes);
assert.deepEqual(makeGraphScene({axes:larger}).groups,blank.groups);
const vertical=[],horizontal=[],unique=new Set();
for(const g of scene.groups){
 assert.equal(g.width,GRID[g.tier].width);
 for(const l of g.lines){
  assert.ok(!unique.has(l.join()),'duplicate grid segment');
  unique.add(l.join());
  const [x,y,x2,y2]=l,v=x===x2,i=v?x-PLOT.x:y-PLOT.y;
  const axis=v?i===0:i===PLOT.height;
  assert.equal(g.tier,axis?'axis':i%10===0?'major':i%5===0?'medium':'minor');
  if(v){vertical.push(x);assert.equal(y,PLOT.y);assert.equal(y2,PLOT.y+PLOT.height);}
  else{horizontal.push(y);assert.equal(x,PLOT.x);assert.equal(x2,PLOT.x+PLOT.width);assert.equal(y,y2);}
 }
}
assert.equal(unique.size,202);
assert.deepEqual(vertical.sort((a,b)=>a-b),Array.from({length:101},(_,i)=>PLOT.x+i));
assert.deepEqual(horizontal.sort((a,b)=>a-b),Array.from({length:101},(_,i)=>PLOT.y+i));
assert.ok(GRID.minor.width<GRID.medium.width&&GRID.medium.width<GRID.major.width&&GRID.major.width<GRID.axis.width);
const labels=scene.texts.filter(t=>/^\d+$/.test(t.str)).map(t=>t.str);
assert.equal(labels.length,21);
assert.equal(labels.filter(t=>t==='0').length,1);
for(let i=1;i<=10;i++)assert.equal(labels.filter(t=>t===String(i)).length,2);
assert.equal(scene.texts.filter(t=>/^\d+\.\d+$/.test(t.str)).length,0);
const scaledLabels=makeGraphScene({axes:larger}).texts.filter(t=>/^\d+$/.test(t.str)).map(t=>t.str);
assert.deepEqual(scaledLabels,['0',...Array.from({length:10},(_,i)=>String((i+1)*10)),...Array.from({length:10},(_,i)=>String((i+1)*5))]);
assert.equal(scene.calibration.width,20);
assert.equal(scene.calibration.height,20);
for(const l of [[172,264,192,264],[192,264,192,284],[192,284,172,284],[172,284,172,264]]) assert.ok(scene.lines.some(s=>s.coords.join()===l.join()));
assert.equal(scene.circles.length,3);
assert.equal(scene.polylines.length,1);
assert.equal(blank.circles.length,0);
const svg=graphSVG(scene);
assert.match(svg,/width="210mm" height="297mm" viewBox="0 0 210 297"/);
assert.ok(!svg.includes('non-scaling-stroke'));
assert.match(graphSVG(makeGraphScene({title:'<test>&'})),/&lt;test&gt;&amp;/);
const preview=graphSVG(scene,{preview:true});
assert.ok(preview.includes('viewBox="'+Object.values(PREVIEW).join(' ')+'"'));
assert.doesNotMatch(preview,/shape-rendering="crispEdges"/);
assert.doesNotMatch(preview,/vector-effect="non-scaling-stroke"/);
const pdf=await graphPDF(scene),body=await pdf.text();
assert.equal(pdf.type,'application/pdf');
assert.match(body,/\/PrintScaling \/None/);
assert.match(body,/^%PDF-1\.4/);
assert.ok(!body.includes('/Subtype /Image'));
const box=body.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)\]/);
assert.ok(box&&Math.abs(+box[1]*25.4/72-210)<1e-6&&Math.abs(+box[2]*25.4/72-297)<1e-6);
const scale=Number(body.match(/q\n([\d.]+) 0 0 -[\d.]+ 0 [\d.]+ cm/)[1]);
assert.ok(Math.abs(scale*25.4/72-1)<1e-8);
for(const g of scene.groups)for(const [a,b,c,d] of g.lines){
 const seg=`${a} ${b} m ${c} ${d} l`;
 assert.equal(body.split('\n').filter(line=>line===seg).length,1);
}
console.log('PASS: fixed zero origin, automatic next-integer ranges, 0–10 default axes, adaptable print geometry, unique 1/5/10 mm vector lines, manual scales and A4 PDF/SVG.');
