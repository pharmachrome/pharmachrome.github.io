// Dependency-free regression checks. Run after node scripts/build.mjs.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {CATEGORIES} from '../js/core/categories.js';
import {canonicalPath, calculatorMeta, SITE_URL, CALCULATOR_COUNT} from '../js/core/site-content.js';
import {parseFormula} from '../js/core/molecule-data.js';
import {toBaseUnit, fromBaseUnit} from '../js/core/unit-data.js';

const root = new URL('../', import.meta.url);
const read = path => readFile(new URL(path,root),'utf8');
const routes = JSON.parse(await read('scripts/generated-routes.json'));
assert.equal(routes.length, CALCULATOR_COUNT + 7);
assert.equal(routes.length, new Set(routes).size);
const titles = new Set(), descriptions = new Set();
let assetRelease;
const sitemap = await read('sitemap.xml');
for (const route of routes) {
  const html = await read(route.slice(1)+'index.html');
  const title = html.match(/<title>([^<]+)<\/title>/)?.[1];
  const description = html.match(/<meta name="description" content="([^"]+)">/)?.[1];
  assert.ok(title && !titles.has(title),route+' title');
  assert.ok(description && !descriptions.has(description),route+' description');
  titles.add(title);descriptions.add(description);
  assert.equal((html.match(/<h1\b/g)||[]).length,1,route);
  assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL+route}">`),route);
  assert.ok(sitemap.includes(`<loc>${SITE_URL+route}</loc>`),route);
  assert.ok(html.includes('<main id="app"'),route);
  const modulePath=html.match(/<script type="module" src="(\/assets\/release-[a-f0-9]{16}\/js\/app\.js)">/)?.[1];
  assert.ok(modulePath,route+' versioned application');
  const currentRelease=modulePath.split('/').slice(0,3).join('/');
  assetRelease??=currentRelease;
  assert.equal(currentRelease,assetRelease,route+' consistent release');
  assert.equal(await read(modulePath.slice(1)),await read('js/app.js'));
  for (const css of ['base','layout','components','drug-sheets','graph','scientific']) {
    const cssPath=assetRelease+'/css/'+css+'.css';
    assert.ok(html.includes('href="'+cssPath+'"'),route+' style '+css);
    assert.equal(await read(cssPath.slice(1)),await read('css/'+css+'.css'));
  }
  assert.ok(!html.includes('<h2>Related tools</h2>'),route+' related tools removed');
  if (route === '/') {
    assert.ok(!html.includes('<h2>Quick access</h2>'));
    assert.equal((html.match(/class="action-tile"/g)||[]).length,6);
    assert.ok(html.includes('<a class="action-tile" href="/graph/">'));
    assert.ok(html.includes('<a class="action-tile" href="/scientific-calculator/">'));
    assert.ok((await read('js/core/site-content.js')).includes('<a class="action-tile" href="/graph/">'));
    for (const js of ['core/site-content.js','sections/home.js','sections/graph.js','core/graph-content.js','core/graph-model.js','core/graph-export.js']) {
      assert.equal(await read(assetRelease.slice(1)+'/js/'+js),await read('js/'+js));
    }
  }
  if (route === '/units/') {
    assert.ok(html.includes('Choose a quantity type, select the original and target units, and enter a value. The result updates automatically. Use the swap button to reverse the conversion.'));
    assert.ok(!html.includes('class="quick-links"'));
  }
  if (route === '/mw/') {
    assert.ok(html.includes('Enter a case-sensitive chemical formula (for example NaCl or C6H12O6). Use parentheses for groups, as in Ca3(PO4)2, and a dot for hydrates, as in CuSO4·5H2O.'));
    assert.ok(!html.includes('class="quick-links"'));
  }
  if (route === '/drug-sheets/') {
    assert.ok(html.includes('Drug Sheet Generator') && html.includes('id="ds-form"'));
    assert.ok(html.includes('id="ds-blank"') && html.includes('id="ds-pdf"'));
    assert.ok(html.includes('id="ds-generic-name"') && html.includes('id="ds-contra"'));
    assert.ok(html.includes('Molecular weight</a>')&&html.includes('Graph paper →</a>'));
  }
  if (route === '/graph/') {
    assert.ok(html.includes('Graph Paper Generator') && html.includes('viewBox="25 45 155 148"') && html.includes('X: 0–10 · Y: 0–10 · 1 mm grid'));
    assert.ok(html.includes('id="graph-manual" type="checkbox"'));
    assert.ok(html.includes('id="graph-type"') && html.includes('id="graph-print-preview"'));
    assert.ok(html.includes('← Drug sheets</a>')&&html.includes('Scientific calculator →</a>'));
    for(const id of ['loglog','semilogx','semilogy','bar','histogram','pie','calibration','box','dissolution','zero-order','first-order','higuchi','peppas','hixson','weibull','pk-profile','pk-terminal','urine-rate','sigma-minus','wagner-nelson','michaelis-menten','lineweaver-burk','ivivc','permeation','particle-cdf']) assert.ok(html.includes('value="'+id+'"'));
    assert.equal((html.match(/class="graph-x"/g)||[]).length,3);
    assert.equal((html.match(/class="graph-y"/g)||[]).length,3);
  }
  if(route==='/scientific-calculator/'){
    assert.ok(html.includes('<h1>Scientific Calculator</h1')&&html.includes('id="sc-function"')&&html.includes('class="sc-keypad"'));
    assert.ok(html.includes('← Graph paper</a>')&&html.includes('Home →</a>'));
    assert.ok(html.includes('data-sc-key="log"')&&html.includes('data-sc-key="sin"')&&html.includes('data-sc-key="equals"'));
    assert.ok(html.includes('"@type":"WebApplication"'));
  }
  for(const link of html.matchAll(/<a\b[^>]*href="(\/[^"]*)"/g)) assert.ok(routes.includes(link[1]),route+' link '+link[1]);
  if (route.startsWith('/calc/')) {
    assert.ok(html.includes('calc-formula') && html.includes('Worked example'),route);
  }
}
assert.equal((sitemap.match(/<loc>/g)||[]).length,routes.length);
assert.ok((await read('404.html')).includes('noindex,follow'));
assert.ok((await read('robots.txt')).includes('Sitemap: '+SITE_URL+'/sitemap.xml'));
let count=0, molarity;
for(const category of CATEGORIES) {
  const {CALCULATORS} = await import(`../js/calculators/${category.id}.js`);
  for(const calc of CALCULATORS) {
    assert.ok(routes.includes(calculatorMeta(calc).path));
    assert.equal(calc.category,category.id);
    assert.ok(calc.fields.length>1 && calc.formulaText && calc.descriptionContent);
    if(calc.id==='molarity') molarity=calc;
    count++;
  }
}
assert.equal(count,CALCULATOR_COUNT);
assert.equal(canonicalPath('/calc/fundamental/molarity'),'/calc/fundamental/molarity/');
assert.equal(canonicalPath('/calc/fundamental/molarity/index.html'),'/calc/fundamental/molarity/');
assert.ok(Math.abs(parseFormula('NaCl').weight-58.44)<0.01);
assert.ok(Math.abs(parseFormula('C6H12O6').weight-180.156)<0.01);
assert.equal(fromBaseUnit(toBaseUnit(2,'mass','g'),'mass','mg'),2000);
assert.equal(fromBaseUnit(toBaseUnit(2,'mass','mg'),'mass','g'),0.002);
assert.ok(Math.abs(molarity.solve({weight:4.5,mw:180.16,volume:0.5},'molarity')-0.05)<0.001);
console.log(`PASS: ${routes.length} pages, metadata, sitemap, internal links, ${count} calculator definitions and numerical smoke tests.`);
