// All physical coordinates are millimetres. Preview, SVG and PDF share
// a metric plotting grid with a permanent lower-left origin. Its default
// size is 100 × 100 mm; auto ranges may change the number of divisions.
export const PAPER=Object.freeze({width:210,height:297});
export const PLOT=Object.freeze({x:55,y:70,width:100,height:100});
export const PREVIEW=Object.freeze({x:25,y:45,width:155,height:148});
export const INK='#1B2A4A';
export const GRID=Object.freeze({
  minor:{color:'#C2D2DA',width:0.09},
  medium:{color:'#83A4B5',width:0.17},
  major:{color:'#406C85',width:0.28},
  axis:{color:INK,width:0.40}
});
export const MAX_ROWS=500;
export const MAX_STEP=1000000;
const DIVISIONS=10;
const MAX_X_DIVISIONS=16,MAX_Y_DIVISIONS=21;

export function readPoints(rows) {
  const points=[],errors=[];
  rows.forEach((row,i)=>{
    const x=String(row.x??'').trim(),y=String(row.y??'').trim();
    if(row.badInput){errors.push('Row '+(i+1)+': enter valid numeric coordinates.');return;}
    if(!x&&!y)return;
    if(!x||!y){errors.push('Row '+(i+1)+': enter both X and Y.');return;}
    const a=Number(x),b=Number(y);
    if(!Number.isFinite(a)||!Number.isFinite(b)){errors.push('Row '+(i+1)+': coordinates must be finite numbers.');return;}
    if(a<0||b<0){errors.push('Row '+(i+1)+': negative coordinates are outside the graph starting at (0,0).');return;}
    points.push({x:a,y:b});
  });
  return {points,errors};
}

