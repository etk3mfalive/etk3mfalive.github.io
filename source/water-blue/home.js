'use strict';

const searchInput = document.getElementById('title-search');
const sortField = document.getElementById('sort-field');
const sortDirection = document.getElementById('sort-direction');
const postList = document.getElementById('post-list');
const resultsStatus = document.getElementById('results-status');
const normalize = text => text.trim().normalize('NFKC').toLowerCase();
const posts = [...postList.children].map(row => ({
  row,
  date: row.querySelector('time'),
  title: normalize(row.querySelector('.post-title').textContent)
}));

function renderArchive() {
  const query = normalize(searchInput.value);
  const field = sortField.value;
  const direction = sortDirection.value === 'oldest' ? 1 : -1;
  const matches = posts.filter(post => post.title.includes(query)).sort((a, b) => {
    const left = a.row.dataset[field];
    const right = b.row.dataset[field];
    if (!left || !right) return Number(!left) - Number(!right);
    return direction * left.localeCompare(right);
  });
  for (const { row, date } of matches) {
    const value = row.dataset[field];
    if (value) date.setAttribute('datetime', value);
    else date.removeAttribute('datetime');
    date.textContent = value || '未公开';
  }
  postList.replaceChildren(...matches.map(post => post.row));
  resultsStatus.textContent = matches.length ? `${matches.length} 篇文章` : '没有匹配的标题';
}

searchInput.addEventListener('input', renderArchive);
sortField.addEventListener('change', renderArchive);
sortDirection.addEventListener('change', renderArchive);
document.getElementById('archive-controls').hidden = false;
renderArchive();

const cover = document.querySelector('.cover');
function updateCover() {
  const distance = Math.max(1, cover.offsetHeight * 0.7);
  cover.style.setProperty('--cover-opacity', Math.max(0, Math.min(1, 1 - window.scrollY / distance)));
}
window.addEventListener('scroll', updateCover, { passive:true });
window.addEventListener('resize', updateCover);
updateCover();
