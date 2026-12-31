import { UNIT_FAMILIES, TEMPERATURE_UNITS, toBaseUnit, fromBaseUnit, unitsFor } from '../core/unit-data.js';
import { renderSectionNav } from '../core/section-nav.js';
import { setPageMeta } from '../core/page-meta.js';
import { pageInfo, unitsHeroHTML, unitsGuideHTML } from '../core/site-content.js';

const TYPE_LABELS = {
  mass: 'Mass', volume: 'Volume', amount: 'Amount (moles)', length: 'Length',
  time: 'Time', concentration: 'Lab Concentration', radioactivity: 'Radioactivity',
  temperature: 'Temperature'
};
const ALL_TYPES = [...Object.keys(UNIT_FAMILIES), 'temperature'];

export function render(container) {
  setPageMeta(pageInfo('/units/'));
  container.innerHTML = `
    ${unitsHeroHTML()}
    <section class="calc-card">
      <div class="field">
        <label for="unit-type">Quantity type</label>
        <select id="unit-type"></select>
      </div>
      <div class="unit-convert-row">
        <input id="unit-value" aria-label="Value to convert" type="number" step="any" autocomplete="off" placeholder="Value">
        <select id="unit-from" aria-label="From unit"></select>
        <span class="unit-convert-arrow">→</span>
        <select id="unit-to" aria-label="To unit"></select>
      </div>
      <div class="tool-controls"><button class="btn-secondary" id="unit-swap" type="button">Swap units</button></div>
      <div class="result-box" id="unit-result" role="status">Enter a value above.</div>
    </section>
    ${unitsGuideHTML()}
  `;
  renderSectionNav(container, 'units');

  const typeSelect = container.querySelector('#unit-type');
  const fromSelect = container.querySelector('#unit-from');
  const toSelect = container.querySelector('#unit-to');
  const valueInput = container.querySelector('#unit-value');
  const resultBox = container.querySelector('#unit-result');

  for (const t of ALL_TYPES) {
    const opt = document.createElement('option');
    opt.value = t;
    opt.textContent = TYPE_LABELS[t] || t;
    typeSelect.appendChild(opt);
  }

  function populateUnitSelects() {
    const type = typeSelect.value;
    const units = type === 'temperature' ? TEMPERATURE_UNITS : unitsFor(type);
    for (const sel of [fromSelect, toSelect]) {
      sel.innerHTML = '';
      for (const u of units) {
        const opt = document.createElement('option');
        opt.value = u;
        opt.textContent = u;
        sel.appendChild(opt);
      }
    }
    if (units.length > 1) toSelect.selectedIndex = 1;
  }

  function convert() {
    const type = typeSelect.value;
    const raw = parseFloat(valueInput.value);
    if (!Number.isFinite(raw)) { resultBox.textContent = 'Enter a value above.'; return; }
    const base = toBaseUnit(raw, type, fromSelect.value);
    const out = fromBaseUnit(base, type, toSelect.value);
    if (!Number.isFinite(out)) { resultBox.textContent = 'Result is outside the supported numeric range.'; return; }
    const rounded = Math.abs(out) >= 1e12 || (out !== 0 && Math.abs(out) < 1e-6)
      ? Number(out.toPrecision(8)).toString() : String(Math.round(out * 1e6) / 1e6);
    const strong = document.createElement('strong');
    strong.textContent = `${raw} ${fromSelect.value} = ${rounded} ${toSelect.value}`;
    resultBox.replaceChildren(strong);
  }

  typeSelect.addEventListener('change', () => { populateUnitSelects(); convert(); });
  fromSelect.addEventListener('change', convert);
  toSelect.addEventListener('change', convert);
  valueInput.addEventListener('input', convert);

  container.querySelector('#unit-swap').addEventListener('click', () => {
    [fromSelect.value, toSelect.value] = [toSelect.value, fromSelect.value];
    convert();
  });
  populateUnitSelects();
}
