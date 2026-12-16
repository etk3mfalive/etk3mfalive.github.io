/* global hexo */
'use strict';

const { join } = require('node:path');
const { escapeHTML } = require('hexo-util');
const categories = new Map([
  ['diary', ['日记', '按月连载的校园生活与见闻。']],
  ['code', ['代码', '算法、数据结构、习题与语言用法。']],
  ['life', ['生活', '独立随想、观影感受与博客构思。']],
  ['study', ['学习', '按课程或知识主题整理的复习资料。']],
  ['record', ['作品记录', '围绕具体作品写下的记录。']]
]);
const collator = new Intl.Collator('zh-CN');
const day = date => date ? date.format('YYYY-MM-DD') : '';

function tagCounts(posts) {
  const counts = new Map();
  for (const post of posts) for (const tag of post.tags) counts.set(tag, (counts.get(tag) || 0) + 1);
  return [...counts].sort((a,b) => b[1] - a[1] || collator.compare(a[0], b[0]));
}

// Keep Hexo's original generators and legacy pagination. Replace only the named landing pages.
hexo.extend.filter.register('after_generate', async function () {
  const root = this.config.root;
  const archive = this.config.archive_dir + '/';
  const categoryDir = this.config.category_dir + '/';
  const tagDir = this.config.tag_dir + '/';
  const posts = this.locals.get('posts').sort('-date').toArray().map(post => ({
    title: post.title,
    href: root + post.path,
    created: day(post.date),
    updated: day(post.updated),
    month: post.diary_month,
    categories: post.categories.toArray().map(item => item.name),
    tags: post.tags.toArray().map(item => item.name)
  }));
  const allTags = tagCounts(posts);
  const cards = this.locals.get('categories').toArray().map(item => {
    const [name, description] = categories.get(item.name) || [item.name, ''];
    const entries = posts.filter(post => post.categories.includes(item.name));
    return { name, description, href: root + item.path, path: item.path, entries, tags: tagCounts(entries) };
  }).sort((a,b) => {
    const order = [...categories.values()].map(([name]) => name);
    const rank = name => order.includes(name) ? order.indexOf(name) : order.length;
    return rank(a.name) - rank(b.name) || collator.compare(a.name, b.name);
  });
  const render = async (path, view, heading, entries, extra = {}) => {
    const html = await this.render.render({ path: join(this.base_dir, 'site-layouts', 'water-blue-home.ejs') }, {
      root, archive, categoryDir, tagDir, site: this.config.title, view, heading, entries, cards, allTags,
      postCount: posts.length, sameDates: posts.every(post => post.created === post.updated),
      canonical: new URL(path, this.config.url.replace(/\/?$/, '/')).href,
      activeTag: '', scoped: [], ...extra
    });
    this.route.set(path, html);
  };
  await Promise.all([
    render('index.html', 'home', 'Posts', posts.slice(0, 10)),
    render(archive, 'archive', '归档', posts),
    render(categoryDir, 'categories', '分类', []),
    render(tagDir, 'tags', '全站标签', []),
    ...cards.map(card=>render(card.path, 'category', card.name, card.entries, {scoped:card.tags})),
    ...this.locals.get('tags').toArray().map(tag=>render(tag.path, 'tag', tag.name,
      posts.filter(post=>post.tags.includes(tag.name)), {activeTag:tag.name}))
  ]);
});

// Leave the NexT article body, metadata, anchors, math and comment hooks intact.
hexo.extend.filter.register('after_render:html', function (html, locals) {
  const about = locals.path === 'about/index.html';
  if (!locals.page || (!locals.page.__post && !about)) return html;
  const root = escapeHTML(this.config.root);
  const current = about ? ' aria-current="page"' : '';
  const nav = `<header class="wb-header"><div class="wb-header-inner"><a class="wb-brand" href="${root}">Sonquain</a><nav aria-label="主导航"><a href="${root}">首页</a><a href="${root}about/"${current}>关于</a><a href="${root}categories/">分类</a><a href="${root}archives/">归档</a></nav></div></header>`;
  const links = about ? '<aside class="wb-author-links" aria-label="站点链接"><a href="https://github.com/etk3mfalive">GitHub</a> · <a href="https://space.bilibili.com/1966526891">Bilibili</a></aside>' : '';
  return html.replace('</head>', `<link rel="stylesheet" href="${root}water-blue/home.css"></head>`)
    .replace(/<body\b([^>]*)>/i, (_, attrs) => `<body data-water-blue-reader${attrs}>${nav}`)
    .replace('</main>', `${links}</main>`);
});