// Each axis always starts at 0 with ten whole-number major divisions.
function fixedAxis(value) {
  const step=Number(value);
  if(!Number.isSafeInteger(step)||step<1||step>MAX_STEP)throw Error('Enter a whole number from 1 to 1,000,000 for each axis scale.');
  return {start:0,step,divisions:DIVISIONS,end:DIVISIONS*step};
}
export function getAxes({xStep=1,yStep=1}={}) {
  return {x:fixedAxis(xStep),y:fixedAxis(yStep)};
}
// End at the next whole number strictly above the largest value once it
// exceeds ten. Use one unit per cm while the resulting area fits A4;
// for wider ranges, increase the integer units per cm just enough to fit.
// The final division may be partial, never stretched or rounded upward.
function autoAxis(maximum,maxDivisions) {
  if(maximum>DIVISIONS*MAX_STEP)throw Error('Coordinate exceeds the supported graph maximum of '+(DIVISIONS*MAX_STEP).toLocaleString('en-US')+'.');
  const end=maximum<=10?10:Math.floor(maximum)+1;
  const step=Math.max(1,Math.ceil(end/maxDivisions));
  return {start:0,step,divisions:end/step,end};
}
export function getAutoAxes(rows=[]) {
  let maxX=0,maxY=0;
  // Consider each nonnegative numeric input independently, including a
  // partially entered row. Only complete coordinate pairs are plotted.
  for(const row of rows) {
    const x=Number(row.x),y=Number(row.y);
    if(Number.isFinite(x)&&x>=0)maxX=Math.max(maxX,x);
    if(Number.isFinite(y)&&y>=0)maxY=Math.max(maxY,y);
  }
  return {x:autoAxis(maxX,MAX_X_DIVISIONS),y:autoAxis(maxY,MAX_Y_DIVISIONS)};
}
export function pointInside(p,axes) {
  return Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=axes.x.end&&p.y>=0&&p.y<=axes.y.end;
}
export function plotForAxes(axes) {
  const width=10*axes.x.end/axes.x.step,height=10*axes.y.end/axes.y.step;
  return {x:Math.max(31,(PAPER.width-width)/2),y:Math.max(29,70-(height-100)/2),width,height};
}
export function mapPoint(p,axes,plot=plotForAxes(axes)) {
  if(!pointInside(p,axes))throw Error('A coordinate is outside the selected graph scale.');
  return {x:plot.x+plot.width*(p.x/axes.x.end),y:plot.y+plot.height-plot.height*(p.y/axes.y.end)};
}
function labelWidth(value,size) {
  return [...String(value)].reduce((sum,ch)=>sum+(ch===' '?0.29:/[ilI.,:;]/.test(ch)?0.28:/[MW@]/.test(ch)?0.9:0.62),0)*size;
}
function gridLines(plot) {
  const {x,y,width:w,height:h}=plot,bottom=y+h,right=x+w;
  const sets={minor:[],medium:[],major:[],axis:[]};
  const tier=i=>i%10===0?'major':i%5===0?'medium':'minor';
  // Every full millimetre is measured from the origin. If the last
  // division is partial, stop at the edge rather than adding an extra
  // non-metric grid line. The axes themselves appear only once.
  for(let i=0;i<=Math.floor(w+1e-9);i++) {
    sets[i===0?'axis':tier(i)].push([x+i,y,x+i,bottom]);
  }
  for(let i=0;i<=Math.floor(h+1e-9);i++) {
    sets[i===0?'axis':tier(i)].push([x,bottom-i,right,bottom-i]);
  }
  return Object.entries(sets).map(([key,lines])=>({tier:key,lines,...GRID[key]}));
}
const text=(str,x,y,size=2.8,anchor='start',angle=0,bold=false,maxWidth=Infinity)=>{
  const value=String(str);
  return {str:value,x,y,size:Math.min(size,maxWidth/(labelWidth(value,1)||1)),anchor,angle,bold,color:INK};
};
export function makeGraphScene({points=[],axes=getAutoAxes(points),title='',xLabel='',yLabel='',connect=false}={}) {
  const plot=plotForAxes(axes);
  const groups=gridLines(plot),lines=[],circles=[],texts=[],polylines=[];
  const {x,y,width:w,height:h}=plot,bottom=y+h;
  const titleText=title.trim()||'Graph';
  texts.push(text(titleText,x+w/2,y-13,4.6,'middle',0,true,Math.min(144,w+35)));

  // Integer major labels keep their physical 10 mm separation. Label the
  // exact endpoint as well, suppressing a nearby major label only when
  // necessary to avoid a collision in a partial final division.
  const maxXWidth=labelWidth(String(axes.x.end),1),maxYWidth=labelWidth(String(axes.y.end),1);
  const xSize=Math.min(2.65,8.8/maxXWidth),ySize=Math.min(2.65,18/maxYWidth);
  texts.push(text('0',x-3,bottom+4.8,2.65,'middle'));
  for(let i=1;i*axes.x.step<axes.x.end;i++){
    const value=i*axes.x.step,remaining=10*(axes.x.end-value)/axes.x.step;
    const required=(labelWidth(String(value),xSize)+labelWidth(String(axes.x.end),xSize))/2+1;
    if(remaining>=required)texts.push(text(String(value),x+i*10,bottom+4.8,xSize,'middle'));
  }
  texts.push(text(String(axes.x.end),x+w,bottom+4.8,xSize,'middle'));
  for(let i=1;i*axes.y.step<axes.y.end;i++){
    if(10*(axes.y.end-i*axes.y.step)/axes.y.step>=ySize+1.1)texts.push(text(String(i*axes.y.step),x-3,bottom-i*10+.9,ySize,'end'));
  }
  texts.push(text(String(axes.y.end),x-3,y+.9,ySize,'end'));
  if(axes.x.end%axes.x.step!==0)lines.push({coords:[x+w,bottom,x+w,bottom+1.4],width:.23,color:INK});
  if(axes.y.end%axes.y.step!==0)lines.push({coords:[x-1.4,y,x,y],width:.23,color:INK});
  texts.push(text(xLabel.trim()||'X-axis',x+w/2,bottom+14,3.45,'middle',0,true,w));
  texts.push(text(yLabel.trim()||'Y-axis',x-23,y+h/2,3.45,'middle',-90,true,h-12));

  // Decimals are valid coordinates, but never appear as axis tick labels.
  const mapped=points.map(p=>mapPoint(p,axes,plot));
  if(connect&&mapped.length>1)polylines.push({points:mapped,width:.34,color:INK});
  for(const p of mapped)circles.push({...p,r:.72,fill:'#FFFFFF',stroke:INK,width:.32});
  const previewTextCount=texts.length,previewLineCount=lines.length;
  const axisScale='X: 10 mm = '+axes.x.step+'   |   Y: 10 mm = '+axes.y.step;
  texts.push(text(axisScale,31,264,2.9,'start',0,true,137));
  texts.push(text('1 / 5 / 10 mm metric ruling • A4 • Print at Actual size (100%).',31,270,2.55,'start',0,false,137));
  texts.push(text('Verify the 20 mm square with a ruler before using the print.',31,275,2.55,'start',0,false,137));
  texts.push(text('Pharmachrome · Graph paper generator',31,284,2.3,'start',0,false,137));
  const cx=172,cy=264,cs=20;
  const calibration={x:cx,y:cy,width:cs,height:cs};
  for(const seg of [[cx,cy,cx+cs,cy],[cx+cs,cy,cx+cs,cy+cs],[cx+cs,cy+cs,cx,cy+cs],[cx,cy+cs,cx,cy]])lines.push({coords:seg,width:.3,color:INK});
  texts.push(text('20 mm',cx+cs/2,cy-1.6,2.3,'middle'));
  texts.push(text('20 mm',cx+cs+3,cy+cs/2,2.3,'middle',-90));
  return {paper:PAPER,plot,preview:{x:x-30,y:y-25,width:w+55,height:h+48},previewTextCount,previewLineCount,groups,lines,circles,texts,polylines,axes,calibration,title:titleText,pointCount:points.length};
}
