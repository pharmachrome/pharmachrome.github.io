// Shared content for browser rendering and the static HTML build.
import { CATEGORIES } from './categories.js';
export const DRUG_SHEETS_TITLE = 'Drug Sheet Generator – Pharmacology Study Notes & A4 PDF';
export const DRUG_SHEETS_DESCRIPTION = 'Create and organize pharmacology drug study sheets with drug class, dosage, indications, mechanism of action, adverse effects and an A4 PDF download.';

export const SITE_URL = 'https://pharmachrome.github.io';
export const CALCULATOR_COUNT = 57;
export const HOME_TITLE = 'Free Pharmacy Calculators & Pharmaceutical Calculations';
export const HOME_DESCRIPTION = 'Free online pharmacy calculators for pharmaceutical calculations: molarity, normality, dilution, unit conversion, molecular weight and more.';
export const INDEX_TITLE = 'Pharmaceutical Calculators: 57 Pharmacy Calculation Tools';
export const INDEX_DESCRIPTION = 'Browse 57 free pharmacy calculators in 13 categories, including concentration, compounding, dosing, IV infusion, renal function and pharmacokinetics.';
export const UNITS_TITLE = 'Pharmacy Unit Converter (mg, g, mL, L & More)';
export const UNITS_DESCRIPTION = 'Convert pharmaceutical and laboratory units of mass, volume, temperature, concentration, amount, length, time and radioactivity.';
export const SCIENTIFIC_TITLE = 'Scientific Calculator – Log, Trigonometry, Powers & Roots';
export const SCIENTIFIC_DESCRIPTION = 'Use a free online scientific calculator with a keypad, logarithms, trigonometry, powers, roots, memory, scientific notation and worked function examples.';
export const MW_TITLE = 'Molecular Weight & Molar Mass Calculator';
export const MW_DESCRIPTION = 'Calculate molecular weight in g/mol from a chemical formula, including parentheses and hydrates. Try NaCl, glucose or CuSO4·5H2O.';
export const DISCLAIMER = 'For educational and reference use. Verify formulas, units, inputs and results independently. Clinical results are not medical advice or a substitute for professional judgment.';

