// Regression audit for the exact drawing shared by SVG, PDF and both previews.
import assert from 'node:assert/strict';
import {graphSVG} from '../js/core/graph-export.js';
const near=(a,b,epsilon=1e-7)=>Math.abs(a-b)<=epsilon;
export function auditScene(s){
 const {x,y,width,height}=s.plot,bottom=y+height,right=x+width;
 const full=graphSVG(s,{preview:true,fullPage:true});
 const crop=graphSVG(s,{preview:true});
 const file=graphSVG(s);
 const body=v=>v.slice(v.indexOf('<title>'));
 assert.equal(body(full),body(file),'full page content differs from download');
 const compactScene={...s,texts:s.texts.slice(0,s.previewTextCount),lines:s.lines.slice(0,s.previewLineCount)};
 assert.equal(body(crop),body(graphSVG(compactScene)),'cropped plot differs from download');
 assert.doesNotMatch(crop,/non-scaling-stroke|crispEdges/);
 assert.ok(s.calibration.x>=10 && s.calibration.x+20<=200 && s.calibration.y>=10 && s.calibration.y+20<40);
 assert.ok(s.texts.some(t=>t.str.includes('Verify the 20 mm check square')&&t.y<40&&t.anchor==='end'));
 assert.ok(s.texts.every(t=>t.x>=10&&t.x<=200&&t.y>=10&&t.y<=287&&Number.isFinite(t.size)&&t.size>0));
 const scientific=s.groups.some(g=>g.tier==='major');
 if(!scientific)return;
 const lines=s.groups.flatMap(g=>g.lines.map(l=>({l,tier:g.tier})));
 assert.equal(new Set(lines.map(({l})=>l.map(v=>v.toFixed(8)).join(','))).size,lines.length,'duplicate grid line');
 for(const dir of ['x','y']){
  const a=s.axes[dir],len=dir==='x'?width:height;
  const grid=lines.filter(({l})=>dir==='x'?near(l[0],l[2]):near(l[1],l[3])).map(({l,tier})=>({pos:dir==='x'?l[0]-x:bottom-l[1],tier})).sort((a,b)=>a.pos-b.pos);
  if(a.log){
   const decade=len/(a.highExp-a.lowExp);
   assert.ok(near(decade/10,Math.round(decade/10)));
   for(let d=0;d<a.highExp-a.lowExp;d++){
    for(let k=1;k<=9;k++)assert.ok(grid.some(g=>near(g.pos,(d+Math.log10(k))*decade)&&g.tier===(k===1?(d===0?'axis':'major'):k===5?'medium':'minor')));
   }
  }else{
   for(let m=0;m<=Math.floor(len+1e-8);m++){
    assert.ok(near(grid[m].pos,m),'metric line is not at 1 mm');
    assert.equal(grid[m].tier,m===0?'axis':m%10===0?'major':m%5===0?'medium':'minor');
   }
   assert.equal(grid.length,Math.floor(len+1e-8)+1);
  }
  const ticks=s.ticks[dir];
  const majors=grid.filter(g=>g.tier==='major'||g.tier==='axis');
  assert.equal(ticks.length,a.ticks.length,'a numeric tick was omitted');
  // Test the direction that was missing in the previous audit:
  // every bold line MUST have a numeric label, not merely vice versa.
  for(const g of majors){
   const matched=ticks.filter(t=>near(t.pos,g.pos));
   assert.equal(matched.length,1,`${s.type} ${dir}: bold line at ${g.pos} mm has no unique number`);
  }
  for(const [i,t] of ticks.entries()){
   const expected=a.intervals?len*i/a.intervals:a.log?len*(Math.log10(t.value)-a.lowExp)/(a.highExp-a.lowExp):len*(t.value-a.min)/(a.max-a.min);
   assert.equal(t.value,a.ticks[i]);
   assert.ok(near(t.pos,expected),'tick is not at its actual coordinate');
   assert.ok(s.texts.includes(t.label),'missing rendered label');
   if(!s.classicInitial)assert.ok(s.lines.includes(t.mark),'missing rendered tick mark');
   assert.ok(Number.isFinite(Number(t.label.str.replace(/^End /,''))));
   if(s.type==='linear')assert.equal(Number(t.label.str.replace(/^End /,'')),t.value);
   assert.ok(majors.some(g=>near(g.pos,t.pos))||near(t.pos,len),'unmatched tick');
   if(s.classicInitial){
    assert.equal(t.mark,null,'classic graph must not have projecting stems');
    if(i===0){
     assert.equal(t.label,s.ticks.x[0].label,'origin label must be shared');
     assert.ok(near(t.label.x,x-3)&&near(t.label.y,bottom+4.8));
    }else{
     assert.ok(near(dir==='x'?t.label.x-x:bottom-(t.label.y-.9),t.pos),'classic number is misplaced');
    }
   }else{
    const mark=t.mark.coords;
    assert.ok(near(dir==='x'?mark[0]-x:bottom-mark[1],t.pos),'tick mark is misplaced');
    if(!t.alternate)assert.ok(near(dir==='x'?t.label.x-x:bottom-(t.label.y-.8),t.pos),'numeric label is misplaced');
   }
  }
  assert.ok(near(ticks[0].pos,0)&&near(ticks.at(-1).pos,len),'missing axis endpoint');

 }
 for(const c of s.circles)assert.ok(c.x>=x-1e-6&&c.x<=right+1e-6&&c.y>=y-1e-6&&c.y<=bottom+1e-6);
}
