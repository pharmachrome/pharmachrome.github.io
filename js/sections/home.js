import { setPageMeta } from '../core/page-meta.js';
import { homeHTML, pageInfo } from '../core/site-content.js';
export function render(container) {
  setPageMeta(pageInfo('/'));
  container.innerHTML = homeHTML();
}