export const escapeHtml = value => String(value ?? '').replace(/[&<>"']/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[c]));

export function canonicalPath(path) {
  const parts = path.split('/').filter(Boolean);
  if (parts.at(-1) === 'index.html') parts.pop();
  return '/' + parts.join('/') + (parts.length ? '/' : '');
}
export const calculatorPath = calc => `/calc/${calc.category}/${calc.id}/`;
const TITLE_OVERRIDES = {
  'bmi': 'Body Mass Index (BMI)',
  'bsa-mosteller': 'Body Surface Area (Mosteller BSA)',
  'ibw-male': 'Ideal Body Weight (Male IBW)',
  'ibw-female': 'Ideal Body Weight (Female IBW)',
  'cockcroft-gault-male': 'Cockcroft-Gault Creatinine Clearance (Male)',
  'cockcroft-gault-female': 'Cockcroft-Gault Creatinine Clearance (Female)',
  'adjusted-crcl': 'Adjusted Creatinine Clearance (CrCl)',
  'bee-male': 'Basal Energy Expenditure (Male BEE)',
  'bee-female': 'Basal Energy Expenditure (Female BEE)',
  'henderson-hasselbalch-acid': 'Henderson-Hasselbalch Acid Buffer pH',
  'henderson-hasselbalch-base': 'Henderson-Hasselbalch Base Buffer pH',
};
export function calculatorName(calc) {
  return TITLE_OVERRIDES[calc.id] || calc.title;
}
function shortSnippet(text, limit = 155) {
  if (text.length <= limit) return text;
  return text.slice(0, limit - 1).replace(/\s+\S*$/, '') + '…';
}
export function calculatorMeta(calc) {
  const about = calc.description || calculatorName(calc) + ' pharmaceutical calculation.';
  const description = about.length < 110 ? about + ' Includes the formula and worked example.' : about;
  return {
    title: `${calculatorName(calc)} Calculator`,
    description: shortSnippet(description),
    path: calculatorPath(calc),
  };
}
export function pageInfo(path) {
  switch (canonicalPath(path)) {
    case '/': return {title: HOME_TITLE, description: HOME_DESCRIPTION, path: '/'};
    case '/calculators/': return {title: INDEX_TITLE, description: INDEX_DESCRIPTION, path: '/calculators/'};
    case '/units/': return {title: UNITS_TITLE, description: UNITS_DESCRIPTION, path: '/units/'};
    case '/mw/': return {title: MW_TITLE, description: MW_DESCRIPTION, path: '/mw/'};
    case '/drug-sheets/': return {title: DRUG_SHEETS_TITLE, description: DRUG_SHEETS_DESCRIPTION, path: '/drug-sheets/'};
    case '/scientific-calculator/': return {title:SCIENTIFIC_TITLE,description:SCIENTIFIC_DESCRIPTION,path:'/scientific-calculator/'};
    case '/graph/': return {title: 'Graph Paper & Scientific Chart Generator – A4 PDF', description: 'Plot pharmacy lab data, drug release kinetics, pharmacokinetics, dissolution, calibration and scientific graphs. Download full-page A4 PDF or SVG.', path: '/graph/'};
    default: return null;
  }
}
export function fullTitle(info) { return `${info.title} | Pharmachrome`; }
export const disclaimerHTML = () => `<p class="site-note">${DISCLAIMER}</p>`;
export function schemaFor(info, calc = null) {
  if (info.path === '/') return {'@context':'https://schema.org','@type':'WebSite',name:'Pharmachrome',url:SITE_URL+'/'};
  if (info.path==='/scientific-calculator/') return {'@context':'https://schema.org','@type':'WebApplication',name:'Pharmachrome Scientific Calculator',url:SITE_URL+info.path,description:info.description,applicationCategory:'EducationalApplication',operatingSystem:'Any',offers:{'@type':'Offer',price:'0',priceCurrency:'USD'}};
  if (!calc) return null;
  return {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[
    {'@type':'ListItem',position:1,name:'Home',item:SITE_URL+'/'},
    {'@type':'ListItem',position:2,name:'Calculators',item:SITE_URL+'/calculators/'},
    {'@type':'ListItem',position:3,name:calculatorName(calc)+' Calculator',item:SITE_URL+info.path}
  ]};
}
export const breadcrumbsHTML = calc => `<nav class="calc-breadcrumb" aria-label="Breadcrumb"><a href="/">Home</a><span aria-hidden="true">/</span><a href="/calculators/">Calculators</a><span aria-hidden="true">/</span><span aria-current="page">${escapeHtml(calculatorName(calc))} Calculator</span></nav>`;
export const homeHTML = () => `
  <div class="hero">
    <h1>Pharmaceutical Calculation Tools</h1>
    <p>Free online pharmacy calculators, unit conversion, molecular weight tools, pharmacology drug sheets and graph paper for pharmacy students and professionals.</p>
  </div>
  <div class="home-actions">
    <a class="action-tile" href="/calculators/"><span class="action-tile-icon">℞</span><span class="action-tile-label">Calculators</span><span class="action-tile-desc">Normality, molarity, dosing and other pharmaceutical formulas, with molecular weight built in.</span></a>
    <a class="action-tile" href="/units/"><span class="action-tile-icon">⇄</span><span class="action-tile-label">Unit converter</span><span class="action-tile-desc">Convert mass, volume, temperature and other scientific units.</span></a>
    <a class="action-tile" href="/mw/"><span class="action-tile-icon">⚗</span><span class="action-tile-label">Molecular weight calculator</span><span class="action-tile-desc">Calculate molar mass from a chemical formula.</span></a>
    <a class="action-tile" href="/drug-sheets/"><span class="action-tile-icon" aria-hidden="true">▤</span><span class="action-tile-label">Drug sheet generator</span><span class="action-tile-desc">Create, organize and download pharmacology study sheets.</span></a>
    <a class="action-tile" href="/graph/"><span class="action-tile-icon" aria-hidden="true">▦</span><span class="action-tile-label">Graph paper generator</span><span class="action-tile-desc">Plot laboratory observations and download a true-scale A4 graph.</span></a>
    <a class="action-tile" href="/scientific-calculator/"><span class="action-tile-icon" aria-hidden="true">ƒ</span><span class="action-tile-label">Scientific calculator</span><span class="action-tile-desc">Calculate logs, powers, roots and trigonometric functions with a keypad.</span></a>
  </div>
  <section class="tool-links"><h2>Pharmacy calculation reference</h2>
    <p>Explore ${CALCULATOR_COUNT} calculators in ${CATEGORIES.length} categories. Each includes a formula, variable definitions and a worked example. Search by calculation name in the calculator index and pin tools for later use.</p>
    <p><a class="text-link" href="/calculators/">Browse all pharmaceutical calculators</a></p>
  </section>
  ${disclaimerHTML()}
`;

export const indexHeroHTML = () => `<div class="hero"><h1>Pharmaceutical Calculators</h1><p>${CALCULATOR_COUNT} pharmacy calculation tools, organized into ${CATEGORIES.length} categories. Search by name or pin the ones you use most.</p></div>`;
export const unitsHeroHTML = () => `<div class="hero"><h1>Unit converter</h1><p>Convert mass, volume, temperature, amount, length, time, lab concentration and radioactivity. The same conversion tables are used inside every calculator's unit dropdowns.</p></div>`;
export const mwHeroHTML = () => `<div class="hero"><h1>Molecular weight calculator</h1><p>Calculate molecular weight (molar mass) in g/mol from a chemical formula using atomic weights. Supports nested groups and hydrate notation.</p></div>`;
export const unitsGuideHTML = () => `<section class="tool-links"><h2>How to convert units</h2><p>Choose a quantity type, select the original and target units, and enter a value. The result updates automatically. Use the swap button to reverse the conversion.</p></section>${disclaimerHTML()}`;
export const mwGuideHTML = () => `<section class="tool-links"><h2>How to calculate molar mass</h2><p>Enter a case-sensitive chemical formula (for example NaCl or C6H12O6). Use parentheses for groups, as in Ca3(PO4)2, and a dot for hydrates, as in CuSO4·5H2O.</p></section>${disclaimerHTML()}`;
