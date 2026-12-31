// Educational pharmaceutical graph transformations. The raw entries are
// retained; transformed values are computed only for the chosen plot.
const RELEASE='Drug release kinetics / NDDS';
const PK='Biopharmaceutics / pharmacokinetics';
const CHARACTER='Drug delivery characterization';
const releaseHelp='Enter time and cumulative percent released, normalized to the total releasable amount (100% = M∞). ';
const release=(id,label,help,xDefault,yDefault)=>({id,label,group:RELEASE,family:'release',input:'xy',xHeader:'Time',yHeader:'Release (%)',help:releaseHelp+help,xDefault,yDefault});
const pk=(id,label,family,help,xHeader,yHeader,xDefault,yDefault,params=[])=>({id,label,group:PK,family,input:'xy',help,xHeader,yHeader,xDefault,yDefault,params});
export const PHARMA_TYPES=Object.freeze([
 release('dissolution','Dissolution / cumulative drug release','Displays the observed release profile in time order.','Time','Cumulative release (%)'),
 release('zero-order','Zero-order release kinetics','Plots cumulative release (%) versus time.','Time (t)','Cumulative release (%)'),
 release('first-order','First-order release kinetics','Plots log10(100 − release %). Fully released observations are excluded from the logarithmic fit.','Time (t)','log10(% remaining)'),
 release('higuchi','Higuchi release kinetics','Plots release (%) versus square root of time.','Square root of time','Cumulative release (%)'),
 release('peppas','Korsmeyer–Peppas release kinetics','Plots log10(fraction released) versus log10(time), using only positive time and 0 < release ≤ 60%.','log10(time)','log10(Mt / M_inf)'),
 release('hixson','Hixson–Crowell release kinetics','Plots the cube-root difference of initial and remaining percentages.','Time (t)','Cube-root difference, %^(1/3)'),
 release('weibull','Weibull release kinetics','Plots log10[-ln(1 − fraction released)] versus log10(time), assuming zero lag time. Requires 0 < release < 100% and positive time.','log10(time)','log10[-ln(1 − F)]'),
 pk('pk-profile','Plasma concentration–time (AUC)','pk-profile','Enter observed time and concentration pairs. Calculates observed Cmax, Tmax and linear-trapezoidal AUC over the entered interval.','Time','Concentration','Time','Plasma concentration'),
 pk('pk-terminal','Terminal elimination (log concentration)','pk-terminal','Enter only the selected positive terminal log-linear concentrations. Reports apparent terminal rate and half-life when the fitted slope is negative. No automatic terminal-point selection.','Time','Concentration','Time','log10(plasma concentration)'),
 pk('urine-rate','Urinary excretion rate plot','urine-rate','Enter collection interval midpoints and positive average excretion rates (amount divided by interval duration). Use the selected elimination-phase observations.','Midpoint time','Excretion rate','Collection midpoint time','log10(urinary excretion rate)'),
 pk('sigma-minus','Urinary excretion sigma-minus plot','sigma-minus','Enter time and cumulative urinary amount, plus the independently established total amount ultimately excreted.','Time','Cumulative amount','Time','log10(Ae_inf − Ae(t))',[{label:'Total amount ultimately excreted (Ae∞)',placeholder:'e.g. 100'}]),
 pk('wagner-nelson','Wagner–Nelson absorption profile','wagner-nelson','For baseline-corrected extravascular, one-compartment data with first-order elimination. Enter an actual zero-time, zero-concentration observation, independently established ke and total AUC0–∞ in consistent time/concentration units.','Time','Concentration','Time','Estimated fraction absorbed (%)',[{label:'Elimination rate constant ke (1 / time unit)',placeholder:'e.g. 0.1'},{label:'Total AUC0–∞ (concentration × time)',placeholder:'e.g. 50'}]),
 pk('michaelis-menten','Michaelis–Menten (observed elimination rate)','saturable','Enter concentration and the corresponding observed elimination (or initial reaction) rate. Plots the raw saturable-rate observations; switch to Lineweaver–Burk for reciprocal-fit estimates.','Concentration','Rate','Concentration','Observed rate'),
 pk('lineweaver-burk','Lineweaver–Burk (reciprocal rate plot)','saturable','Uses positive concentration and rate values to fit 1/rate versus 1/concentration. Zero values are excluded. Reciprocal fits are exploratory, not a substitute for direct nonlinear fitting.','Concentration','Rate','1 / concentration','1 / rate'),
 pk('ivivc','In vitro–in vivo correlation (IVIVC)','ivivc','Enter matched in vitro fraction dissolved (%) and in vivo fraction absorbed (%), obtained independently. A correlation plot alone does not validate Level A IVIVC.','Dissolved (%)','Absorbed (%)','In vitro dissolved (%)','In vivo absorbed (%)'),
 {id:'permeation',label:'Permeation / steady-state flux',group:CHARACTER,family:'permeation',input:'xy',xHeader:'Time',yHeader:'Amount / area',xDefault:'Time',yDefault:'Cumulative amount per unit area',help:'Enter cumulative permeated amount per unit area, with consistent units. For steady-state flux estimation, supply only the selected linear region.'},
 {id:'particle-cdf',label:'Cumulative particle-size distribution',group:CHARACTER,family:'particle-cdf',input:'xy',xHeader:'Diameter',yHeader:'Undersize (%)',xDefault:'Particle diameter',yDefault:'Cumulative undersize (%)',help:'Enter positive particle diameter and cumulative undersize percent using a single distribution basis (mass, volume or number). Estimates D10, D50, D90 by interpolation on log diameter; no extrapolation.'}
]);
const byId=new Map(PHARMA_TYPES.map(t=>[t.id,t]));
export const isPharmaType=id=>byId.has(id);
const percentType=id=>byId.get(id)?.family==='release'||id==='ivivc'||id==='particle-cdf';
const bounded=v=>Number.isFinite(v)&&Math.abs(v)<=1e12&&(v===0||Math.abs(v)>=1e-12);
export function parsePharmaRows(type,rows){
 const entries=[],errors=[];
 for(let i=0;i<rows.length;i++){
  const row=rows[i],a=String(row.x??'').trim(),b=String(row.y??'').trim(),prefix='Row '+(i+1)+': ';
  if(row.badInput){errors.push(prefix+'enter a valid number.');continue;}
  if(!a&&!b)continue;
  if(!a||!b){errors.push(prefix+'enter both values.');continue;}
  const x=Number(a),y=Number(b);
  if(!bounded(x)||!bounded(y)||x<0||y<0){errors.push(prefix+'enter nonnegative finite measurements (nonzero magnitude 1e-12 to 1e12).');continue;}
  if((percentType(type)&&y>100)||(type==='ivivc'&&x>100)){errors.push(prefix+'percentages must be between 0 and 100.');continue;}
  if(type==='particle-cdf'&&x<=0){errors.push(prefix+'diameter must be positive.');continue;}
  if((type==='pk-terminal'||type==='urine-rate')&&y<=0){errors.push(prefix+'logarithms require positive measurements.');continue;}
  entries.push({x,y});
 }
 return {entries,errors};
}
function sortedUnique(points,requireMonotoneY=false){
 const p=points.map(v=>({...v})).sort((a,b)=>a.x-b.x);
 for(let i=1;i<p.length;i++){
  if(p[i].x===p[i-1].x)throw Error('Use one observation per time or diameter; repeated X values are not accepted for this profile.');
  if(requireMonotoneY&&p[i].y<p[i-1].y)throw Error('Cumulative measurements must not decrease as X increases.');
 }
 return p;
}
function positiveParam(value,name){
 if(String(value??'').trim()===''||!(Number(value)>0)||!Number.isFinite(Number(value)))throw Error('Enter a finite positive '+name+'.');
 return Number(value);
}
export function observedPK(points){
 const p=sortedUnique(points);
 if(!p.length)throw Error('Enter observed concentrations.');
 let auc=0,cmax=p[0].y,tmax=p[0].x,ties=0;
 const cumulative=[0];
 for(let i=0;i<p.length;i++){
  if(i){auc+=(p[i].x-p[i-1].x)*(p[i].y+p[i-1].y)/2;cumulative.push(auc);}
  if(p[i].y>cmax){cmax=p[i].y;tmax=p[i].x;ties=1;}else if(p[i].y===cmax)ties++;
 }
 return {points:p,auc:p.length>1?auc:null,cmax,tmax,ties,start:p[0].x,end:p[p.length-1].x,cumulative};
}
export function wagnerNelson(points,ke,aucInfinity){
 ke=positiveParam(ke,'ke');aucInfinity=positiveParam(aucInfinity,'AUC0–∞');
 const pk=observedPK(points),p=pk.points;
 if(p.length<2||p[0].x!==0||p[0].y!==0)throw Error('Wagner–Nelson requires at least two observations, including an observed (0,0) baseline.');
 if(pk.auc>aucInfinity*(1+1e-10))throw Error('Observed AUC exceeds the entered total AUC0–∞; check units and input.');
 const absorbed=p.map((v,i)=>({x:v.x,y:100*(v.y/ke+pk.cumulative[i])/aucInfinity}));
 if(absorbed.some(v=>!Number.isFinite(v.y)))throw Error('Absorption estimates are outside the numerical range; check inputs.');
 const warning=absorbed.some((v,i)=>v.y>100+1e-8||(i>0&&v.y<absorbed[i-1].y-1e-8));
 return {points:absorbed,ke,aucInfinity,warning};
}
export function particlePercentiles(points){
 const p=sortedUnique(points,true);
 function estimate(target){
  if(target<p[0].y||target>p.at(-1).y)return null;
  for(let i=0;i<p.length;i++){
   if(p[i].y===target)return p[i].x;
   if(i&&p[i-1].y<target&&p[i].y>target){
    const f=(target-p[i-1].y)/(p[i].y-p[i-1].y);
    return 10**(Math.log10(p[i-1].x)+f*(Math.log10(p[i].x)-Math.log10(p[i-1].x)));
   }
  }
  return null;
 }
 const d10=estimate(10),d50=estimate(50),d90=estimate(90);
 const span=d10!==null&&d50!==null&&d90!==null?(d90-d10)/d50:null;
 return {points:p,d10,d50,d90,span};
}
export function releaseTransform(type,entries){
 const points=[];let excluded=0;
 for(const {x:t,y:q} of entries){
  const F=q/100;
  if(type==='first-order'&&q===100||type==='peppas'&&(t<=0||q<=0||q>60)||type==='weibull'&&(t<=0||q<=0||q>=100)){excluded++;continue;}
  if(type==='first-order')points.push({x:t,y:Math.log10(100-q)});
  else if(type==='higuchi')points.push({x:Math.sqrt(t),y:q});
  else if(type==='peppas')points.push({x:Math.log10(t),y:Math.log10(F)});
  else if(type==='hixson')points.push({x:t,y:Math.cbrt(100)-Math.cbrt(100-q)});
  else if(type==='weibull')points.push({x:Math.log10(t),y:Math.log10(-Math.log1p(-F))});
  else points.push({x:t,y:q});
 }
 return {points,excluded};
}
export function preparePharmaChart(type,entries,params=[]){
 if(!entries.length)throw Error('Enter observations to create this pharmaceutical graph.');
 const checked=parsePharmaRows(type,entries);if(checked.errors.length)throw Error(checked.errors[0]);
 const meta=byId.get(type);
 const spec={points:entries.map(p=>({...p})),fit:false,connect:false,percentX:false,percentY:false,logX:false,excluded:0,note:'',detail:'',stats:{},rawCount:entries.length};
 if(meta.family==='release'){
  if(type==='dissolution'){
   spec.points=sortedUnique(entries);spec.connect=true;spec.percentY=true;
   spec.note='Observed cumulative release profile; 100% represents total releasable amount.';
  }else{
   const {points,excluded}=releaseTransform(type,entries);
   spec.points=points;spec.excluded=excluded;spec.fit=true;spec.percentY=['zero-order','higuchi'].includes(type);
   spec.note=type==='peppas'?'Positive time and 0 < F <= 0.60 only; F = cumulative release / 100.':
     type==='first-order'?'Y = log10(100 − cumulative release %); 100% releases excluded.':
     type==='weibull'?'Y = log10[-ln(1 − F)]; zero lag assumed; exclude t <= 0, F = 0 or 1.':
     type==='hixson'?'Y = cube root(100) − cube root(100 − release %).':
     type==='higuchi'?'X = square root of time; Y = cumulative release %.':
     'X = time; Y = cumulative release %.';
  }
 }else if(type==='pk-profile'){
  const pk=observedPK(entries);spec.points=pk.points;spec.connect=true;spec.stats=pk;
  spec.note='Observed AUC over the entered interval by linear trapezoids; no extrapolation.';
 }else if(type==='pk-terminal'||type==='urine-rate'){
  const p=sortedUnique(entries);
  spec.points=p.map(v=>({x:v.x,y:Math.log10(v.y)}));spec.fit=true;
  spec.note=type==='pk-terminal'?'Fit selected terminal log10 concentrations only; not automatic phase selection.':'Fit log10(average excretion rate) vs collection midpoint; selected phase only.';
 }else if(type==='sigma-minus'){
  const total=positiveParam(params[0],'total urinary amount Ae∞'),p=sortedUnique(entries,true);
  if(p.some(v=>v.y>total))throw Error('Cumulative urinary amount exceeds entered Ae∞.');
  spec.points=p.filter(v=>v.y<total).map(v=>({x:v.x,y:Math.log10(total-v.y)}));spec.excluded=p.length-spec.points.length;spec.fit=true;spec.stats={total};
  spec.note='Y = log10(Ae_inf − Ae(t)); zero remaining amounts are excluded.';
 }else if(type==='wagner-nelson'){
  const wn=wagnerNelson(entries,params[0],params[1]);spec.points=wn.points;spec.connect=true;spec.percentY=wn.points.every(p=>p.y<=100);spec.stats=wn;
  spec.note='One-compartment, first-order elimination assumptions; linear-trapezoidal partial AUC.';
 }else if(type==='michaelis-menten'){
  spec.points=sortedUnique(entries);spec.connect=true;
  spec.note='Observed concentration–rate curve; not a nonlinear fitted model.';
 }else if(type==='lineweaver-burk'){
  spec.points=entries.filter(p=>p.x>0&&p.y>0).map(p=>({x:1/p.x,y:1/p.y}));
  spec.excluded=entries.length-spec.points.length;spec.fit=true;
  spec.note='Y = 1/rate; X = 1/concentration. Zero quantities excluded; reciprocal fitting.';
 }else if(type==='ivivc'){
  spec.fit=true;spec.percentX=true;spec.percentY=true;spec.note='Matched dissolved and absorbed fractions; correlation alone is not validated IVIVC.';
 }else if(type==='permeation'){
  spec.fit=true;spec.note='Slope of user-selected steady-state cumulative permeation per area vs time.';
 }else if(type==='particle-cdf'){
  const stats=particlePercentiles(entries);spec.points=stats.points;spec.stats=stats;spec.connect=true;spec.percentY=true;spec.logX=true;
  spec.note='Percentiles interpolated on logarithmic diameter; no extrapolation beyond observations.';
 }
 if(!spec.points.length)throw Error('No eligible observations for this transformation. Check the graph-specific input conditions.');
 return spec;
}
