import { setPageMeta } from '../core/page-meta.js';
import { pageInfo } from '../core/site-content.js';
import { drugSheetsHTML } from '../core/drug-sheet-content.js';
import { STORAGE_KEY, MAX_SHEETS, FIELDS, makeId, emptySheet, validateSheet, normalizeSheets, decodeBackup, encodeBackup, mergeBackup } from '../core/drug-sheet-model.js';
import { generateDrugSheetPDF } from '../core/drug-sheet-pdf.js';

let sessionSheets = null;
let storageBlocked = false;
function readSheets() {
  if (sessionSheets !== null) return sessionSheets;
  try {
    const text = localStorage.getItem(STORAGE_KEY);
    sessionSheets = text ? normalizeSheets(JSON.parse(text)) : [];
  } catch {
    storageBlocked = true;
    sessionSheets = [];
  }
  return sessionSheets;
}
function persist(sheets) {
  sessionSheets = sheets;
  if (storageBlocked) return false;
  try { localStorage.setItem(STORAGE_KEY,JSON.stringify(sheets)); return true; }
  catch { storageBlocked = true; return false; }
}
function downloadBlob(blob,name) {
  const href=URL.createObjectURL(blob);
  const anchor=document.createElement('a');
  anchor.href=href;
  anchor.download=name;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(()=>URL.revokeObjectURL(href),60000);
}
export function render(container) {
  setPageMeta(pageInfo('/drug-sheets/'));
  container.classList.add('is-wide');
  container.innerHTML = drugSheetsHTML();
  const el=id=>container.querySelector('#ds-'+id);
  const form=el('form'), list=el('list'), search=el('search');
  let sheets = readSheets();
  let editingId=null, busy=false, disposed=false;
  const inputs = Object.fromEntries(FIELDS.map(f=>[f.id,el(f.id)]));
  const formMessage=el('form-status'), status=el('status');

  function message(text,error=false,target=status) {
    if(disposed) return;
    target.textContent=text;
    target.classList.toggle('is-error',error);
  }
  function storageMessage(action,target=status) {
    const ok=persist(sheets);
    message(ok?action:action+' Browser storage is unavailable; export a backup before closing this tab.',!ok,target);
  }
  function setControls() {
    el('form-controls').disabled=busy;
    el('blank').disabled=busy;
    el('pdf').disabled=busy || sheets.length===0;
    el('export').disabled=busy || sheets.length===0;
    el('import').disabled=busy;
    search.disabled=busy;
    list.querySelectorAll('button').forEach(button=>button.disabled=busy);
  }
  function resetForm() {
    editingId=null;
    form.reset();
    el('form-title').textContent='Add a drug sheet';
    el('save').textContent='Save drug';
    message('',false,formMessage);
  }
  function fillForm(drug,duplicate=false) {
    for(const f of FIELDS) inputs[f.id].value=drug[f.id]||'';
    editingId=duplicate?null:drug.id;
    el('form-title').textContent=duplicate?'Duplicate drug sheet':'Edit drug sheet';
    el('save').textContent=duplicate?'Save as new drug':'Update drug';
    message(duplicate?'Edit the copy as needed, then save it as a new sheet.':'',false,formMessage);
    renderList();
    inputs['generic-name'].focus({preventScroll:true});
    el('form-title').scrollIntoView({block:'start',behavior:'smooth'});
  }
  function button(label,action,drug) {
    const b=document.createElement('button');
    b.type='button';
    b.className='btn-secondary'+(action==='delete'?' ds-delete':'');
    b.textContent=label;
    b.dataset.action=action;
    b.dataset.sheetId=drug.id;
    b.setAttribute('aria-label',label+' '+drug['generic-name']);
    return b;
  }
  function renderList() {
    const term=search.value.trim().toLowerCase();
    const filtered=sheets.filter(d=>['generic-name','brand-name','drug-class'].some(key=>d[key].toLowerCase().includes(term)));
    el('count').textContent=String(sheets.length);
    list.replaceChildren();
    if (!filtered.length) {
      const p=document.createElement('p');p.className='ds-empty';
      p.textContent=sheets.length?'No drug sheets match your search.':'No drug sheets yet. Fill in the form and save a drug.';
      list.append(p);
    }
    for(const drug of filtered) {
      const card=document.createElement('article');card.className='ds-sheet-card';
      if(drug.id===editingId) card.classList.add('is-editing');
      const name=document.createElement('h3');name.className='ds-drug-name';name.textContent=drug['generic-name'];
      const meta=document.createElement('p');meta.className='ds-drug-meta';
      meta.textContent=[drug['brand-name'],drug['drug-class']].filter(Boolean).join(' · ') || 'No brand or class entered';
      const actions=document.createElement('div');actions.className='ds-card-actions';
      for(const [label,action] of [['Edit','edit'],['Duplicate','duplicate'],['PDF','pdf'],['Delete','delete']]) actions.append(button(label,action,drug));
      card.append(name,meta,actions);list.append(card);
    }
    setControls();
  }
  form.addEventListener('submit',event=>{
    event.preventDefault();
    if(busy) return;
    try {
      const data=validateSheet(Object.fromEntries(FIELDS.map(f=>[f.id,inputs[f.id].value])));
      if (editingId) {
        if(!sheets.some(d=>d.id===editingId)) throw Error('That sheet is no longer available.');
        sheets=sheets.map(d=>d.id===editingId?{...data,id:editingId}:d);
      } else {
        if(sheets.length>=MAX_SHEETS) throw Error('The saved-sheet limit has been reached. Export a backup and delete unused sheets.');
        sheets=[...sheets,{...data,id:makeId()}];
      }
      const verb=editingId?'Drug sheet updated.':'Drug sheet saved.';
      resetForm();renderList();storageMessage(verb,formMessage);
    } catch (err) { message(err.message,true,formMessage); }
  });
  el('clear').addEventListener('click',()=>{resetForm();renderList();inputs['generic-name'].focus();});
  search.addEventListener('input',renderList);
  list.addEventListener('click',event=>{
    const b=event.target.closest('button[data-action]');
    if(!b || busy) return;
    const drug=sheets.find(d=>d.id===b.dataset.sheetId);
    if(!drug) return;
    switch(b.dataset.action) {
      case 'edit':fillForm(drug);break;
      case 'duplicate':fillForm(drug,true);break;
      case 'pdf':exportPDF([drug],'pharmachrome-drug-sheet.pdf');break;
      case 'delete':
        if(!window.confirm('Delete "'+drug['generic-name']+'"? This removes the saved sheet.')) return;
        sheets=sheets.filter(d=>d.id!==drug.id);
        if(editingId===drug.id) resetForm();
        renderList();storageMessage('Drug sheet deleted.');break;
    }
  });
  async function exportPDF(entries,filename) {
    if(busy || !entries.length) return;
    busy=true;setControls();
    message('Preparing A4 PDF…');
    try {
      const blob=await generateDrugSheetPDF(entries,(drug,total,page,count)=>{
        if(disposed) throw Error('Download cancelled after leaving the page.');
        message(`Preparing drug ${drug} of ${total} · page ${page} of ${count}…`);
      });
      if(!disposed) {
        downloadBlob(blob,filename);
        message('PDF prepared. Check your browser downloads.');
      }
    } catch(err) { message('Could not create PDF: '+(err.message||'Please try again.'),true); }
    finally { busy=false; if(!disposed) setControls(); }
  }
  el('pdf').addEventListener('click',()=>exportPDF(sheets,'pharmachrome-drug-sheets.pdf'));
  el('blank').addEventListener('click',()=>exportPDF([emptySheet()],'pharmachrome-blank-drug-sheet.pdf'));
  el('export').addEventListener('click',()=>{
    if(!sheets.length) return;
    try {
      downloadBlob(new Blob([encodeBackup(sheets)],{type:'application/json'}),'pharmachrome-drug-sheets-backup.json');
      message('Backup prepared. Check your browser downloads.');
    } catch(err) { message('Could not export backup: '+err.message,true); }
  });
  el('import').addEventListener('click',()=>el('file').click());
  el('file').addEventListener('change',async event=>{
    const file=event.target.files?.[0];
    event.target.value='';
    if(!file || busy) return;
    try {
      if(file.size>12*1024*1024) throw Error('Backup is too large.');
      const incoming=decodeBackup(await file.text());
      if(disposed) return;
      const merged=mergeBackup(sheets,incoming);
      if(!merged.added) { message('No new sheets were found in this backup.');return; }
      if(!window.confirm(`Import ${merged.added} new drug sheet(s)? Existing saved sheets will be kept.`)) return;
      sheets=merged.sheets;
      renderList();storageMessage(`${merged.added} drug sheet(s) imported.`);
    } catch(err) { message('Could not import backup: '+err.message,true); }
  });
  container._drugSheetCleanup=()=>{disposed=true;};
  renderList();
  if(storageBlocked) message('Browser storage is unavailable or could not be read. New notes will be kept for this tab only; export a backup before closing.',true);
}
