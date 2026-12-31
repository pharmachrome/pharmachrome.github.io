import assert from 'node:assert/strict';
import {evaluateScientific as calc,createScientificCalculator} from '../js/core/scientific-model.js';
import {SCI_KEYS,SCI_ROWS,MEMORY_KEYS,ANGLE_KEYS,scientificHTML,scientificKey} from '../js/core/scientific-content.js';
import {sectionNavHTML} from '../js/core/section-nav.js';
const near=(a,b,tol=1e-11)=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),a+' != '+b);
for(const [e,v] of [
 ['2+3×4',14],['(2+3)×4',20],['12÷4+2',5],['−2^2',-4],['(−2)^2',4],['2^3^2',512],['2^−3',.125],
 ['sqrt(81)',9],['cbrt(−27)',-3],['sqr(5)',25],['cube(4)',64],['inv(4)',.25],['abs(−7)',7],['5!',120],['0!',1],
 ['log(1000)',3],['ln(e)',1],['exp(0)',1],['tenpow(2)',100],['1.2E−3',.0012],['200×10%',20],['17 mod 5',2],
 ['sin(30)',.5],['cos(60)',.5],['tan(45)',1],['asin(.5)',30],['acos(.5)',60],['atan(1)',45],['2π',2*Math.PI],['2(3+4)',14],['5−−3',8]
])near(calc(e),v);
near(calc('sin(π/6)',{angle:'RAD'}),.5);
near(calc('asin(0.5)',{angle:'RAD'}),Math.PI/6);
near(calc('Ans×4',{answer:5}),20);
for(const e of ['1/0','sqrt(-1)','log(0)','ln(-3)','asin(2)','tan(90)','(-1)!','171!','2.5!','1E','2.3.4','2+','(2+3','2+3)','1e308*1e308','alert(1)','2;3','3 mod 0'])assert.throws(()=>calc(e),Error,e);
const make=keys=>{const c=createScientificCalculator();for(const k of keys)c.press(k);return c;};
const run=(keys,expected)=>{const c=make(keys),s=c.snapshot();assert.equal(s.error,'',keys.join(' '));near(s.result,expected);return c;};
run(['2','add','3','multiply','4','equals'],14);
run(['sin','3','0','equals'],.5);
run(['9','sqrt','equals'],3);
run(['2','add','9','sqrt','equals'],5);
run(['1','decimal','2','ee','subtract','3','equals'],.0012);
run(['2','power','subtract','3','equals'],.125);
run(['5','subtract','subtract','3','equals'],8);
run(['RAD','sin','pi','divide','6','equals'],.5);
run(['3','square','sqrt','equals'],3);
run(['6','sign','equals'],-6);
run(['6','sign','sign','equals'],6);
run(['2','decimal','add','3','equals'],5);
run(['1','2','3','back','equals'],12);
run(['2','add','3','equals','multiply','4','equals'],20);
run(['2','add','3','equals','clear','ans','multiply','4','equals'],20);
run(['8','add','2','equals','MS','clear','3','M+','clear','MR','equals'],13);
run(['8','add','2','equals','MS','clear','3','M-','clear','MR','equals'],7);
assert.equal(make(['3','MS','MC']).snapshot().memorySet,false);
assert.match(make(['1','divide','0','equals']).snapshot().error,/zero/);
assert.equal(make(['sin','3','0','equals']).snapshot().previous,'sin(30)');
const ids=[...ANGLE_KEYS,...MEMORY_KEYS,...SCI_ROWS.flat()];
assert.equal(ids.length,SCI_KEYS.length);assert.equal(new Set(ids).size,ids.length);
for(const id of ids){const k=scientificKey(id);assert.equal(k.id,id);assert.ok(k.explanation&&k.example);assert.ok(scientificHTML().includes('data-sc-key="'+id+'"'));assert.ok(scientificHTML().includes('value="'+id+'"'));}
assert.match(sectionNavHTML('drug-sheets'),/← Molecular weight.*Graph paper →/);
assert.match(sectionNavHTML('graph'),/← Drug sheets.*Scientific calculator →/);
assert.match(sectionNavHTML('scientific'),/← Graph paper.*Home →/);
console.log('PASS: 52 keypad controls with explanations, safe expression parser, precedence, logarithms, powers, roots, angle modes, scientific notation, memory, error handling, and navigation.');

// Drive the production UI handlers, without requiring a browser installation.
const {render}=await import('../js/sections/scientific-calculator.js');
class TestElement{
 constructor(){this.handlers={};this.textContent='';this.value='';this.attrs={};this.classList={add(){}};this.children=new Map();}
 querySelector(q){if(!this.children.has(q))this.children.set(q,new TestElement());return this.children.get(q);}
 addEventListener(name,fn){this.handlers[name]=fn;}
 removeEventListener(name,fn){assert.equal(this.handlers[name],fn);delete this.handlers[name];}
 setAttribute(name,value){this.attrs[name]=value;}
}
const doc=new TestElement();doc.head=new TestElement();doc.head.appendChild=()=>{};doc.getElementById=()=>null;doc.createElement=()=>new TestElement();globalThis.document=doc;
const panel=new TestElement();render(panel);
const keypad=panel.querySelector('.sc-calculator');
const button=id=>keypad.handlers.click({target:{closest:()=>({dataset:{scKey:id}})}});
const ui=id=>panel.querySelector('#sc-'+id);
for(const id of ['2','add','3','equals'])button(id);
assert.equal(ui('result').textContent,'5');
const selector=ui('function');selector.value='log';selector.handlers.change();
assert.match(ui('function-name').textContent,/Logarithm/i);
assert.match(ui('function-example').textContent,/100/);
button('RAD');assert.equal(ui('mode-status').textContent,'RAD');
button('clear');for(const key of ['8','/','2','Enter'])doc.handlers.keydown({key,preventDefault(){}});
assert.equal(ui('result').textContent,'4');
panel._scientificCleanup();assert.equal(doc.handlers.keydown,undefined);
console.log('PASS: scientific keypad clicks, dropdown change, angle selection, keyboard, and navigation cleanup.');
