import {setPageMeta} from '../core/page-meta.js';
import {pageInfo} from '../core/site-content.js';
import {scientificHTML,scientificKey} from '../core/scientific-content.js';
import {createScientificCalculator,formatScientific} from '../core/scientific-model.js';
const KEYS={'+':'add','-':'subtract','*':'multiply','/':'divide','^':'power','(':'open',')':'close','.':'decimal','%':'percent','!':'factorial','Enter':'equals','=':'equals','Escape':'clear','Backspace':'back'};
export function render(container){
 setPageMeta(pageInfo('/scientific-calculator/'));
 container.classList.add('is-wide');container.innerHTML=scientificHTML();
 const calc=createScientificCalculator(),el=id=>container.querySelector('#sc-'+id);
 const calculator=container.querySelector('.sc-calculator');
 function draw(state){
  el('expression').textContent=state.solved?state.previous+' =':state.error?'Check expression':'';
  el('result').textContent=state.display;
  el('mode-status').textContent=state.angle;
  el('memory-status').textContent=state.memorySet?'M: '+formatScientific(state.memory):'';
  el('error').textContent=state.error;
  for(const mode of ['DEG','RAD'])calculator.querySelector('[data-sc-key="'+mode+'"]').setAttribute('aria-pressed',String(state.angle===mode));
 }
 const press=id=>draw(calc.press(id));
 calculator.addEventListener('click',e=>{const button=e.target.closest('[data-sc-key]');if(button)press(button.dataset.scKey);});
 const select=el('function');
 select.addEventListener('change',()=>{
  const k=scientificKey(select.value);
  el('function-name').textContent=k.name+' ('+k.symbol+')';
  el('function-description').textContent=k.explanation;
  el('function-example').textContent=k.example;
 });
 const keyboard=e=>{
  if(e.ctrlKey||e.metaKey||e.altKey||e.defaultPrevented||e.target?.matches?.('input, textarea, select, [contenteditable]'))return;
  if(e.key==='Enter'&&e.target?.matches?.('button, a'))return; // native controls activate normally
  const id=/^\d$/.test(e.key)?e.key:KEYS[e.key];
  if(!id)return;
  e.preventDefault();press(id);
 };
 document.addEventListener('keydown',keyboard);
 container._scientificCleanup=()=>document.removeEventListener('keydown',keyboard);
 draw(calc.snapshot());
}
