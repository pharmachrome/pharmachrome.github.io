// Shared scientific chart model. All geometry is expressed in millimetres;
// vector exports are drawn from the same scene, never scaled screenshots.
import {PAPER,INK,GRID,readPoints,getAutoAxes,makeGraphScene} from './graph-model.js';
import {PHARMA_TYPES,isPharmaType,parsePharmaRows,preparePharmaChart} from './pharma-charts.js';
export const CHART_TYPES=Object.freeze([
  {id:'linear',label:'Linear scatter / line',family:'xy',help:'Enter paired X and Y observations. Both axes start at zero. Connect points if needed.'},
  {id:'loglog',label:'Log–log (both axes)',family:'xy',help:'Enter strictly positive X and Y values. Both axes use base-10 logarithmic spacing.'},
  {id:'semilogx',label:'Semi-log (log X)',family:'xy',help:'Enter positive X and nonnegative Y. Useful for concentration–response data.'},
  {id:'semilogy',label:'Semi-log (log Y)',family:'xy',help:'Enter nonnegative X and positive Y. Useful for concentration–time data.'},
  {id:'bar',label:'Bar graph',family:'category',help:'Enter a distinct sample or formulation name and its measured value.'},
  {id:'histogram',label:'Histogram',family:'hist',help:'Enter individual measurements, one per row. Equal-width bins show observation counts.'},
  {id:'pie',label:'Pie chart',family:'category',help:'Enter distinct category names and nonnegative amounts. Each slice represents its share of the total.'},
  {id:'calibration',label:'Calibration curve (linear regression)',family:'xy',help:'Enter measured X and Y pairs. Fits an unweighted least-squares line over the observed X range; reports slope, intercept and R².'},
  {id:'box',label:'Box and whisker plot',family:'box',help:'Repeat the group name for each raw measurement. Provide at least four values per group.'},
  ...PHARMA_TYPES
]);
export const CHART_MAX_CATEGORIES=12;
export const CHART_MAX_VALUE=1e12;
const CHART_MIN_VALUE=1e-12;
export const chartType=id=>CHART_TYPES.find(t=>t.id===id)||CHART_TYPES[0];
export const inputKind=id=>chartType(id).input||chartType(id).family;
const LOG_X=t=>t==='loglog'||t==='semilogx', LOG_Y=t=>t==='loglog'||t==='semilogy';
const finiteValue=v=>Number.isFinite(v)&&Math.abs(v)<=CHART_MAX_VALUE&&(v===0||Math.abs(v)>=CHART_MIN_VALUE);
export function parseChartRows(type,rows){
  if(type==='linear')return readPoints(rows);
  if(isPharmaType(type))return parsePharmaRows(type,rows);
  const entries=[],errors=[],seen=new Set(),family=chartType(type).family;
  rows.forEach((row,i)=>{
    const a=String(row.x??'').trim(),b=String(row.y??'').trim(),prefix='Row '+(i+1)+': ';
    if(row.badInput){errors.push(prefix+'enter a valid number.');return;}
    if(!a&&!b)return;
    if(!a||(family!=='hist'&&!b)){errors.push(prefix+(family==='xy'?'enter both X and Y.':family==='hist'?'enter a measurement.':'enter both group and value.'));return;}
    if(family==='xy'){
      const x=Number(a),y=Number(b);
      if(!finiteValue(x)||!finiteValue(y)){errors.push(prefix+'enter finite values within the supported range (nonzero magnitude 1e-12 to 1e12).');return;}
      if((LOG_X(type)&&x<=0)||(LOG_Y(type)&&y<=0)){errors.push(prefix+'logarithmic axes require strictly positive values.');return;}
      if(type!=='calibration'&&(x<0||y<0)){errors.push(prefix+'linear axes in this chart require nonnegative values.');return;}
      entries.push({x,y});return;
    }
    const value=Number(family==='hist'?a:b);
    if(!finiteValue(value)){errors.push(prefix+'enter a finite measurement between -1e12 and 1e12 (nonzero magnitude at least 1e-12).');return;}
    if(type==='pie'&&value<0){errors.push(prefix+'pie chart values must be nonnegative.');return;}
    if(family==='hist'){entries.push({value});return;}
    const label=a.slice(0,48);
    if(family==='category'&&seen.has(label)){errors.push(prefix+'category names must be distinct.');return;}
    seen.add(label);entries.push({label,value});
  });
  if(seen.size>CHART_MAX_CATEGORIES)errors.push('Use at most '+CHART_MAX_CATEGORIES+' categories for a readable printout.');
  return {entries,errors};
}
const PLOT=Object.freeze({x:32,y:42,width:160,height:230});
const PALETTE=['#477A9B','#D59C54','#518F84','#AB7182','#8B80B7','#78964A','#D17C50','#61758E','#BAA24B','#8AB3A4','#B67EA8','#91A2BB'];
const GRID_LIGHT='#DCE4E9';
const widthEstimate=(s,size)=>[...String(s)].reduce((v,c)=>v+(/[ilI.,:; ]/.test(c)?.30:/[MW@]/.test(c)?.90:.63),0)*size;
const txt=(str,x,y,size=2.8,anchor='start',angle=0,bold=false,maxWidth=Infinity)=>{
 const value=String(str);
 return {str:value,x,y,size:Math.min(size,maxWidth/(widthEstimate(value,1)||1)),anchor,angle,bold,color:INK};
};
const fmt=v=>{
 if(!Number.isFinite(v))return 'n/a';
 if(v===0)return '0';
 const a=Math.abs(v);
 return a>=1e6||a<1e-3?Number(v.toPrecision(6)).toExponential().replace('e+','e'):String(Number(v.toPrecision(7)));
};
const line=(s,x,y,x2,y2,color=INK,width=.3)=>s.lines.push({coords:[x,y,x2,y2],width,color});
const mark=(s,x,y,r=.85,fill='#FFFFFF',stroke=INK)=>s.circles.push({x,y,r,fill,stroke,width:.32});
function path(s,commands,fill,stroke=INK,width=.22){s.shapes.push({commands,fill,stroke,width});}
function rect(s,x,y,w,h,fill,stroke=INK,width=.22){
 path(s,[['M',x,y],['L',x+w,y],['L',x+w,y+h],['L',x,y+h],['Z']],fill,stroke,width);
}
function scene(type,title,count){
 const name=title.trim()||(type==='linear'?'Graph':chartType(type).label);
 return {paper:PAPER,plot:{...PLOT},preview:{x:10,y:10,width:190,height:277},groups:[],lines:[],shapes:[],polylines:[],circles:[],texts:[txt(name,92.5,16,4.5,'middle',0,true,163)],title:name,pointCount:count,type,summary:'',stats:null};
}
function finish(s,note='',scale=''){
 // Preserve the exact same drawing in both previews and both exports.
 // The header and its calibration square stay inside the 10 mm safe area.
 if(s.type==='linear'&&!s.classicInitial){
  const p=s.plot;
  s.texts[0]=txt(s.title,p.x+p.width/2,p.y-8,4.5,'middle',0,true,p.width+12);
  const left=Math.max(10,p.x-25),right=Math.min(200,p.x+p.width+7);
  s.preview={x:left,y:p.y-15,width:right-left,height:p.height+33};
 }
 const compactTextCount=s.texts.length,compactLineCount=s.lines.length;
 // PDF layouts reuse the unmodified data drawing, not its SVG calibration header.
 s.pdfInfo={textCount:compactTextCount,lineCount:compactLineCount,note,scale};
 const cx=179.5,cy=10.5,cs=20;
 s.calibration={x:cx,y:cy,width:cs,height:cs};
 for(const [a,b,c,d] of [[cx,cy,cx+cs,cy],[cx+cs,cy,cx+cs,cy+cs],[cx+cs,cy+cs,cx,cy+cs],[cx,cy+cs,cx,cy]])line(s,a,b,c,d,INK,.25);
 s.texts.push(txt('20 mm',cx+cs/2,cy+11,2.4,'middle'));
 if(note)s.texts.push(txt(note,11,28.8,2.35,'start',0,false,163));
 if(scale)s.texts.push(txt(scale,199,32.8,2.4,'end',0,false,188));
 s.texts.push(txt('A4 • Actual size (100%) • Verify the 20 mm check square.',199,37,2.4,'end',0,false,188));
 s.previewTextCount=s.type==='linear'?compactTextCount:s.texts.length;s.previewLineCount=s.type==='linear'?compactLineCount:s.lines.length;
 return s;
}
function scaleCaption(s){
 const axis=(a,length)=>fmt(length)+' mm = '+(a.log?(a.highExp-a.lowExp)+' log10 decade'+(a.highExp-a.lowExp===1?'':'s'):fmt(a.max-a.min)+' units');
 return (s.axes.x?'X: '+axis(s.axes.x,s.plot.width)+' | ':'')+'Y: '+axis(s.axes.y,s.plot.height);
}
function axesLabels(s,xLabel,yLabel){
 const p=s.plot;
 s.axisTitles={x:txt(xLabel||'X-axis',p.x+p.width/2,p.y+p.height+14,3.3,'middle',0,true,p.width),
  y:txt(yLabel||'Y-axis',Math.max(14,p.x-19),p.y+p.height/2,3.3,'middle',-90,true,p.height-10)};
 s.texts.push(s.axisTitles.x,s.axisTitles.y);
}
const normalized=(v,a)=>a.log?(Math.log10(v)-a.lowExp)/(a.highExp-a.lowExp):(v-a.min)/(a.max-a.min);
const xMap=(v,a,p)=>p.x+p.width*normalized(v,a);
const yMap=(v,a,p)=>p.y+p.height*(1-normalized(v,a));
function niceStep(span,count){
 const raw=span/count,decade=10**Math.floor(Math.log10(raw));
 return ([1,2,2.5,5,10].find(v=>v>=raw/decade-1e-10)||10)*decade;
}
function continuous(values,{zero=true,count=8,limit=count+1}={}){
 let lo=values.length?Math.min(...values):0,hi=values.length?Math.max(...values):1;
 if(zero){lo=Math.min(lo,0);hi=Math.max(hi,0);}
 if(lo===hi){const d=Math.max(Math.abs(lo)*.1,CHART_MIN_VALUE);if(lo===0){hi=1;if(!zero)lo=-1;}else{lo-=d;hi+=d;}}
 let step=niceStep(Math.max(hi-lo,Math.max(Math.abs(lo),Math.abs(hi))*Number.EPSILON*count*8),count);
 const quotient=v=>{const q=v/step,r=Math.round(q);return Math.abs(q-r)<1e-10?r:q;};
 let low,high;
 const value=i=>Number((i*step).toPrecision(16));
 do {
  low=Math.floor(quotient(lo));high=Math.ceil(quotient(hi));
  if(value(low)>lo&&value(low)-lo>step*1e-9)low--;
  if(value(high)<hi&&hi-value(high)>step*1e-9)high++;
  if(high<=low)high=low+1;
  if(high-low<=limit)break;
  step=niceStep(step*1.001,1);
 }while(true);
 const ticks=Array.from({length:high-low+1},(_,i)=>value(low+i));
 return {min:ticks[0],max:ticks.at(-1),ticks,step,intervals:high-low};
}
// Every full 10 mm division represents exactly one numeric tick interval.
// The exact final endpoint can lie within a partial division.
function wholeAxis(end,maxDiv,chosenStep=null){
 const step=chosenStep??Math.max(1,Math.ceil(end/maxDiv));
 const length=10*end/step;
 const ticks=[];for(let n=0;n<end;n+=step)ticks.push(n);ticks.push(end);
 return {min:0,max:end,ticks,length,step};
}
function physicalLength(axis,maxDiv){
 if(axis.length!==undefined)return axis.length;
 const intervals=axis.log?axis.highExp-axis.lowExp:axis.intervals;
 if(!intervals||intervals>maxDiv)throw Error('Too many axis intervals for the A4 grid.');
 // Log decades can occupy multiple centimetres because they have their own
 // nonuniform subdivisions; ordinary metric axes cannot skip major labels.
 return 10*intervals*(axis.log?Math.floor(maxDiv/intervals):1);
}
function alignScientificAxes(s,xAxis,yAxis){
 const width=physicalLength(xAxis,PLOT.width/10),height=physicalLength(yAxis,PLOT.height/10);
 Object.assign(s.plot,{x:PLOT.x+(PLOT.width-width)/2,y:PLOT.y+(PLOT.height-height)/2,width,height});
}
function logAxis(values){
 if(!values.length)return {log:true,lowExp:0,highExp:1,ticks:[1,10],min:1,max:10};
 const logs=values.map(v=>Math.log10(v));
 let lowExp=Math.floor(Math.min(...logs)),highExp=Math.ceil(Math.max(...logs));
 if(highExp<=lowExp)highExp=lowExp+1;
 if(highExp-lowExp>12)throw Error('Log axes support up to 12 decades in one graph. Narrow the data range.');
 const ticks=Array.from({length:highExp-lowExp+1},(_,i)=>10**(lowExp+i));
 return {log:true,lowExp,highExp,ticks,min:ticks[0],max:ticks[ticks.length-1]};
}
function gridOffsets(axis,length){
 const result=[];
 if(axis.log){
  for(let e=axis.lowExp;e<axis.highExp;e++){
   for(let k=1;k<=9;k++)result.push({pos:length*(e+Math.log10(k)-axis.lowExp)/(axis.highExp-axis.lowExp),tier:k===1?'major':k===5?'medium':'minor'});
  }
  result.push({pos:length,tier:'major'});
 }else{
  for(let i=0;i<=Math.floor(length+1e-8);i++)result.push({pos:i,tier:i%10===0?'major':i%5===0?'medium':'minor'});
 }
 return result;
}
function scientificGrid(s,xAxis,yAxis){
 const p=s.plot,b=p.y+p.height,r=p.x+p.width,sets={minor:[],medium:[],major:[],axis:[]};
 for(const {pos,tier} of gridOffsets(xAxis,p.width))sets[pos===0?'axis':tier].push([p.x+pos,p.y,p.x+pos,b]);
 for(const {pos,tier} of gridOffsets(yAxis,p.height))sets[pos===0?'axis':tier].push([p.x,b-pos,r,b-pos]);
 s.groups=Object.entries(sets).map(([tier,lines])=>({tier,lines,...GRID[tier]}));
 // A partial division ends at its exact coordinate, with an independent
 // thin boundary only if the edge is not already on a millimetre line.
 if(!xAxis.log&&Math.abs(p.width-Math.round(p.width))>1e-8)line(s,r,p.y,r,b,GRID.minor.color,GRID.minor.width);
 if(!yAxis.log&&Math.abs(p.height-Math.round(p.height))>1e-8)line(s,p.x,p.y,r,p.y,GRID.minor.color,GRID.minor.width);
}
// All scientific major grid lines receive their own tick and label.
// A close partial endpoint gets a second label track instead of replacing
// the preceding major tick. The tick itself remains at the true coordinate.
function numericTicks(s,axis,dir,format=fmt){
 const p=s.plot,vertical=dir==='y',len=vertical?p.height:p.width;
 const ticks=axis.ticks.map((v,i)=>({v,pos:(axis.intervals?i/axis.intervals:normalized(v,axis))*len,label:format(v)})).filter(t=>t.v>=axis.min&&t.v<=axis.max).sort((a,b)=>a.pos-b.pos);
 if(new Set(ticks.map(t=>t.label)).size!==ticks.length)for(const t of ticks)t.label=String(t.v);
 const maxWidth=vertical?14:8,largest=Math.max(1,...ticks.map(t=>widthEstimate(t.label,1))),size=Math.min(2.65,maxWidth/largest);
 const scientific=s.groups.some(g=>g.tier==='major');
 const minGap=(a,b)=>vertical?size+1.4:(widthEstimate(a.label,size)+widthEstimate(b.label,size))/2+1;
 s.ticks??={};s.ticks[dir]=[];
 let prev=null;
 for(let i=0;i<ticks.length;i++){
  const t=ticks[i],last=i===ticks.length-1,close=prev&&t.pos-prev.pos<minGap(prev,t);
  if(!scientific&&close&&!last)continue;
  // Adjacent metric major ticks are 10 mm apart; only an exact partial
  // endpoint can be close on a scientific linear axis.
  const alternate=!!(close&&last);
  let label,mark;
  if(vertical){
   const y=p.y+p.height-t.pos;
   mark={coords:[p.x-1.3,y,p.x,y],color:INK,width:.2};s.lines.push(mark);
   label=alternate?txt('End '+t.label,p.x-2.5,y-3.2,Math.min(size,2.25),'end',0,false,14):txt(t.label,p.x-2.5,y+.8,size,'end',0,false,14);
  }else{
   const x=p.x+t.pos,b=p.y+p.height;
   mark={coords:[x,b,x,b+1.3],color:INK,width:.2};s.lines.push(mark);
   label=alternate?txt('End '+t.label,x,b+9,Math.min(size,2.25),'end',0,false,16):txt(t.label,x,b+5,size,'middle',0,false,8);
  }
  s.texts.push(label);s.ticks[dir].push({value:t.v,pos:t.pos,label,mark,alternate});prev=t;
 }
}
function plainGrid(s,yAxis){
 const p=s.plot,b=p.y+p.height,r=p.x+p.width;
 const rules=[];for(const [i,v] of yAxis.ticks.entries()){const y=yAxis.intervals?p.y+p.height*(1-i/yAxis.intervals):yMap(v,yAxis,p);if(Math.abs(y-b)>.01&&!(v===0&&yAxis.min<0&&yAxis.max>0))rules.push([p.x,y,r,y]);}
 s.groups=[{tier:'minor',lines:rules,color:GRID_LIGHT,width:.18}];
 line(s,p.x,p.y,p.x,b,INK,.4);line(s,p.x,b,r,b,INK,.4);
 if(yAxis.min<0&&yAxis.max>0){const y=yMap(0,yAxis,p);line(s,p.x,y,r,y,INK,.3);}
}
function categoricalLabels(s,labels){
 const p=s.plot,slot=p.width/labels.length;
 const keyed=s.categoryKey;
 labels.forEach((name,i)=>s.texts.push(txt(keyed?String(i+1):name,p.x+(i+.5)*slot,p.y+p.height+5,2.6,'middle',0,false,slot-1.4)));
 if(keyed)labels.forEach((name,i)=>s.texts.push(txt((i+1)+'. '+name,15+(i%2)*92,p.y+p.height+25+Math.floor(i/2)*7,2.6,'start',0,false,80)));
}
export function fitRegression(points){
 if(points.length<2)throw Error('Enter at least two distinct X values to fit a line.');
 const n=points.length,mx=points.reduce((a,p)=>a+p.x/n,0),my=points.reduce((a,p)=>a+p.y/n,0);
 const xscale=Math.max(...points.map(p=>Math.abs(p.x-mx))),yscale=Math.max(...points.map(p=>Math.abs(p.y-my)));
 if(!xscale)throw Error('Regression requires at least two distinct X values.');
 // Center and normalize the deviations to reduce cancellation/overflow.
 let xx=0,xy=0,yy=0;
 for(const p of points){const dx=(p.x-mx)/xscale,dy=yscale?(p.y-my)/yscale:0;xx+=dx*dx;xy+=dx*dy;yy+=dy*dy;}
 const slope=yscale?xy/xx*yscale/xscale:0,intercept=my-slope*mx;
 const predict=x=>my+slope*(x-mx);
 const r2=yy?Math.max(0,Math.min(1,xy*xy/(xx*yy))):null;
 if(!Number.isFinite(slope)||!Number.isFinite(intercept))throw Error('Regression coefficients are outside the supported numerical range.');
 return {n,slope,intercept,r2,predict};
}
export function histogramBins(values,requested=''){
 if(!values.length)throw Error('Enter measurements to create a histogram.');
 const n=values.length;
 let count=requested===''||requested==null?Math.min(30,Math.ceil(Math.log2(n)+1)):Number(requested);
 if(!Number.isInteger(count)||count<1||count>30)throw Error('Histogram bin count must be a whole number from 1 to 30.');
 let min=Math.min(...values),max=Math.max(...values);
 if(min===max){const d=Math.max(Math.abs(min)*.05,.5);min-=d;max+=d;if(requested===''||requested==null)count=1;}
 const size=(max-min)/count,counts=Array(count).fill(0);
 for(const v of values){const ratio=(v-min)/size;const j=Math.max(0,Math.min(count-1,Math.floor(ratio+8*Number.EPSILON*Math.max(1,Math.abs(ratio)))));counts[j]++;}
 return {min,max,size,counts,n};
}
export function boxStatistics(values){
 if(values.length<4)throw Error('Each box plot group requires at least four measurements.');
 const sorted=[...values].sort((a,b)=>a-b),n=sorted.length;
 const q=p=>{const i=(n-1)*p,j=Math.floor(i);return sorted[j]+(sorted[Math.min(j+1,n-1)]-sorted[j])*(i-j);};
 const q1=q(.25),median=q(.5),q3=q(.75),iqr=q3-q1,low=q1-1.5*iqr,high=q3+1.5*iqr;
 const inliers=sorted.filter(v=>v>=low&&v<=high);
 return {q1,median,q3,low:inliers[0],high:inliers[inliers.length-1],outliers:sorted.filter(v=>v<low||v>high),n};
}
// True vector pie sectors, using cubic Bézier arcs of at most 90 degrees.
function sector(s,cx,cy,r,start,end,fill){
 const full=end-start>=Math.PI*2-1e-12;
 const commands=full?[['M',cx+r*Math.cos(start),cy+r*Math.sin(start)]]:[['M',cx,cy],['L',cx+r*Math.cos(start),cy+r*Math.sin(start)]];
 const steps=Math.ceil((end-start)/(Math.PI/2));
 for(let i=0;i<steps;i++){
  const a=start+(end-start)*i/steps,b=start+(end-start)*(i+1)/steps,k=4/3*Math.tan((b-a)/4);
  commands.push(['C',cx+r*(Math.cos(a)-k*Math.sin(a)),cy+r*(Math.sin(a)+k*Math.cos(a)),cx+r*(Math.cos(b)+k*Math.sin(b)),cy+r*(Math.sin(b)-k*Math.cos(b)),cx+r*Math.cos(b),cy+r*Math.sin(b)]);
 }
 commands.push(['Z']);path(s,commands,fill,'#FFFFFF',.45);
}
// Retain the first draft's exact 0–10 composition: continuous ruling,
// one shared origin, numbers directly aligned with the bold grid, and no
// separate projecting tick stems. Use this drawing for every output.
function classicInitialChart(s,points,opts,xAxis,yAxis){
 const original=makeGraphScene({points,axes:opts.axes,title:opts.title,xLabel:opts.xLabel,yLabel:opts.yLabel,connect:opts.connect});
 Object.assign(s,{
  classicInitial:true,plot:original.plot,preview:original.preview,
  groups:original.groups,lines:original.lines.slice(0,original.previewLineCount),
  texts:original.texts.slice(0,original.previewTextCount),polylines:original.polylines,circles:original.circles,
  axes:{x:xAxis,y:yAxis},summary:'X: 0–10 · Y: 0–10'
 });
 // Each axis uses the same origin label, while every 1–10 label is
 // associated with its own continuous centimetre ruling.
 s.axisTitles={x:s.texts.at(-2),y:s.texts.at(-1)};
 const origin=s.texts[1];
 s.ticks={x:xAxis.ticks.map((value,i)=>({value,pos:10*i,label:i===0?origin:s.texts[i+1],mark:null})),
          y:yAxis.ticks.map((value,i)=>({value,pos:10*i,label:i===0?origin:s.texts[i+11],mark:null}))};
 return finish(s,'',scaleCaption(s));
}
function xyChart(type,points,opts){
 const s=scene(type,opts.title,points.length),p=s.plot;
 let xAxis,yAxis,fit=null;
 if(type==='linear'){
  xAxis=wholeAxis(opts.axes.x.end,16,opts.axes.x.step);yAxis=wholeAxis(opts.axes.y.end,23,opts.axes.y.step);
  if(xAxis.max===10&&yAxis.max===10&&xAxis.step===1&&yAxis.step===1)return classicInitialChart(s,points,opts,xAxis,yAxis);
 }else if(type==='calibration'){
  if(points.length)fit=fitRegression(points);
  xAxis=continuous(points.map(p=>p.x),{count:16,limit:16});
  const ys=points.map(p=>p.y);if(fit)ys.push(fit.predict(Math.min(...points.map(p=>p.x))),fit.predict(Math.max(...points.map(p=>p.x))));
  yAxis=continuous(ys,{count:23,limit:23});
 }else{
  const linear=(values,count)=>{const max=Math.max(0,...values);return wholeAxis(max<=10?10:Math.floor(max)+1,count);};
  xAxis=LOG_X(type)?logAxis(points.map(p=>p.x)):linear(points.map(p=>p.x),16);
  yAxis=LOG_Y(type)?logAxis(points.map(p=>p.y)):linear(points.map(p=>p.y),23);
 }
 alignScientificAxes(s,xAxis,yAxis);
 scientificGrid(s,xAxis,yAxis);
 const integer=type==='linear'?v=>String(v):fmt;
 numericTicks(s,xAxis,'x',integer);numericTicks(s,yAxis,'y',integer);
 axesLabels(s,(opts.xLabel||'X-axis')+(xAxis.log?' (log scale)':''),(opts.yLabel||'Y-axis')+(yAxis.log?' (log scale)':''));
 const mapped=points.map(pt=>({x:xMap(pt.x,xAxis,p),y:yMap(pt.y,yAxis,p)}));
 if(opts.connect&&type!=='calibration'&&mapped.length>1)s.polylines.push({points:mapped,width:.35,color:INK});
 if(fit){
  const xmin=Math.min(...points.map(p=>p.x)),xmax=Math.max(...points.map(p=>p.x));
  s.polylines.push({points:[{x:xMap(xmin,xAxis,p),y:yMap(fit.predict(xmin),yAxis,p)},{x:xMap(xmax,xAxis,p),y:yMap(fit.predict(xmax),yAxis,p)}],color:'#AD5348',width:.55});
  const annotation='y = '+fmt(fit.slope)+' x '+(fit.intercept<0?'- ':'+ ')+fmt(Math.abs(fit.intercept))+'   |   R² = '+(fit.r2===null?'n/a':fmt(fit.r2))+'   |   n = '+fit.n;
  s.texts.push(txt(annotation,92.5,20.8,2.65,'middle',0,true,163));s.stats=fit;s.summary=annotation;
 }
 for(const m of mapped)mark(s,m.x,m.y);
 s.axes={x:xAxis,y:yAxis};
 if(!s.summary)s.summary='X: '+fmt(xAxis.min)+'–'+fmt(xAxis.max)+(xAxis.log?' (log)':'')+' · Y: '+fmt(yAxis.min)+'–'+fmt(yAxis.max)+(yAxis.log?' (log)':'');
 return finish(s,xAxis.log||yAxis.log?'Base-10 logarithmic ruling on marked axes; metric ruling on linear axes.':'',scaleCaption(s));
}
// Clip the fitted segment at the displayed Y domain; it is never
// extrapolated beyond the observed X range.
function fittedSegment(points,fit,yAxis){
 const x0=Math.min(...points.map(p=>p.x)),x1=Math.max(...points.map(p=>p.x));
 const y0=fit.predict(x0),y1=fit.predict(x1),dy=y1-y0;
 if(!dy)return y0>=yAxis.min&&y0<=yAxis.max?[{x:x0,y:y0},{x:x1,y:y1}]:[];
 const a=(yAxis.min-y0)/dy,b=(yAxis.max-y0)/dy,lo=Math.max(0,Math.min(a,b)),hi=Math.min(1,Math.max(a,b));
 return lo<=hi?[{x:x0+lo*(x1-x0),y:y0+lo*dy},{x:x0+hi*(x1-x0),y:y0+hi*dy}]:[];
}
function pharmaChart(type,entries,opts,parameters){
 const meta=chartType(type),spec=preparePharmaChart(type,entries,parameters);
 const s=scene(type,opts.title||meta.label,entries.length),p=s.plot;
 const points=spec.points,uniqueX=new Set(points.map(pt=>pt.x)).size;
 let fit=null;
 if(spec.fit&&uniqueX>=3)fit=fitRegression(points);
 const xs=points.map(pt=>pt.x),ys=points.map(pt=>pt.y);
 if(fit&&!spec.percentY)ys.push(fit.predict(Math.min(...xs)),fit.predict(Math.max(...xs)));
 const xTransformed=['peppas','weibull'].includes(type);
 const yTransformed=['first-order','peppas','weibull','pk-terminal','urine-rate','sigma-minus'].includes(type);
 const xAxis=spec.logX?logAxis(xs):spec.percentX?wholeAxis(100,16,10):continuous(xs,{zero:!xTransformed,count:16,limit:16});
 const yAxis=spec.percentY?wholeAxis(100,23,5):continuous(ys,{zero:!yTransformed,count:23,limit:23});
 alignScientificAxes(s,xAxis,yAxis);
 scientificGrid(s,xAxis,yAxis);
 numericTicks(s,xAxis,'x');numericTicks(s,yAxis,'y',fmt);
 axesLabels(s,(opts.xLabel||meta.xDefault)+(spec.logX?' (log scale)':''),opts.yLabel||meta.yDefault);
 const mapped=points.map(pt=>({x:xMap(pt.x,xAxis,p),y:yMap(pt.y,yAxis,p)}));
 if(spec.connect&&mapped.length>1)s.polylines.push({points:mapped,width:.38,color:INK});
 if(fit){
  const segment=fittedSegment(points,fit,yAxis);
  if(segment.length)s.polylines.push({points:segment.map(pt=>({x:xMap(pt.x,xAxis,p),y:yMap(pt.y,yAxis,p)})),color:'#AD5348',width:.55});
 }
 for(const pt of mapped)mark(s,pt.x,pt.y);
 s.axes={x:xAxis,y:yAxis};s.stats={...spec.stats,used:points.length,excluded:spec.excluded,fit:fit?{slope:fit.slope,intercept:fit.intercept,r2:fit.r2,n:fit.n}:null};
 let annotation='',detail='',warning='';
 const used='n = '+points.length+' / '+spec.rawCount+(spec.excluded?' ('+spec.excluded+' excluded)':'');
 if(spec.fit){
  if(fit){
   annotation='y = '+fmt(fit.slope)+' x '+(fit.intercept<0?'- ':'+ ')+fmt(Math.abs(fit.intercept))+' | R² = '+(fit.r2===null?'n/a':fmt(fit.r2))+' | '+used;
   if(type==='zero-order')detail='k0 = '+fmt(fit.slope)+' (% / time unit)';
   else if(type==='first-order'){const k=-Math.LN10*fit.slope;detail='k1 = '+(k>0?fmt(k)+' (1 / time unit)':'n/a (nonnegative slope)');s.stats.k1=k>0?k:null;}
   else if(type==='higuchi')detail='kH = '+fmt(fit.slope)+' (% / square root of time unit)';
   else if(type==='hixson')detail='kHC = '+fmt(fit.slope)+' (%^(1/3) / time unit)';
   else if(type==='peppas'){
    const k=10**fit.intercept;s.stats.n=fit.slope;s.stats.k=Number.isFinite(k)&&k>0?k:null;
    detail='Release exponent n = '+fmt(fit.slope)+' | kKP = '+(s.stats.k===null?'n/a':fmt(k));
   }else if(type==='weibull'){
    const beta=fit.slope,alpha=beta>0?10**(-fit.intercept/beta):NaN;s.stats.beta=beta;s.stats.alpha=Number.isFinite(alpha)&&alpha>0?alpha:null;
    detail='Shape beta = '+fmt(beta)+' | scale alpha = '+(s.stats.alpha===null?'n/a':fmt(alpha)+' time units');
   }else if(['pk-terminal','urine-rate','sigma-minus'].includes(type)){
    const rate=-Math.LN10*fit.slope;
    s.stats.apparentRate=rate>0?rate:null;s.stats.apparentHalfLife=rate>0?Math.LN2/rate:null;
    detail=rate>0?'Apparent rate = '+fmt(rate)+' (1 / time unit) | half-life = '+fmt(Math.LN2/rate)+' time units':'Apparent rate and half-life undefined: slope is not negative.';
    if(type==='sigma-minus')detail+=' | Ae_inf = '+fmt(spec.stats.total);
   }else if(type==='lineweaver-burk'){
    const vmax=fit.intercept>0&&fit.slope>0?1/fit.intercept:NaN,km=fit.intercept>0&&fit.slope>0?fit.slope/fit.intercept:NaN;
    s.stats.vmax=Number.isFinite(vmax)?vmax:null;s.stats.km=Number.isFinite(km)?km:null;
    detail='Vmax = '+(s.stats.vmax===null?'n/a':fmt(vmax))+' (rate units) | Km = '+(s.stats.km===null?'n/a':fmt(km))+' (concentration units)';
   }else if(type==='permeation')detail='Steady-state flux slope = '+fmt(fit.slope)+' (amount / area / time)';
   else if(type==='ivivc')detail='Exploratory matched-pair regression; not an IVIVC validation.';
   if(['zero-order','higuchi','hixson','permeation'].includes(type))s.stats.rateSlope=fit.slope;
  }else{
   annotation='Fit requires at least 3 distinct X values | '+used;
   detail='Transformed observations shown without a fitted line.';
  }
 }else if(type==='pk-profile'){
  const d=spec.stats;annotation='Observed Cmax = '+fmt(d.cmax)+' | Tmax = '+fmt(d.tmax)+(d.ties>1?' (first of '+d.ties+' ties)':'')+' | AUC = '+(d.auc===null?'n/a':fmt(d.auc));
  detail='AUC interval: '+fmt(d.start)+' to '+fmt(d.end)+'; concentration × time units.';
 }else if(type==='wagner-nelson'){
  annotation='ke = '+fmt(spec.stats.ke)+' | AUC0-inf = '+fmt(spec.stats.aucInfinity)+' | n = '+points.length;
  if(spec.stats.warning){warning='Estimates decrease or exceed 100%; check model and supplied inputs.';detail=warning;}
  else detail='Absorbed % = 100 × [C(t) + ke·AUC0–t] / [ke·AUC0-inf].';
 }else if(type==='particle-cdf'){
  const d=spec.stats,v=x=>x===null?'n/a':fmt(x);
  annotation='D10 = '+v(d.d10)+' | D50 = '+v(d.d50)+' | D90 = '+v(d.d90)+' | Span = '+v(d.span);
 }else annotation='Observed profile | n = '+points.length;
 if(annotation)s.texts.push(txt(annotation,92.5,20.8,2.65,'middle',0,true,163));
 if(detail)s.texts.push(txt(detail,11,24.8,2.3,'start',0,false,163));
 s.summary=annotation+(detail?' · '+detail:'')+(spec.excluded?' · '+spec.excluded+' ineligible observations excluded.':'');
 s.warning=warning;
 // Linearized model fits are descriptive; R² is not a validation or a
 // mechanism test, and R² on different transformed variables is not directly comparable.
 const footer=spec.note+(spec.fit&&fit?' R² on fitted coordinates.':'');
 return finish(s,footer,scaleCaption(s));
}
export function makeFullPageChart({type='linear',points=[],entries=[],axes=null,title='',xLabel='',yLabel='',connect=false,manual=false,bins='',parameters=[]}={}){
 const opts={axes:axes||(type==='linear'?getAutoAxes(points):null),title,xLabel,yLabel,connect,manual};
 if(isPharmaType(type))return pharmaChart(type,entries,opts,parameters);
 if(chartType(type).family==='xy')return xyChart(type,type==='linear'?points:entries,opts);
 const s=scene(type,title,entries.length),p=s.plot;
 if(!entries.length)throw Error(type==='histogram'?'Enter measurements to create a histogram.':'Enter data to create the chart.');
 if(type==='pie'){
  if(entries.length>CHART_MAX_CATEGORIES)throw Error('Use at most '+CHART_MAX_CATEGORIES+' categories.');
  if(entries.some(e=>!Number.isFinite(e.value)||e.value<0))throw Error('Pie chart values must be finite and nonnegative.');
  const total=entries.reduce((a,e)=>a+e.value,0);
  if(!(total>0))throw Error('Pie chart requires a positive total.');
  let a=-Math.PI/2;
  entries.forEach((e,i)=>{
   const b=a+Math.PI*2*e.value/total;if(b>a)sector(s,105,124,78,a,b,PALETTE[i%PALETTE.length]);a=b;
   const col=i%2,row=Math.floor(i/2),x=15+col*92,y=211+row*10;
   rect(s,x,y-3,4,4,PALETTE[i%PALETTE.length],null,0);
   s.texts.push(txt(e.label,x+6,y-.3,2.6,'start',0,true,75));
   s.texts.push(txt(fmt(e.value)+' ('+(e.value/total*100).toFixed(1)+'%)',x+6,y+3.1,2.3,'start',0,false,75));
  });
  s.stats={total};s.summary='Total: '+fmt(total)+' · '+entries.length+' categories';
  return finish(s,'Total: '+fmt(total)+' • Shares calculated from the entered values.');
 }
 if(type==='histogram'){
  const hist=histogramBins(entries.map(e=>e.value),bins);
  const yAxis=continuous(hist.counts,{count:8});
  // Frequencies are counts: never label fractional observations.
  const ymax=Math.max(1,Math.ceil(yAxis.max)),ystep=Math.max(1,Math.ceil(ymax/10));
  yAxis.min=0;yAxis.max=Math.ceil(ymax/ystep)*ystep;yAxis.ticks=Array.from({length:yAxis.max/ystep+1},(_,i)=>i*ystep);delete yAxis.intervals;
  const xAxis={min:hist.min,max:hist.max,ticks:[]};
  const stride=Math.max(1,Math.ceil(hist.counts.length/12));
  for(let i=0;i<hist.counts.length;i+=stride)xAxis.ticks.push(hist.min+hist.size*i);
  xAxis.ticks.push(hist.max);
  const b=p.y+p.height,slot=p.width/hist.counts.length;
  plainGrid(s,yAxis);
  hist.counts.forEach((v,i)=>{if(v)rect(s,p.x+i*slot,yMap(v,yAxis,p),slot,b-yMap(v,yAxis,p),'#82ACC3',INK,.22);});
  numericTicks(s,xAxis,'x');numericTicks(s,yAxis,'y');axesLabels(s,xLabel||'Measurement',yLabel||'Frequency (count)');
  s.axes={x:xAxis,y:yAxis};s.stats=hist;s.summary=hist.n+' observations · '+hist.counts.length+' equal-width bins';
  return finish(s,'n = '+hist.n+' • '+hist.counts.length+' bins • bin width = '+fmt(hist.size)+' (last bin includes upper edge).',scaleCaption(s));
 }
 const grouped=new Map();
 for(const e of entries){if(!grouped.has(e.label))grouped.set(e.label,[]);grouped.get(e.label).push(e.value);}
 if(grouped.size>CHART_MAX_CATEGORIES)throw Error('Use at most '+CHART_MAX_CATEGORIES+' groups or categories.');
 const labels=[...grouped.keys()],slot=p.width/labels.length,barW=slot*.62;
 if(labels.some(l=>widthEstimate(l,2.5)>slot-1.4)){s.categoryKey=true;p.height=158;}
 const yAxis=continuous(entries.map(e=>e.value),{zero:type==='bar',count:9});
 s.axes={y:yAxis};plainGrid(s,yAxis);numericTicks(s,yAxis,'y');categoricalLabels(s,labels);axesLabels(s,xLabel||(type==='bar'?'Category':'Group'),yLabel||'Measured value');
 if(type==='bar'){
  const base=yMap(0,yAxis,p);
  entries.forEach((e,i)=>{const y=yMap(e.value,yAxis,p),center=p.x+(i+.5)*slot;if(e.value!==0)rect(s,center-barW/2,Math.min(base,y),barW,Math.abs(base-y),PALETTE[i%PALETTE.length],INK,.25);else line(s,center-barW/2,base,center+barW/2,base,INK,.3);});
  s.summary=entries.length+' categories';return finish(s,'Each bar represents one entered value; baseline = zero.',scaleCaption(s));
 }
 const stats=[];
 labels.forEach((label,i)=>{
  const b=boxStatistics(grouped.get(label)),cx=p.x+(i+.5)*slot,half=barW/2;
  const yp=v=>yMap(v,yAxis,p),top=yp(b.q3),bottom=yp(b.q1);
  line(s,cx,yp(b.high),cx,top,INK,.35);line(s,cx,bottom,cx,yp(b.low),INK,.35);
  line(s,cx-half*.6,yp(b.high),cx+half*.6,yp(b.high),INK,.35);line(s,cx-half*.6,yp(b.low),cx+half*.6,yp(b.low),INK,.35);
  if(bottom>top)rect(s,cx-half,top,barW,bottom-top,'#A6C3D2',INK,.3);
  line(s,cx-half,yp(b.median),cx+half,yp(b.median),INK,.55);
  for(const v of b.outliers)mark(s,cx,yp(v),.7,'#FFFFFF',INK);
  stats.push({label,...b});
 });
 s.stats=stats;s.summary=labels.length+' group'+(labels.length===1?'':'s')+' · '+entries.length+' measurements';
 return finish(s,'Box: Q1–Q3 (linear interpolation) • median • Tukey whiskers (1.5 × IQR) • outliers.',scaleCaption(s));
}
