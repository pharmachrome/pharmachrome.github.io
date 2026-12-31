import {sectionNavHTML} from './section-nav.js';
import { MAX_ROWS,MAX_STEP } from './graph-model.js';
import { graphSVG } from './graph-export.js';
import { makeFullPageChart,CHART_TYPES,chartType,inputKind } from './graph-charts.js';
export function graphRowHTML(index,type='linear'){
  const meta=chartType(type),family=inputKind(type);
  const category=family==='category'||family==='box',hist=family==='hist';
  const x=category?`<input class="graph-x" type="text" maxlength="48" aria-label="Category, row ${index+1}" placeholder="Group" autocomplete="off">`:`<input class="graph-x" type="number" ${type==='linear'?'min="0"':''} step="any" inputmode="decimal" aria-label="${meta.xHeader|| (hist?'Measurement':'X coordinate')}, row ${index+1}" placeholder="${meta.xHeader|| (hist?'Value':'X')}" autocomplete="off">`;
  const y=hist?'':`<td><input class="graph-y" type="number" ${type==='linear'||type==='pie'?'min="0"':''} step="any" inputmode="decimal" aria-label="${meta.yHeader||(category?'Value':'Y coordinate')}, row ${index+1}" placeholder="${meta.yHeader||(category?'Value':'Y')}" autocomplete="off"></td>`;
  return `<tr><td>${x}</td>${y}</tr>`;
}
function groupedOptions(){
 const groups=new Map();
 for(const t of CHART_TYPES){const group=t.group||'General scientific charts';if(!groups.has(group))groups.set(group,[]);groups.get(group).push(t);}
 return [...groups].map(([name,items])=>`<optgroup label="${name}">${items.map(t=>`<option value="${t.id}">${t.label}</option>`).join('')}</optgroup>`).join('');
}
export function graphHTML() {
  return `${sectionNavHTML('graph')}<div class="hero graph-hero"><h1>Graph Paper Generator</h1><p>Plot your pharmaceutical practical and research observations as metric graphs and scientific charts. Download full-page A4 PDF or SVG files.</p></div>
  <div class="graph-tool" id="graph-tool">
    <div class="graph-layout">
      <section class="graph-panel" aria-labelledby="graph-input-title">
        <h2 id="graph-input-title">Coordinates</h2>
        <p class="graph-help" id="graph-help">Enter X and Y values in pairs. Points and axis scales update as you type.</p>
        <fieldset id="graph-controls" disabled>
          <legend class="graph-visually-hidden">Graph input controls</legend>
          <label for="graph-type" class="graph-type-label">Graph type</label>
          <select id="graph-type">${groupedOptions()}</select>
          <table class="graph-table" aria-label="Graph coordinates">
            <thead><tr><th scope="col" id="graph-col-x">X-axis</th><th scope="col" id="graph-col-y">Y-axis</th></tr></thead>
            <tbody id="graph-rows">${[0,1,2].map(i=>graphRowHTML(i)).join('')}</tbody>
          </table>
          <div class="graph-actions">
            <button type="button" class="btn-secondary" id="graph-add"><span aria-hidden="true">+</span> Add row</button>
            <button type="button" class="btn-secondary" id="graph-remove" disabled>Remove last</button>
            <button type="button" class="graph-text-button" id="graph-reset">Clear</button>
          </div>
          <div id="graph-pharma-params" class="graph-labels" hidden>
            <label for="graph-param-a" id="graph-param-a-label">Parameter 1</label>
            <input id="graph-param-a" type="number" min="0" step="any" inputmode="decimal">
            <label for="graph-param-b" id="graph-param-b-label">Parameter 2</label>
            <input id="graph-param-b" type="number" min="0" step="any" inputmode="decimal">
          </div>
          <div id="graph-bins-wrap" class="graph-labels" hidden>
            <label for="graph-bins">Histogram bins (blank = automatic)</label>
            <input id="graph-bins" type="number" min="1" max="30" step="1" placeholder="Auto">
          </div>
          <div class="graph-labels"><h3>Graph labels</h3>
            <label for="graph-title">Title</label><input id="graph-title" type="text" maxlength="90" placeholder="e.g. Drug release profile">
            <label id="graph-x-label-caption" for="graph-x-label">X-axis label (include units)</label><input id="graph-x-label" type="text" maxlength="65" placeholder="e.g. Time (min)">
            <label id="graph-y-label-caption" for="graph-y-label">Y-axis label (include units)</label><input id="graph-y-label" type="text" maxlength="65" placeholder="e.g. Drug released (%)">
            <label class="graph-check" id="graph-connect-wrap"><input id="graph-connect" type="checkbox"> Connect points in entry order</label>
          </div>
          <details class="graph-scale" id="graph-scale"><summary>Axis scale settings (optional)</summary>
            <p class="graph-help">Both axes start at 0. Above 10, the axis ends at the next whole number above its largest value. Every bold 10 mm division carries one numbered tick. Auto scales increase the step only when the range otherwise exceeds the A4 plotting area. Enable manual scales to set whole units per 10 mm and ten major divisions; the preview and exports use that same scale.</p>
            <label class="graph-check"><input id="graph-manual" type="checkbox"> Use manual axis scales</label>
            <div class="graph-scale-grid">
              <label for="graph-x-step">X units per 10 mm<input id="graph-x-step" type="number" value="1" step="1" min="1" max="${MAX_STEP}" disabled></label>
              <label for="graph-y-step">Y units per 10 mm<input id="graph-y-step" type="number" value="1" step="1" min="1" max="${MAX_STEP}" disabled></label>
            </div>
          </details>
        </fieldset>
        <p class="graph-status" id="graph-status" role="status" aria-live="polite"></p>
        <p class="graph-help graph-limit" id="graph-limit">Up to ${MAX_ROWS} coordinate pairs. Supports nonnegative whole numbers and decimals.</p>
      </section>
      <section class="graph-panel graph-output" aria-labelledby="graph-preview-title">
        <div class="graph-output-head"><div><h2 id="graph-preview-title">Graph preview</h2><p class="graph-help" id="graph-scale-summary">X: 0–10 · Y: 0–10 · 1 mm grid</p></div><div class="graph-downloads"><button id="graph-pdf" class="btn-primary" type="button" disabled>Download PDF</button><button id="graph-svg" class="btn-secondary" type="button" disabled>SVG</button></div></div>
        <div class="graph-pdf-layout" id="graph-pdf-layout-wrap"><label for="graph-pdf-layout">PDF layout</label><select id="graph-pdf-layout"><option value="metric">Exact square metric grid (original size)</option><option value="fit">Fit A4 proportionally (same X/Y scale)</option></select></div>
        <label class="graph-check graph-preview-toggle"><input type="checkbox" id="graph-print-preview"> Preview full A4 PDF page</label>
        <div class="graph-paper-preview" id="graph-preview">${graphSVG(makeFullPageChart(),{preview:true})}</div>
        <p class="graph-print-note"><strong>PDF printing:</strong> Exact metric grid preserves the original size and 1/5/10 mm spacing. Fit A4 proportionally enlarges both axes by the same factor without stretching; its physical grid is enlarged. The actual scales are stated in the PDF. Print at Actual size (100%), not Fit to page. The full-page preview shows the selected PDF layout.</p>
      </section>
    </div>
    <noscript><p class="site-note">Enable JavaScript to enter coordinates and download an individual graph.</p></noscript>
    <section class="tool-links"><h2>Metric graph paper for pharmacy practicals</h2><p>The linear graph uses 1 mm minor divisions, intermediate lines every 5 mm and heavier lines every 10 mm. Both axes start at zero and the ranges adjust to the data. PDF exports keep the same numeric endpoints and align all labels, grid lines and data. The default PDF and SVG retain original 1/5/10 mm spacing. Optional proportional enlargement retains the graph’s shape and numeric ticks but changes the physical grid size. Log–log and semi-log charts instead use base-10 spacing on their logarithmic axes. Bar, histogram, pie, calibration and box plots provide additional laboratory and research visualizations. Pharmacy-specific modes include dissolution and release kinetics (zero order, first order, Higuchi, Korsmeyer–Peppas, Hixson–Crowell and Weibull), pharmacokinetic profiles and absorption/excretion plots, steady-state permeation and particle-size characterization.</p><p>PDF provides a vector grid for accurate print geometry; SVG can be inserted into a report without losing grid resolution. The on-screen preview is resized to fit the browser and should not be measured as physical paper.</p></section>
    <section class="tool-links"><h2>Pharmaceutical graph methods</h2>
    <p>Enter raw experimental observations. Release-model plots transform the data automatically and use unweighted least-squares fits with a free intercept if at least three distinct eligible X values are available. A model's R² is calculated on its fitted coordinates and is not a valid direct comparison across different response transformations. For Korsmeyer–Peppas, only positive time and 0 &lt; release ≤ 60% are fitted; this is relative to the total releasable amount, not an arbitrary last measurement.</p>
    <p>PK estimates describe only the supplied experimental observations. Select terminal or steady-state points independently. Michaelis–Menten is the observed rate plot; Lineweaver–Burk estimates are based on a reciprocal fit, not direct nonlinear fitting. Wagner–Nelson requires compatible independently supplied elimination rate and total AUC, with one-compartment first-order elimination assumptions. These educational estimates are not clinical dosing recommendations or analytical/regulatory validation.</p>
    <p>Methods and further reading: <a href="https://www.pci.nic.in/pdf/Syllabus_B_Pharm.pdf" rel="noopener" target="_blank">PCI B.Pharm syllabus</a>; <a href="https://www.pci.nic.in/pdf/Syllabus_M_Pharm.pdf" rel="noopener" target="_blank">PCI M.Pharm syllabus</a>; <a href="https://www.mdpi.com/1999-4923/13/10/1703" rel="noopener" target="_blank">drug dissolution and kinetic models</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7468471/" rel="noopener" target="_blank">Korsmeyer–Peppas fitting range</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC4779109/" rel="noopener" target="_blank">Wagner–Nelson and IVIVC assumptions</a>; <a href="https://www.fda.gov/media/70939/download" rel="noopener" target="_blank">FDA IVIVC guidance</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC3881672/" rel="noopener" target="_blank">permeation flux</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC7604385/" rel="noopener" target="_blank">reciprocal enzyme kinetics</a>; <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10610132/" rel="noopener" target="_blank">particle-size percentiles and span</a>.</p></section>
    <p class="site-note">Verify entered measurements, axes, units and printed dimensions independently before using the graph in an experimental report.</p>
  </div>`;
}
