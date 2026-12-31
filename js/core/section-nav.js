// Shared previous/next navigation, in the same order as the main menu.
const MAIN_SECTIONS = [
 {id:'home',label:'Home',href:'/'},
 {id:'calculators',label:'Calculators',href:'/calculators/'},
 {id:'units',label:'Units',href:'/units/'},
 {id:'mw',label:'Molecular weight',href:'/mw/'},
 {id:'drug-sheets',label:'Drug sheets',href:'/drug-sheets/'},
 {id:'graph',label:'Graph paper',href:'/graph/'},
 {id:'scientific',label:'Scientific calculator',href:'/scientific-calculator/'}
];
export function sectionNavHTML(currentId){
 const idx=MAIN_SECTIONS.findIndex(s=>s.id===currentId);
 if(idx<0)return '';
 const prev=MAIN_SECTIONS[(idx-1+MAIN_SECTIONS.length)%MAIN_SECTIONS.length],next=MAIN_SECTIONS[(idx+1)%MAIN_SECTIONS.length];
 return `<nav class="section-nav" aria-label="Previous and next tools"><a class="nav-btn" href="${prev.href}">← ${prev.label}</a><a class="nav-btn" href="${next.href}">${next.label} →</a></nav>`;
}
export function renderSectionNav(container,currentId){
 container.insertAdjacentHTML('afterbegin',sectionNavHTML(currentId));
}
