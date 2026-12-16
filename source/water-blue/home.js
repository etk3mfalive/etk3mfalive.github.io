'use strict';

const view = document.body.dataset.view;
if (view === 'home') {
  const archive = document.querySelector('.wb-header nav a:last-child');
  const legacyArchive = () => { if (location.hash === '#archives') location.replace(archive.href); };
  legacyArchive();
  window.addEventListener('hashchange', legacyArchive);
  const cover = document.querySelector('.wb-cover');
  const fade = () => cover.style.setProperty('--cover-opacity', Math.max(0, 1 - window.scrollY / Math.max(1, cover.offsetHeight * .7)));
  window.addEventListener('scroll', fade, { passive:true });
  window.addEventListener('resize', fade);
  fade();
}

if (view === 'archive' || view === 'category') {
  const archiveView = view === 'archive';
  const list = document.getElementById('post-list');
  const input = document.getElementById('title-search');
  const buttons = [...document.querySelectorAll('[data-sort]')];
  const filter = document.getElementById('tag-filter');
  const clear = document.getElementById('clear-tag');
  const global = document.getElementById('global-tag');
  const globalBase = global?.href;
  const normalize = value => value.trim().normalize('NFKC').toLowerCase();
  const rows = [...list.children].map(element => ({
    element, title: normalize(element.querySelector('.wb-post-title').textContent),
    time: element.querySelector('time'),
    tags: [...element.querySelectorAll('[data-filter-tag]')].map(link => link.dataset.filterTag)
  }));
  const params = () => new URLSearchParams(location.search);
  let field = 'created', ascending = false;

  function render() {
    const tag = params().get('tag') || '';
    const query = normalize(input?.value || '');
    const sorted = rows.slice().sort((a,b) => {
      const left = a.element.dataset[field], right = b.element.dataset[field];
      if (!left || !right) return Number(!left) - Number(!right);
      return (ascending ? 1 : -1) * left.localeCompare(right);
    });
    let matches = 0;
    for (const { element, title, time, tags } of sorted) {
      element.hidden = !title.includes(query) || (tag !== '' && !tags.includes(tag));
      if (!element.hidden) matches++;
      const value = element.dataset[field];
      if (value) time.dateTime = value;
      else time.removeAttribute('datetime');
      time.textContent = value || '未公开';
    }
    list.append(...sorted.map(row => row.element));
    filter.hidden = !tag;
    document.getElementById('active-tag').textContent = tag;
    const clearUrl = new URL(location.href);
    clearUrl.searchParams.delete('tag');
    clear.href = clearUrl.href;
    if (global) global.href = globalBase + '?tag=' + encodeURIComponent(tag);
    for (const link of document.querySelectorAll('[data-filter-tag]')) {
      if (link.dataset.filterTag === tag) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
    for (const button of buttons) {
      const active = button.dataset.sort === field;
      const up = active && ascending;
      const label = button.dataset.sort === 'created' ? '创建时间' : '更新时间';
      button.textContent = label + (up ? ' ↑' : ' ↓');
      button.setAttribute('aria-label', label + '，' + (up ? '从旧到新' : '从新到旧'));
      button.setAttribute('aria-pressed', String(active));
    }
    document.getElementById('results-status').textContent = matches ? `${matches} 篇文章` : '0 篇文章 · 没有匹配的文章';
  }

  function updateTag(tag) {
    const url = new URL(location.href);
    if (tag) url.searchParams.set('tag', tag);
    else url.searchParams.delete('tag');
    if (url.href !== location.href) history.pushState(null, '', url.href);
    render();
  }
  document.addEventListener('click', event => {
    const link = event.target.closest('a[data-filter-tag], #clear-tag');
    if (!link || event.button || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
    event.preventDefault();
    updateTag(link.dataset.filterTag || '');
    if (!link.isConnected || link.closest('[hidden]')) document.getElementById('results-status').focus({preventScroll:true});
  });
  document.getElementById('results-status').tabIndex = -1;
  input?.addEventListener('input', render);
  for (const button of buttons) button.addEventListener('click', () => {
    const next = button.dataset.sort;
    ascending = next === field && !ascending;
    field = next;
    render();
  });
  window.addEventListener('popstate', render);
  if (archiveView) document.getElementById('archive-controls').hidden = false;
  render();
}
