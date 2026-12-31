import { parseFormula } from '../core/molecule-data.js';
import { formatPair } from '../core/format.js';
import { renderSectionNav } from '../core/section-nav.js';
import { setPageMeta } from '../core/page-meta.js';
import { pageInfo, mwHeroHTML, mwGuideHTML } from '../core/site-content.js';

export function render(container) {
  setPageMeta(pageInfo('/mw/'));
  container.innerHTML = `
    ${mwHeroHTML()}
    <section class="calc-card">
      <div class="field">
        <label for="mw-formula">Formula</label>
        <input id="mw-formula" type="text" autocomplete="off" placeholder="e.g. Ca3(PO4)2, CuSO4.5H2O">
      </div>
      <div class="tool-controls"><span class="field-hint">Try:</span> <button class="btn-secondary" type="button" data-formula="NaCl">NaCl</button><button class="btn-secondary" type="button" data-formula="C6H12O6">C6H12O6</button><button class="btn-secondary" type="button" data-formula="CuSO4·5H2O">CuSO4·5H2O</button></div>
      <div class="result-box" id="mw-result" role="status">Enter a formula above.</div>
    </section>
    ${mwGuideHTML()}
  `;
  renderSectionNav(container, 'mw');

  const input = container.querySelector('#mw-formula');
  const resultBox = container.querySelector('#mw-result');

  input.addEventListener('input', () => {
    resultBox.classList.remove('is-error');
    const formula = input.value.trim();
    if (!formula) { resultBox.textContent = 'Enter a formula above.'; return; }
    const { weight, error } = parseFormula(formula);
    if (error) {
      resultBox.textContent = error;
      resultBox.classList.add('is-error');
    } else {
      resultBox.textContent = "";
      const strong = document.createElement("strong");
      strong.textContent = `${formula} = ${formatPair(weight)} g/mol`;
      resultBox.append(strong);
    }
  });
  container.querySelectorAll('[data-formula]').forEach(button => button.addEventListener('click', () => {
    input.value = button.dataset.formula;
    input.dispatchEvent(new Event('input'));
    input.focus();
  }));
}
