// Lightweight document double for testing the actual graph form's handlers.
// This checks type switching, drafts and validation without a browser runtime.
import assert from 'node:assert/strict';
import {render} from '../js/sections/graph.js';

class Element {
 constructor(){this.value='';this.checked=false;this.hidden=false;this.disabled=false;this.open=false;this.textContent='';this.innerHTML='';this.handlers={};this.validity={badInput:false};this.classList={add(){},toggle(){}};}
 addEventListener(event,cb){(this.handlers[event]??=[]).push(cb);}
 fire(event,target=this){for(const cb of this.handlers[event]||[])cb({target});}
 setAttribute(){}
 focus(){}
}
class Row {
 constructor(parent,html){this.parent=parent;this.x=new Element();this.y=html.includes('class="graph-y"')?new Element():null;}
 querySelector(q){return q==='.graph-x'?this.x:this.y;}
 remove(){this.parent.rows.splice(this.parent.rows.indexOf(this),1);}
}
class Rows extends Element{
 constructor(){super();this.rows=[];}
 set innerHTML(html){this.rows=Array.from(String(html).matchAll(/<tr>(.*?)<\/tr>/gs),m=>new Row(this,m[0]));this.html=html;}
 get innerHTML(){return this.html;}
 insertAdjacentHTML(_where,html){this.rows.push(new Row(this,html));}
 get lastElementChild(){return this.rows.at(-1);}
}
const elements=new Map();
const get=id=>{if(!elements.has(id))elements.set(id,id==='rows'?new Rows():new Element());return elements.get(id);};
const container={classList:{add(){}},set innerHTML(html){this.html=html;},querySelector(q){return get(q.replace('#graph-',''));}};
globalThis.document={head:{querySelector:()=>new Element(),appendChild(){}},getElementById:()=>null,createElement:()=>new Element()};
globalThis.confirm=()=>true;
render(container);
const input=()=>get('controls').fire('input');
const pick=type=>{get('type').value=type;get('type').fire('change');};
const value=(i,x,y='')=>{const r=get('rows').rows[i];r.x.value=String(x);if(r.y)r.y.value=String(y);};
const enabled=()=>!get('pdf').disabled&&!get('svg').disabled;
assert.equal(get('rows').rows.length,3);
assert.ok(enabled()); // blank metric graph downloadable
value(0,11,7);input();
assert.match(get('scale-summary').textContent,/X: 0–12.*Y: 0–10/);
assert.ok(enabled());
get('print-preview').checked=true;get('print-preview').fire('change');
assert.match(get('preview').innerHTML,/viewBox="0 0 210 297"/);
assert.equal(get('pdf-layout').value,'metric');
assert.match(get('preview').innerHTML,/Exact metric\/logarithmic ruling/);
assert.doesNotMatch(get('preview').innerHTML,/Verify the 20 mm check square/);
get('pdf-layout').value='fit';get('pdf-layout').fire('change');
assert.match(get('preview').innerHTML,/Proportionally enlarged ruling/);
get('pdf-layout').value='metric';get('pdf-layout').fire('change');
pick('semilogy');
value(0,0,0);input();
assert.match(get('status').textContent,/strictly positive/);assert.ok(!enabled());
value(0,0,100);input();assert.ok(enabled());
pick('calibration');assert.ok(!enabled());value(0,1,3);value(1,2,5);input();
assert.ok(enabled());assert.match(get('scale-summary').textContent,/R² = 1/);
pick('bar');assert.ok(!enabled());value(0,'Control',2);value(1,'Treatment',4);input();assert.ok(enabled());
pick('pie');assert.ok(enabled());assert.match(get('scale-summary').textContent,/Total: 6/);
value(0,'Control',-1);input();assert.ok(!enabled());value(0,'Control',2);input();
pick('histogram');assert.ok(!enabled());assert.equal(get('rows').rows[0].y,null);
value(0,1);value(1,2);value(2,3);get('bins').value='2';input();
assert.ok(enabled());assert.match(get('scale-summary').textContent,/3 observations.*2 equal-width bins/);
pick('box');value(0,'Batch A',1);value(1,'Batch A',2);value(2,'Batch A',3);input();assert.ok(!enabled());
get('add').fire('click');value(3,'Batch A',4);input();assert.ok(enabled());
pick('linear');assert.equal(get('rows').rows[0].x.value,'1');assert.equal(get('rows').rows[0].y.value,'3');assert.ok(enabled());
pick('pie');assert.equal(get('rows').rows[0].x.value,'Control');assert.equal(get('rows').rows[1].y.value,'4');
assert.ok(enabled());
// Reuse untransformed time/release observations across kinetic modes.
pick('dissolution');value(0,0,0);value(1,1,10);value(2,4,20);get('add').fire('click');value(3,9,30);input();assert.ok(enabled());
pick('higuchi');assert.ok(enabled());assert.match(get('scale-summary').textContent,/kH = 10/);
pick('peppas');assert.ok(enabled());assert.match(get('scale-summary').textContent,/Release exponent n = 0.5/);
assert.equal(get('rows').rows[2].x.value,'4');
pick('sigma-minus');value(0,0,0);value(1,1,10);value(2,2,20);input();assert.ok(!enabled());
get('param-a').value='100';input();assert.ok(enabled());assert.match(get('scale-summary').textContent,/Ae_inf = 100/);
pick('wagner-nelson');value(0,0,0);value(1,1,2);value(2,2,1);get('param-a').value='1';get('param-b').value='5';input();assert.ok(enabled());
pick('sigma-minus');assert.equal(get('param-a').value,'100');assert.ok(enabled());
pick('dissolution');assert.equal(get('rows').rows[2].y.value,'20');assert.ok(enabled());
container._graphCleanup();
console.log('PASS: graph form handlers, type-specific rows, automatic scaling, print preview, validation and compatible data drafts (document double).');
