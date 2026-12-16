/* global hexo */
'use strict';

const { join } = require('node:path');
const monthLabels = new Map([
  ['2026-Q4/2026-October', '10 月'],
  ['2026-Q4/2026-November', '11 月']
]);

hexo.extend.filter.register('after_init', function () {
  const originalIndex = this.extend.generator.get('index');
  this.extend.generator.register('index', async function (locals) {
    const routes = await originalIndex.call(this, locals);
    const root = this.config.root;
    const day = date => date ? date.toISOString().slice(0, 10) : '';
    const posts = locals.posts.sort('-date').toArray().map(post => {
      const key = post.path.replace(/(?:\/index\.html)?\/$|\/index\.html$/g, '');
      return {
        title: post.title,
        href: root + post.path,
        created: day(post.date),
        updated: day(post.updated),
        month: monthLabels.get(key) || ''
      };
    });
    const featured = ['2026-Q4/website-final/', '2026-Q2/2026-June/']
      .map(path => posts.find(post => post.href === root + path)).filter(Boolean);
    const html = await this.render.render({ path: join(this.base_dir, 'site-layouts', 'water-blue-home.ejs') }, {
      root,
      title: this.config.title,
      posts,
      featured,
      sameDates: posts.length > 0 && posts.every(post => post.created === post.updated)
    });
    return routes.map(route => this.route.format(route.path) === 'index.html'
      ? { path: route.path, data: html }
      : route);
  });
});
