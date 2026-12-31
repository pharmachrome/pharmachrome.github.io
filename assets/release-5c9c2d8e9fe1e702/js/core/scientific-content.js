import {escapeHtml as esc} from './site-content.js';
import {sectionNavHTML} from './section-nav.js';

// One catalogue powers both the keypad labels and the explanation selector.
const key=(id,symbol,name,explanation,example,group='Calculation',kind='fn')=>({id,symbol,name,explanation,example,group,kind});
export const SCI_KEYS=[
 key('add','+','Addition','Adds two numbers. Evaluate parentheses and powers first, then multiplication and division, then addition and subtraction.','28 + 15 = 28 + 10 + 5 = 38 + 5 = 43','Arithmetic','op'),
 key('subtract','−','Subtraction','Subtracts the right-hand number from the left-hand number. It can also begin a negative number.','43 − 15 = 43 − 10 − 5 = 33 − 5 = 28','Arithmetic','op'),
 key('multiply','×','Multiplication','Multiplies two quantities.','6 × 7 = 7 + 7 + 7 + 7 + 7 + 7 = 42','Arithmetic','op'),
 key('divide','÷','Division','Divides the left-hand number by the right-hand number. Division by zero is undefined.','12 ÷ 4 = (8 + 4) ÷ 4 = 2 + 1 = 3','Arithmetic','op'),
 key('power','xʸ','Power','Raises a number x to an exponent y. Enter the base, press xʸ, then enter the exponent.','2^3 = 2 × 2 × 2 = 4 × 2 = 8','Powers and roots'),
 key('square','x²','Square','Raises the current number or operand to the second power.','5² = 5 × 5 = 25','Powers and roots'),
 key('cube','x³','Cube','Raises the current number or operand to the third power.','4³ = 4 × 4 × 4 = 16 × 4 = 64','Powers and roots'),
 key('sqrt','√','Square root','Returns the nonnegative square root of a nonnegative number.','81 = 9 × 9 = 9². Therefore √(81) = √(9²) = 9.','Powers and roots'),
 key('cbrt','∛','Cube root','Returns the real cube root; negative inputs are allowed.','−27 = (−3) × (−3) × (−3) = (−3)³. Therefore ∛(−27) = −3.','Powers and roots'),
 key('reciprocal','1/x','Reciprocal','Divides one by the current value. A zero input is undefined.','1/4 = (1 × 25)/(4 × 25) = 25/100 = 0.25','Powers and roots'),
 key('absolute','|x|','Absolute value','Returns the magnitude of a number without its negative sign.','|−7| = −(−7) = 7','Powers and roots'),
 key('factorial','x!','Factorial','Multiplies the positive integers up to x. Accepts integer values from 0 to 170; 0! = 1.','5! = 5 × 4 × 3 × 2 × 1 = 20 × 3 × 2 × 1 = 60 × 2 × 1 = 120','Powers and roots'),
 key('percent','%','Percent','Converts the preceding number to a fraction of 100. For a percentage of an amount, multiply by the percentage. It is not a context-sensitive percentage increase key.','200 × 10% = 200 × (10/100) = 200 × 0.1 = 20','Arithmetic'),
 key('mod','mod','Remainder','Returns the remainder after division, using truncation toward zero.','17 = 5 × 3 + 2. Therefore 17 mod 5 = 17 − (5 × 3) = 17 − 15 = 2.','Arithmetic'),
 key('log','log','Common logarithm','Finds the base-10 logarithm of a positive number; commonly used in pH and analytical calculations.','1000 = 10 × 10 × 10 = 10³. Therefore log(1000) = log(10³) = 3.','Logarithms and exponents'),
 key('ln','ln','Natural logarithm','Finds the logarithm with base e for a positive argument.','e = e¹. Therefore ln(e) = ln(e¹) = 1.','Logarithms and exponents'),
 key('tenpow','10ˣ','Power of ten','Raises 10 to the current exponent. It is the inverse of the common logarithm.','10² = 10 × 10 = 100','Logarithms and exponents'),
 key('exp','eˣ','Natural exponential','Raises Euler’s number e to the current exponent. It is the inverse of ln.','e² = e × e ≈ 2.718281828 × 2.718281828 ≈ 7.389056099','Logarithms and exponents'),
 key('ee','×10ⁿ','Scientific notation','Enter a numeric mantissa, press ×10ⁿ, then enter a whole-number exponent. The display uses E for ×10 to that power.','1.2 E−3 = 1.2 × 10⁻³ = 1.2 × (1/1000) = 1.2/1000 = 0.0012','Logarithms and exponents'),
 key('sin','sin','Sine','Returns the sine of an angle. Set DEG or RAD to match the units of the angle.','In a 30°–60°–90° triangle, the sides are 1, √3 and 2. sin(30°) = opposite/hypotenuse = 1/2 = 0.5.','Trigonometry'),
 key('cos','cos','Cosine','Returns the cosine of an angle in the selected angle mode.','In a 30°–60°–90° triangle, the sides are 1, √3 and 2. cos(60°) = adjacent/hypotenuse = 1/2 = 0.5.','Trigonometry'),
 key('tan','tan','Tangent','Returns sine divided by cosine. It is undefined at odd multiples of 90° (π/2 radians).','In a 45°–45°–90° triangle, the two legs are equal. tan(45°) = opposite/adjacent = 1/1 = 1.','Trigonometry'),
 key('asin','sin⁻¹','Inverse sine','Returns the principal angle with the given sine. The input must be from −1 to 1. Output follows DEG or RAD.','0.5 = 1/2 = sin(30°). Since 30° is in the principal range, sin⁻¹(0.5) = 30° in DEG.','Trigonometry'),
 key('acos','cos⁻¹','Inverse cosine','Returns the principal angle with the given cosine. Input must be from −1 to 1.','0.5 = 1/2 = cos(60°). Since 60° is in the principal range, cos⁻¹(0.5) = 60° in DEG.','Trigonometry'),
 key('atan','tan⁻¹','Inverse tangent','Returns the principal angle with the given tangent.','1 = 1/1 = tan(45°). Since 45° is in the principal range, tan⁻¹(1) = 45° in DEG.','Trigonometry'),
 key('DEG','DEG','Degrees','Measures trigonometric inputs and outputs in degrees.','Select DEG. Enter sin(30). The angle is 30° = 30 × π/180 = π/6 radians. sin(π/6) = 1/2 = 0.5.','Angle mode','mode'),
 key('RAD','RAD','Radians','Measures trigonometric inputs and outputs in radians.','Select RAD. Enter sin(π/6). Convert the angle: (π/6) × (180°/π) = 30°. sin(30°) = 1/2 = 0.5.','Angle mode','mode'),
 key('pi','π','Pi','Inserts the ratio of a circle’s circumference to its diameter.','For a circle with radius 1, circumference = 2 × π × 1 = 2 × π ≈ 2 × 3.141592654 ≈ 6.283185307.','Constants'),
 key('e','e','Euler’s number','Inserts the base of natural logarithms, approximately 2.718281828.','Euler’s number e ≈ 2.718281828. So 2 × e ≈ 2 × 2.718281828 ≈ 5.436563657.','Constants'),
 key('ans','Ans','Previous answer','Inserts the last successfully calculated answer without rounding it to the displayed precision.','Calculate 2 + 3 = 5. Press Ans, then × 4 =. Ans × 4 = 5 × 4 = 5 + 5 + 5 + 5 = 20.','Constants'),
 key('open','(','Opening parenthesis','Begins a group to be calculated before surrounding operators.','(2 + 3) × 4 = 5 × 4 = 5 + 5 + 5 + 5 = 20','Entry and controls'),
 key('close',')','Closing parenthesis','Closes a group or function argument. The equals key can close unfinished groups when the expression is otherwise complete.','(8 − 3) × 2 = 5 × 2 = 5 + 5 = 10','Entry and controls'),
 key('sign','±','Change sign','Toggles the sign of the current operand.','Enter 6. Press ±: −(6) = −6. Press ± again: −(−6) = 6.','Entry and controls','utility'),
 key('decimal','.','Decimal point','Separates the whole and fractional parts of a number.','2.5 + 0.5 = (25/10) + (5/10) = 30/10 = 3','Entry and controls','digit'),
 key('clear','AC','All clear','Clears the current expression and result display. Stored memory and Ans are retained.','Enter 15 + 6 =, giving 21. Press AC: the expression is cleared and the display returns to 0.','Entry and controls','utility'),
 key('back','⌫','Backspace','Removes the last character or function entry so an expression can be corrected.','Enter 123. Press ⌫ once to remove 3, leaving 12. Press ⌫ again to remove 2, leaving 1.','Entry and controls','utility'),
 key('equals','=','Equals','Evaluates the complete expression using standard operator precedence.','2 + 3 × 4 = 2 + (3 × 4) = 2 + 12 = 14','Entry and controls','equal'),
 key('MC','MC','Memory clear','Clears the stored memory value.','Enter 25 and press MS (memory = 25). Press MC (memory = 0). Press AC, then MR to recall 0.','Memory','memory-key'),
 key('MR','MR','Memory recall','Inserts the stored number into the calculation.','Enter 25 and press MS. Press AC, then MR × 2 =. 25 × 2 = 25 + 25 = 50.','Memory','memory-key'),
 key('MS','MS','Memory store','Saves the current numerical result to memory.','Calculate 8 + 2 = 10. Press MS (memory = 10). Press AC, then MR to recall 10.','Memory','memory-key'),
 key('M+','M+','Memory add','Adds the current numerical value to the stored memory.','Enter 10 and press MS. Press AC, enter 3 and press M+. New memory = 10 + 3 = 13. Press AC, then MR to recall 13.','Memory','memory-key'),
 key('M-','M−','Memory subtract','Subtracts the current numerical value from the stored memory.','Enter 10 and press MS. Press AC, enter 3 and press M−. New memory = 10 − 3 = 7. Press AC, then MR to recall 7.','Memory','memory-key'),
 ...Array.from({length:10},(_,n)=>key(String(n),String(n),'Digit '+n,'Enters the digit '+n+' in the current number.','Press 1, then '+n+'. The display shows '+(10+n)+': 1 × 10 + '+n+' = 10 + '+n+' = '+(10+n)+'.','Number entry','digit'))
];
const byId=new Map(SCI_KEYS.map(k=>[k.id,k]));
export const scientificKey=id=>byId.get(id)||byId.get('add');
export const SCI_ROWS=[
 ['sin','cos','tan','log','ln'],
 ['asin','acos','atan','tenpow','exp'],
 ['sqrt','cbrt','square','cube','power'],
 ['reciprocal','factorial','absolute','mod','percent'],
 ['open','close','pi','e','ee'],
 ['7','8','9','divide','clear'],
 ['4','5','6','multiply','back'],
 ['1','2','3','subtract','ans'],
 ['sign','0','decimal','add','equals']
];
export const MEMORY_KEYS=['MC','MR','MS','M+','M-'];
export const ANGLE_KEYS=['DEG','RAD'];
function button(id){
 const k=scientificKey(id);
 return `<button type="button" class="sc-key sc-${k.kind}" data-sc-key="${esc(id)}" aria-label="${esc(k.name+' ('+k.symbol+')')}" title="${esc(k.name)}"${k.kind==='mode'?' aria-pressed="'+(id==='DEG')+'"':''}>${esc(k.symbol)}</button>`;
}
function options(){
 const groups=new Map();
 for(const k of SCI_KEYS){if(!groups.has(k.group))groups.set(k.group,[]);groups.get(k.group).push(k);}
 return [...groups].map(([name,items])=>`<optgroup label="${esc(name)}">${items.map(k=>`<option value="${esc(k.id)}"${k.id==='add'?' selected':''}>${esc(k.name+' ('+k.symbol+')')}</option>`).join('')}</optgroup>`).join('');
}
export function scientificHTML(){
 const initial=scientificKey('add');
 return `${sectionNavHTML('scientific')}<div class="hero sc-hero"><h1>Scientific Calculator</h1><p>Scientific and pharmaceutical calculations using a familiar keypad, with explanations and worked examples for every function.</p></div>
 <div class="calc-layout scientific-layout">
  <section class="calc-left sc-calculator" aria-label="Scientific calculator keypad">
   <div class="sc-display" role="status" aria-live="polite" aria-atomic="true"><div class="sc-display-top"><span id="sc-mode-status">DEG</span><span id="sc-memory-status"></span></div><div class="sc-expression" id="sc-expression"></div><output class="sc-result" id="sc-result">0</output></div>
   <p id="sc-error" class="sc-error" role="alert"></p>
   <div class="sc-modes" aria-label="Angle mode">${ANGLE_KEYS.map(button).join('')}<span>Angle mode</span></div>
   <div class="sc-memory" aria-label="Memory controls">${MEMORY_KEYS.map(button).join('')}</div>
   <div class="sc-keypad" aria-label="Calculator keys">${SCI_ROWS.flat().map(button).join('')}</div>
   <p class="sc-keyboard">Use the keypad or your keyboard. Enter = equals; Backspace = delete; Esc = clear.</p>
  </section>
  <section class="calc-right sc-explanation" aria-labelledby="sc-guide-title">
   <h2 id="sc-guide-title">Function explanation</h2>
   <label for="sc-function">Select a calculator function</label>
   <select id="sc-function">${options()}</select>
   <div class="sc-explanation-body" aria-live="polite">
    <h3 id="sc-function-name">${esc(initial.name+' ('+initial.symbol+')')}</h3>
    <p id="sc-function-description">${esc(initial.explanation)}</p>
    <div class="sc-example"><strong>Example</strong><p id="sc-function-example">${esc(initial.example)}</p></div>
   </div>
   <div class="sc-help"><h3>Using the calculator</h3><p>Enter expressions with brackets and operators. Press a scientific function before entering its argument or after entering the number. Select degrees (DEG) or radians (RAD) for trigonometry. Results use real-number arithmetic.</p></div>
  </section>
 </div>
 <noscript><p class="site-note">Enable JavaScript to use the scientific calculator.</p></noscript>`;
}
