// Every public route has a static index.html with its own metadata.
// Enhance it in place and preserve the existing single-page navigation.
import { canonicalPath } from './core/site-content.js';
import { setNotFoundMeta } from './core/page-meta.js';
const app = document.getElementById('app');
const navLinks = document.querySelectorAll('.nav-links a');
let routeId = 0;

function setActiveNav(path) {
  for (const a of navLinks) {
    const href = a.getAttribute('href');
    const active = href === path || (href === '/calculators/' && path.startsWith('/calc/'));
    a.classList.toggle('is-active', active);
    if (active) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
}

async function route() {
  const id = ++routeId;
  const isCurrent = () => id === routeId;
  const path = canonicalPath(window.location.pathname);
  setActiveNav(path);
  if (app._calcCleanup) {
    app._calcCleanup();
    app._calcCleanup = null;
  }
  if (app._calcPageClickHandler) {
    app.removeEventListener('click', app._calcPageClickHandler);
    app._calcPageClickHandler = null;
  }
  app.classList.remove('is-wide');
  if (app._drugSheetCleanup) { app._drugSheetCleanup(); app._drugSheetCleanup = null; }
  if (app._graphCleanup) { app._graphCleanup(); app._graphCleanup = null; }
  if (app._scientificCleanup) { app._scientificCleanup(); app._scientificCleanup = null; }
  const parts = path.split('/').filter(Boolean);
  function notFound() {
    setNotFoundMeta();
    app.innerHTML = '<div class="hero"><h1>Page not found</h1><p><a class="text-link" href="/calculators/">Browse all calculators</a> or <a class="text-link" href="/">return home</a>.</p></div>';
  }
  try {
    if (parts.length === 0) {
      const { render } = await import('./sections/home.js');
      if (isCurrent()) render(app);
    } else if (path === '/units/') {
      const { render } = await import('./sections/units.js');
      if (isCurrent()) render(app);
    } else if (path === '/mw/') {
      const { render } = await import('./sections/molecular-weight.js');
      if (isCurrent()) render(app);
    } else if (path === '/drug-sheets/') {
      const { render } = await import('./sections/drug-sheets.js');
      if (isCurrent()) render(app);
    } else if (path === '/graph/') {
      const { render } = await import('./sections/graph.js');
      if (isCurrent()) render(app);
    } else if (path === '/scientific-calculator/') {
      const {render} = await import('./sections/scientific-calculator.js');
      if(isCurrent()) render(app);
    } else if (path === '/calculators/') {
      const { renderCalculatorsPage } = await import('./sections/calculator-index.js');
      if (isCurrent()) await renderCalculatorsPage(app, isCurrent);
    } else if (parts[0] === 'calc' && parts.length === 3) {
      const { renderSingleCalculator } = await import('./sections/calculator-index.js');
      if (isCurrent() && !await renderSingleCalculator(app, parts[1], parts[2], isCurrent) && isCurrent()) notFound();
    } else if (isCurrent()) notFound();
  } catch (e) {
    if (!isCurrent()) return;
    console.error(e);
    // Keep the server-generated content available if a script cannot load.
    if (!app.querySelector('h1')) app.innerHTML = '<div class="hero"><h1>Unable to load this tool</h1><p>Refresh the page or <a href="/calculators/">browse calculators</a>.</p></div>';
  }
  if (isCurrent()) window.scrollTo(0, 0);
}

document.addEventListener('click', (e) => {
  if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
  const link = e.target.closest('a');
  if (!link || link.target || link.hasAttribute('download')) return;
  const href = link.getAttribute('href');
  if (!href || !href.startsWith('/') || href.startsWith('//')) return;
  const url = new URL(href, window.location.origin);
  if (url.search || url.hash || !(/^\/(?:calculators|units|mw|drug-sheets|graph|scientific-calculator)\/?$/.test(url.pathname) || /^\/calc\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(url.pathname) || url.pathname === '/')) return;
  e.preventDefault();
  if (canonicalPath(url.pathname) !== canonicalPath(window.location.pathname)) {
    history.pushState(null, '', canonicalPath(url.pathname));
    route();
  }
});
window.addEventListener('popstate', route);
if (document.readyState === 'loading') window.addEventListener('DOMContentLoaded', route);
else route();
