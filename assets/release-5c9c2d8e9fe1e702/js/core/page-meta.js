import { fullTitle, SITE_URL, schemaFor } from './site-content.js';

function upsertMeta(attribute, name, content) {
  let el = document.head.querySelector(`meta[${attribute}="${name}"]`);
  if (!el) { el = document.createElement('meta'); el.setAttribute(attribute, name); document.head.appendChild(el); }
  el.setAttribute('content', content);
}

export function setPageMeta(info, calc = null) {
  document.title = fullTitle(info);
  upsertMeta('name', 'description', info.description);
  upsertMeta('name', 'robots', 'index,follow');
  upsertMeta('property', 'og:title', fullTitle(info));
  upsertMeta('property', 'og:description', info.description);
  upsertMeta('property', 'og:url', SITE_URL + info.path);
  let canonical = document.head.querySelector('link[rel="canonical"]');
  if (!canonical) { canonical = document.createElement('link'); canonical.rel='canonical'; document.head.appendChild(canonical); }
  canonical.href = SITE_URL + info.path;
  document.getElementById('page-schema')?.remove();
  const schema = schemaFor(info, calc);
  if (schema) {
    const el = document.createElement('script');
    el.type = 'application/ld+json';
    el.id = 'page-schema';
    el.textContent = JSON.stringify(schema);
    document.head.appendChild(el);
  }
}

export function setNotFoundMeta() {
  document.title = 'Page not found | Pharmachrome';
  upsertMeta('name','robots','noindex,follow');
  document.querySelector('link[rel="canonical"]')?.remove();
  document.getElementById('page-schema')?.remove();
}
