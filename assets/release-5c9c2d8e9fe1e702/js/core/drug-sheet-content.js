import {sectionNavHTML} from './section-nav.js';
import { FIELDS, MAX_SHEETS } from './drug-sheet-model.js';
import { escapeHtml } from './site-content.js';
function fieldHTML(field) {
  const id = 'ds-' + field.id;
  const input = field.short
    ? `<input id="${id}" name="${field.id}" type="text" maxlength="${field.limit}" ${field.required ? 'required' : ''} autocomplete="off">`
    : `<textarea id="${id}" name="${field.id}" maxlength="${field.limit}" rows="${field.full ? 5 : 4}"></textarea>`;
  return `<div class="ds-field${field.full || field.id === 'drug-class'?' ds-full':''}"><label for="${id}">${escapeHtml(field.label)}${field.required?' <span aria-hidden="true">*</span>':''}</label>${input}</div>`;
}
export function drugSheetsHTML() {
  return `${sectionNavHTML('drug-sheets')}<div class="hero ds-hero"><h1>Drug Sheet Generator</h1><p>Create pharmacology study notes, organize multiple drugs and download printable A4 drug sheets.</p></div>
  <div class="drug-sheets" id="drug-sheets">
    <div class="ds-layout">
      <section class="ds-panel" aria-labelledby="ds-form-title">
        <div class="ds-panel-heading"><h2 id="ds-form-title">Add a drug sheet</h2><p>Enter drug details from your own verified study sources.</p></div>
        <form id="ds-form" autocomplete="off">
          <fieldset id="ds-form-controls" disabled>
            <legend class="ds-visually-hidden">Drug sheet information</legend>
            <div class="ds-form-grid">${FIELDS.map(fieldHTML).join('')}</div>
            <div class="ds-form-actions"><button type="submit" class="btn-primary" id="ds-save">Save drug</button><button type="button" class="btn-secondary" id="ds-clear">Clear form</button></div>
          </fieldset>
          <p class="ds-status ds-form-status" id="ds-form-status" role="status" aria-live="polite"></p>
        </form>
      </section>
      <aside class="ds-panel ds-sidebar" aria-labelledby="ds-list-title">
        <div class="ds-panel-heading"><h2 id="ds-list-title">Your drug sheets <span class="ds-count" id="ds-count">0</span></h2><p>Saved sheets stay in this browser on this device.</p></div>
        <div class="ds-export-actions">
          <button type="button" class="btn-primary" id="ds-pdf" disabled>Download PDF</button>
          <button type="button" class="btn-secondary" id="ds-blank" disabled>Blank sheet PDF</button>
        </div>
        <div class="ds-status" id="ds-status" role="status" aria-live="polite"></div>
        <label class="ds-search-label" for="ds-search">Find saved sheets</label>
        <input id="ds-search" type="search" placeholder="Search by drug name or class" disabled>
        <div id="ds-list" class="ds-list"><p class="ds-empty">No drug sheets yet. Fill in the form and save a drug.</p></div>
        <div class="ds-backup"><h3>Backup your notes</h3><p>Export an editable backup or import a previously exported file. Existing sheets are kept.</p>
          <div class="ds-form-actions"><button type="button" class="btn-secondary" id="ds-export" disabled>Export backup</button><button type="button" class="btn-secondary" id="ds-import" disabled>Import backup</button><input id="ds-file" type="file" accept=".json,application/json" hidden></div>
        </div>
      </aside>
    </div>
    <noscript><p class="site-note">Enable JavaScript to save your drug sheets and generate PDFs.</p></noscript>
    <section class="tool-links"><h2>How to use the drug sheet generator</h2><p>Fill in the generic name and any other study fields, then save the drug sheet. Add, edit or duplicate up to ${MAX_SHEETS} sheets. Download all saved sheets as one A4 PDF, or download a blank sheet for handwritten notes.</p><p>Long notes continue onto additional pages so text is not cut off. The generator works on your entries only; it does not provide or verify drug information.</p></section>
    <p class="site-note">For pharmacy education and personal study only. Verify all medication information against current authoritative sources. Do not enter patient identifiers or confidential clinical records. Browser storage can be cleared; keep a backup of important notes.</p>
  </div>`;
}
