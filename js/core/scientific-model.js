// Real-valued scientific expression evaluator; no eval, Function, or dependencies.
const LIMIT=512;
const fail=message=>{throw new Error(message);};
const finite=n=>Number.isFinite(n)?n:fail('Result is outside the real-number range.');
const factorial=n=>{
 if(!Number.isInteger(n)||n<0||n>170)fail('Factorial requires a whole number from 0 to 170.');
 let result=1;for(let i=2;i<=n;i++)result*=i;return result;
};
function functionValue(name,n,angle){
 const rad=angle==='DEG'?n*Math.PI/180:n;
 const toAngle=n=>angle==='DEG'?n*180/Math.PI:n;
 switch(name){
  case 'sin':return Math.sin(rad);
  case 'cos':return Math.cos(rad);
  case 'tan':if(Math.abs(Math.cos(rad))<1e-15)fail('Tangent is undefined at this angle.');return Math.tan(rad);
  case 'asin':if(Math.abs(n)>1)fail('Inverse sine requires a value from -1 to 1.');return toAngle(Math.asin(n));
  case 'acos':if(Math.abs(n)>1)fail('Inverse cosine requires a value from -1 to 1.');return toAngle(Math.acos(n));
  case 'atan':return toAngle(Math.atan(n));
  case 'log':if(n<=0)fail('Logarithm requires a positive value.');return Math.log10(n);
  case 'ln':if(n<=0)fail('Natural logarithm requires a positive value.');return Math.log(n);
  case 'exp':return Math.exp(n);
  case 'tenpow':return 10**n;
  case 'sqrt':if(n<0)fail('Square root requires a nonnegative value.');return Math.sqrt(n);
  case 'cbrt':return Math.cbrt(n);
  case 'sqr':return n*n;
  case 'cube':return n*n*n;
  case 'abs':return Math.abs(n);
  case 'inv':if(n===0)fail('Cannot divide by zero.');return 1/n;
  default:fail('Unknown function: '+name);
 }
}
const FUNC_NAMES=new Set(['sin','cos','tan','asin','acos','atan','log','ln','exp','tenpow','sqrt','cbrt','sqr','cube','abs','inv']);
function lex(source){
 const s=String(source).replace(/×/g,'*').replace(/÷/g,'/').replace(/−/g,'-');
 if(s.length>LIMIT)fail('Expression is too long.');
 const tokens=[];
 for(let i=0;i<s.length;){
  if(/\s/.test(s[i])){i++;continue;}
  const tail=s.slice(i),number=tail.match(/^(?:\d+(?:\.\d*)?|\.\d+)(?:[Ee][+-]?\d+)?/);
  if(number){tokens.push({type:'number',value:finite(Number(number[0]))});i+=number[0].length;continue;}
  // A trailing E after a mantissa is incomplete scientific notation.
  const word=tail.match(/^[A-Za-z]+/);
  if(word){const v=word[0];tokens.push({type:v==='mod'?'mod':'word',value:v});i+=v.length;continue;}
  if(s[i]==='π'){tokens.push({type:'word',value:'pi'});i++;continue;}
  if('+-*/^()%!'.includes(s[i])){tokens.push({type:s[i]});i++;continue;}
  fail('Unexpected symbol: '+s[i]);
 }
 tokens.push({type:'end'});return tokens;
}
export function evaluateScientific(source,{angle='DEG',answer=0}={}){
 const tokens=lex(source);let i=0;
 const peek=()=>tokens[i].type, take=type=>{if(peek()!==type)return false;i++;return true;};
 const need=type=>{if(!take(type))fail(type===')'?'Close the parentheses.':'Incomplete expression.');};
 function primary(){
  if(take('number'))return tokens[i-1].value;
  if(take('(')){const n=add();need(')');return n;}
  if(take('word')){
   const name=tokens[i-1].value;
   if(name==='pi')return Math.PI;
   if(name==='e')return Math.E;
   if(name==='Ans'||name==='ans')return finite(answer);
   if(!FUNC_NAMES.has(name))fail('Unknown or incomplete function: '+name);
   need('(');const n=add();need(')');return finite(functionValue(name,n,angle));
  }
  fail('Enter a complete calculation.');
 }
 function postfix(){let v=primary();while(peek()==='!'||peek()==='%'){v=take('!')?factorial(v):(take('%'),v/100);}return v;}
 function power(){const v=postfix();return take('^')?finite(v**unary()):v;}
 function unary(){if(take('+'))return unary();if(take('-'))return -unary();return power();}
 function multiply(){
  let v=unary();
  while(['*','/','mod','(','word'].includes(peek())){
   const op=peek();
   if(op==='*'||op==='/'||op==='mod')i++;
   const b=unary();
   if((op==='/'||op==='mod')&&b===0)fail('Cannot divide by zero.');
   v=finite(op==='/'?v/b:op==='mod'?v%b:v*b);
  }
  return v;
 }
 function add(){let v=multiply();while(peek()==='+'||peek()==='-'){const op=tokens[i++].type,b=multiply();v=finite(op==='+'?v+b:v-b);}return v;}
 const result=add();
 if(peek()!=='end')fail('Unexpected symbol or missing operator.');
 return finite(result);
}
export const formatScientific=n=>Object.is(n,-0)?'0':String(Number(n.toPrecision(14))).replace(/e([+-]?)/,'E$1');
const literal=n=>String(Object.is(n,-0)?0:n).replace('e','E').replace(/-/g,'−');
const fnText={sin:'sin',cos:'cos',tan:'tan',asin:'asin',acos:'acos',atan:'atan',log:'log',ln:'ln',exp:'exp',tenpow:'tenpow',sqrt:'sqrt',cbrt:'cbrt',square:'sqr',cube:'cube',absolute:'abs',reciprocal:'inv'};
const endsValue=s=>/(?:\d|\d\.|π|e|Ans|\)|!|%)$/.test(s.trimEnd())&&!/E(?:[+−-])?$/.test(s.trimEnd());
const operandStart=s=>{
 s=s.trimEnd();
 let end=s.length;while(end&&/[!%]/.test(s[end-1]))end--;
 if(!end)return -1;
 let start=-1;
 if(s[end-1]===')'){
  let depth=0;
  for(let j=end-1;j>=0;j--){if(s[j]===')')depth++;if(s[j]==='('&&--depth===0){start=j;break;}}
  if(start<0)return -1;
  const before=s.slice(0,start).match(/[A-Za-z]+$/);
  if(before&&FUNC_NAMES.has(before[0]))start-=before[0].length;
 }else{
  const m=s.slice(0,end).match(/(?:\d+(?:\.\d*)?|\.\d+)(?:E[+−-]?\d+)?$|(?:Ans|π|e)$/);
  if(m)start=m.index;
 }
 if(start<0)return -1;
 // Include a preceding unary minus, but never the subtraction operator.
 if(start>0&&/[−-]/.test(s[start-1])&&(!s.slice(0,start-1).trim()||/[+−×÷^(* /]$|mod$/.test(s.slice(0,start-1).trimEnd())))start--;
 return start;
};
export function createScientificCalculator(){
 let expression='',previous='',answer=0,result=0,angle='DEG',memory=0,memorySet=false,solved=false,error='';
 const snapshot=()=>({expression,previous,answer,result,angle,memory,memorySet,solved,error,display:solved?formatScientific(result):expression||'0'});
 function begin(continueValue=false){
  if(solved){expression=continueValue?literal(result):'';previous='';solved=false;}
 }
 function append(text){if(expression.length+text.length>LIMIT)fail('Expression is too long.');expression+=text;}
 function insertValue(value){begin(false);if(endsValue(expression))append('×');append(value);}
 function compute(){
  const raw=expression.trim();if(!raw) return solved?result:0;
  const balance=[...raw].reduce((n,c)=>n+(c==='('?1:c===')'?-1:0),0);
  if(balance<0)fail('Check parentheses.');
  const complete=raw+')'.repeat(balance);
  return evaluateScientific(complete,{angle,answer});
 }
 function wrap(fn){
  begin(true);
  const s=expression.trimEnd(),start=operandStart(s);
  if(start>=0){const next=s.slice(0,start)+fn+'('+s.slice(start)+')';if(next.length>LIMIT)fail('Expression is too long.');expression=next;}
  else append(fn+'(');
 }
 function press(key){
  error='';
  try{
   if(key==='DEG'||key==='RAD'){angle=key;return snapshot();}
   if(key==='clear'){expression='';previous='';result=0;solved=false;return snapshot();}
   if(key==='back'){begin(true);expression=expression.trimEnd().replace(/(?:[A-Za-z]+\(|Ans|mod)$|.$/u,'');return snapshot();}
   if(key==='MC'){memory=0;memorySet=false;return snapshot();}
   if(key==='MR'){insertValue(memory<0?'('+literal(memory)+')':literal(memory));return snapshot();}
   if(['MS','M+','M-'].includes(key)){const v=solved?result:compute();memory=finite(key==='MS'?v:key==='M+'?memory+v:memory-v);memorySet=true;return snapshot();}
   if(key==='equals'){
    if(solved)return snapshot();
    const v=compute(),raw=expression.trim()||'0';
    const balance=[...raw].reduce((n,c)=>n+(c==='('?1:c===')'?-1:0),0);
    previous=raw+')'.repeat(Math.max(0,balance));result=v;answer=v;solved=true;return snapshot();
   }
   if(/^\d$/.test(key)){
    begin(false);
    if(/(?:π|e|Ans|\)|!|%)$/.test(expression.trimEnd()))append('×');
    append(key);return snapshot();
   }
   if(key==='decimal'){
    begin(false);
    if(/(?:π|e|Ans|\)|!|%)$/.test(expression.trimEnd()))append('×');
    const tail=expression.match(/(?:\d+(?:\.\d*)?|\.\d+)(?:E[+−-]?\d*)?$/)?.[0]||'';
    if(tail.includes('E'))fail('Scientific-notation exponents must be whole numbers.');
    if(!tail.includes('.'))append(tail?'.':'0.');
    return snapshot();
   }
   if(key==='pi'||key==='e'||key==='ans'){insertValue(key==='pi'?'π':key==='e'?'e':'Ans');return snapshot();}
   if(key==='open'){begin(false);if(endsValue(expression))append('×');append('(');return snapshot();}
   if(key==='close'){begin(true);const balance=[...expression].reduce((n,c)=>n+(c==='('?1:c===')'?-1:0),0);if(balance>0&&endsValue(expression))append(')');return snapshot();}
   if(key==='sign'){
    begin(true);const s=expression.trimEnd(),start=operandStart(s);
    if(start>=0){const term=s.slice(start),next=s.slice(0,start)+(term.startsWith('−')?term.slice(1):'−('+term+')');if(next.length>LIMIT)fail('Expression is too long.');expression=next;}
    else if(s.endsWith('−'))expression=s.slice(0,-1);else append('−');return snapshot();
   }
   if(Object.hasOwn(fnText,key)){wrap(fnText[key]);return snapshot();}
   if(key==='factorial'||key==='percent'){begin(true);if(!endsValue(expression))fail('Enter a number first.');append(key==='factorial'?'!':'%');return snapshot();}
   if(key==='ee'){begin(true);if(!expression)expression='1';if(!/(?:\d+(?:\.\d*)?|\.\d+)$/.test(expression)||/E[+−-]?\d+$/.test(expression))fail('Enter a numeric mantissa before ×10ⁿ.');append('E');return snapshot();}
   const operators={add:'+',subtract:'−',multiply:'×',divide:'÷',power:'^',mod:' mod '};
   if(Object.hasOwn(operators,key)){
    begin(true);const op=operators[key],s=expression.trimEnd();
    if(!s){if(key==='subtract')append('−');else append('0'+op);return snapshot();}
    if(endsValue(s)){append(op);return snapshot();}
    if(key==='subtract'&&/[E^(×÷+−]$|mod$/.test(s)){
     // A binary minus may be followed by a unary minus, but do not
     // repeat an existing unary sign (including an exponent sign).
     if(!s.endsWith('−')||endsValue(s.slice(0,-1)))append('−');return snapshot();
    }
    if(key==='add'&&s.endsWith('E')){append('+');return snapshot();}
    if(/(?:[+−×÷^]|mod)$/.test(s)&&!s.endsWith('E−')&&!s.endsWith('E+'))expression=s.replace(/(?:[+−×÷^]|mod)$/,'')+op;
    return snapshot();
   }
  }catch(e){error=e.message||'Invalid calculation.';}
  return snapshot();
 }
 return {press,snapshot};
}
