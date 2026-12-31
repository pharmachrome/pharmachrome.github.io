import {setPageMeta} from '../core/page-meta.js';
import {pageInfo} from '../core/site-content.js';
import {graphHTML,graphRowHTML} from '../core/graph-content.js';
import {readPoints,getAxes,getAutoAxes,pointInside,MAX_ROWS} from '../core/graph-model.js';
import {chartType,inputKind,parseChartRows,makeFullPageChart,CHART_MAX_CATEGORIES} from '../core/graph-charts.js';
import {graphSVG,graphPDF} from '../core/graph-export.js';
import {preparePDFScene} from '../core/graph-print.js';
import {isPharmaType} from '../core/pharma-charts.js';
function download(blob,name){
 const url=URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),60000);
}
// Keep separate temporary drafts for XY, category, histogram and box data.
// Switching between compatible chart types reuses the entered observations.
const drafts=new Map(),pharmaSettings=new Map();
let lastType='linear';
export function render(container){
 setPageMeta(pageInfo('/graph/'));
 container.classList.add('is-wide');
 container.innerHTML=graphHTML();
 const el=id=>container.querySelector('#graph-'+id);
 const rows=el('rows'),controls=el('controls'),preview=el('preview'),status=el('status'),selector=el('type');
 let type=lastType,disposed=false,busy=false,valid=false,printScene=null,axes=getAxes();
 const scaleIds=['x-step','y-step'];
 controls.disabled=false;
 function announce(message,error=false){status.textContent=message;status.classList.toggle('is-error',error);}
 function updateButtons(){
  el('add').disabled=busy||rows.rows.length>=MAX_ROWS;
  el('remove').disabled=busy||rows.rows.length<=3;
  el('pdf').disabled=busy||!valid;
  el('svg').disabled=busy||!valid;
  el('pdf-layout').disabled=busy;
  controls.disabled=busy;
  scaleIds.forEach(id=>el(id).disabled=busy||type!=='linear'||!el('manual').checked);
 }
 function rowValues(){
  return Array.from(rows.rows).map(tr=>{
   const x=tr.querySelector('.graph-x'),y=tr.querySelector('.graph-y');
   return {x:x.value,y:y?.value||'',badInput:x.validity.badInput||!!y?.validity.badInput};
  });
 }
 function scaleValues(){return {xStep:el('x-step').value,yStep:el('y-step').value};}
 function saveDraft(){
  lastType=type;
  drafts.set(chartType(type).family,{rows:rowValues(),title:el('title').value,xLabel:el('x-label').value,yLabel:el('y-label').value,connect:el('connect').checked,manual:el('manual').checked,scale:scaleValues(),scaleOpen:el('scale').open,bins:el('bins').value,printPreview:el('print-preview').checked,pdfLayout:el('pdf-layout').value,params:[el('param-a').value,el('param-b').value]});
  if(isPharmaType(type))pharmaSettings.set(type,{title:el('title').value,xLabel:el('x-label').value,yLabel:el('y-label').value,params:[el('param-a').value,el('param-b').value]});
 }
 function loadDraft(draft=null,{reset=false}={}){
  const saved=draft?.rows||[{x:'',y:''},{x:'',y:''},{x:'',y:''}];
  rows.innerHTML=saved.map((_,i)=>graphRowHTML(i,type)).join('');
  Array.from(rows.rows).forEach((tr,i)=>{
   tr.querySelector('.graph-x').value=saved[i].x;
   const y=tr.querySelector('.graph-y');if(y)y.value=saved[i].y;
  });
  const labels=isPharmaType(type)?(reset?null:pharmaSettings.get(type)):draft;
  el('title').value=labels?.title||'';el('x-label').value=labels?.xLabel||'';el('y-label').value=labels?.yLabel||'';
  el('param-a').value=labels?.params?.[0]||'';el('param-b').value=labels?.params?.[1]||'';
  el('connect').checked=!!draft?.connect;el('manual').checked=!!draft?.manual;
  el('x-step').value=draft?.scale.xStep||'1';el('y-step').value=draft?.scale.yStep||'1';
  el('scale').open=!!draft?.scaleOpen;el('bins').value=draft?.bins||'';el('print-preview').checked=!!draft?.printPreview;el('pdf-layout').value=draft?.pdfLayout==='fit'?'fit':'metric';
  axes=getAxes();
 }
 function updateMode(){
  const meta=chartType(type),family=inputKind(type),isXY=family==='xy',hist=family==='hist',pie=type==='pie',pharma=isPharmaType(type);
  el('help').textContent=chartType(type).help;
  el('input-title').textContent=isXY?'Coordinates':'Data';
  el('col-x').textContent=meta.xHeader||(isXY?'X-axis':hist?'Measurement':family==='box'?'Group':'Category');
  el('col-y').textContent=meta.yHeader||(isXY?'Y-axis':'Value');el('col-y').hidden=hist;
  el('bins-wrap').hidden=!hist;
  el('scale').hidden=type!=='linear';
  el('pdf-layout-wrap').hidden=!isXY;
  el('connect-wrap').hidden=!isXY||type==='calibration'||pharma;
  const params=meta.params||[];el('pharma-params').hidden=!params.length;
  for(const [i,key] of ['a','b'].entries()){
   el('param-'+key).hidden=i>=params.length;el('param-'+key+'-label').hidden=i>=params.length;
   if(params[i]){el('param-'+key+'-label').textContent=params[i].label;el('param-'+key).placeholder=params[i].placeholder;}
  }
  el('x-label').placeholder=meta.xDefault||'e.g. Time (min)';el('y-label').placeholder=meta.yDefault||'e.g. Drug released (%)';
  el('x-label-caption').textContent=pharma?'Displayed X-axis label (optional)':'X-axis label (include units)';
  el('y-label-caption').textContent=pharma?'Displayed Y-axis label (optional)':'Y-axis label (include units)';
  for(const id of ['x-label','y-label','x-label-caption','y-label-caption'])el(id).hidden=pie;
  el('limit').textContent='Up to '+MAX_ROWS+' rows.'+(family==='category'||family==='box'?' Up to '+CHART_MAX_CATEGORIES+' categories or groups.':type==='linear'?' Nonnegative whole numbers and decimals.':'');
 }
 function drawPreview(){
  const full=el('print-preview').checked;
  const selected=full&&printScene?preparePDFScene(printScene,el('pdf-layout').value):printScene;
  if(selected)preview.innerHTML=graphSVG(selected,{preview:true,fullPage:full});
  else preview.innerHTML='<div class="graph-empty">Enter valid data to preview this chart.</div>';
 }
 function refresh(){
  if(disposed)return;
  const entered=rowValues(),hasData=entered.some(r=>r.x.trim()||r.y.trim()||r.badInput);
  const opts={type,title:el('title').value,xLabel:el('x-label').value,yLabel:el('y-label').value,connect:el('connect').checked,bins:el('bins').value,parameters:[el('param-a').value,el('param-b').value]};
  let error='',message='',count=0;
  printScene=null;
  if(type==='linear'){
   const {points,errors}=readPoints(entered);error=errors[0]||'';
   try{
    if(el('manual').checked)axes=getAxes(scaleValues());
    else{
     axes=getAutoAxes(entered);
     el('x-step').value=String(axes.x.step);el('y-step').value=String(axes.y.step);
    }
   }catch(e){error=error||e.message;}
   const inRange=points.filter(p=>pointInside(p,axes));
   if(inRange.length!==points.length)error=error||'A coordinate is outside the selected manual scale. Disable manual scales to fit the data automatically.';
   const data={...opts,points:inRange,axes,connect:opts.connect&&!error};
   printScene=makeFullPageChart({...data,manual:el('manual').checked});
   el('scale-summary').textContent='X: 0–'+axes.x.end+' · Y: 0–'+axes.y.end+(el('manual').checked?' · manual range':' · auto range');
   count=inRange.length;
   message=count?count+' plotted coordinate pair'+(count===1?'':'s')+'.':'Enter coordinates, or download the blank graph paper.';
  }else{
   const {entries,errors}=parseChartRows(type,entered);error=errors[0]||'';count=entries.length;
   const blankAllowed=['loglog','semilogx','semilogy'].includes(type);
   try{
    if(entries.length||blankAllowed||type==='calibration'){
     printScene=makeFullPageChart({...opts,entries,connect:opts.connect&&!error});
     el('scale-summary').textContent=printScene.summary||chartType(type).label;
    }else el('scale-summary').textContent=chartType(type).label;
   }catch(e){if(hasData)error=error||e.message;el('scale-summary').textContent=chartType(type).label;}
   if(!hasData&&!blankAllowed)message='Enter data to create the chart.';
   else if(!count&&blankAllowed)message='Enter coordinates, or download blank logarithmic graph paper.';
   else if(printScene)message=printScene.summary;
  }
  valid=!error&&!!printScene&&(type!=='calibration'||count>=2);
  // Empty-data charts must not export a misleading blank result.
  if(!hasData&&!['linear','loglog','semilogx','semilogy'].includes(type))valid=false;
  drawPreview();announce(error||message,!!error);updateButtons();saveDraft();
 }
 function addRow(){
  if(rows.rows.length>=MAX_ROWS)return;
  rows.insertAdjacentHTML('beforeend',graphRowHTML(rows.rows.length,type));
  refresh();rows.lastElementChild.querySelector('.graph-x').focus();
 }
 el('add').addEventListener('click',addRow);
 el('remove').addEventListener('click',()=>{
  if(rows.rows.length<=3)return;
  const last=rows.lastElementChild;
  if((last.querySelector('.graph-x').value||last.querySelector('.graph-y')?.value)&&!confirm('Remove the last row?'))return;
  last.remove();refresh();
 });
 el('reset').addEventListener('click',()=>{
  if(rowValues().some(r=>r.x||r.y)&&!confirm('Clear all rows and graph settings?'))return;
  loadDraft(null,{reset:true});updateMode();refresh();
 });
 selector.addEventListener('change',()=>{
  const next=chartType(selector.value).id;
  if(next===type)return;
  const family=chartType(type).family;
  saveDraft();type=next;
  if(chartType(type).family!==family)loadDraft(drafts.get(chartType(type).family));
  else{
   // Regenerate inputs so their type, limits and accessibility labels follow
   // the selected graph while preserving the user's numeric observations.
   const saved=drafts.get(family);loadDraft(saved);
  }
  updateMode();refresh();
 });
 controls.addEventListener('input',e=>{if(e.target!==selector)refresh();});
 el('manual').addEventListener('change',refresh);
 el('connect').addEventListener('change',refresh);
 el('print-preview').addEventListener('change',()=>{drawPreview();saveDraft();});
 el('pdf-layout').addEventListener('change',()=>{drawPreview();saveDraft();});
 const filename=ext=>type==='linear'?'pharmachrome-graph.'+ext:'pharmachrome-'+type+'.'+ext;
 el('svg').addEventListener('click',()=>{
  if(!valid||!printScene)return;
  download(new Blob([graphSVG(printScene)],{type:'image/svg+xml;charset=utf-8'}),filename('svg'));
  announce('SVG prepared. Check your browser downloads.');
 });
 el('pdf').addEventListener('click',async()=>{
  if(!valid||!printScene||busy)return;
  busy=true;updateButtons();announce('Preparing full-page A4 PDF…');
  try{
   const pdf=await graphPDF(printScene,{layout:el('pdf-layout').value});
   if(!disposed){download(pdf,filename('pdf'));announce('A4 PDF prepared. Print using Actual size (100%).');}
  }catch(e){if(!disposed)announce(e.message||'Could not generate the PDF. Try SVG download.',true);}
  finally{busy=false;if(!disposed)updateButtons();}
 });
 selector.value=type;loadDraft(drafts.get(chartType(type).family));updateMode();
 container._graphCleanup=()=>{disposed=true;};
 refresh();
}
