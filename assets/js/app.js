/* ==================================================================
   sun-mine · 站点脚本
   —— 由 data.js 提供内容，依次渲染首页 / 归档 / 文章详情
   ================================================================== */

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const esc = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/* ---------- 进场动画 ---------- */
const observeReveals = (root = document) => {
  const items = $$('.reveal', root);
  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.classList.add('is-in');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.06 }
  );
  items.forEach((el) => io.observe(el));
};

/* ---------- 各个视图 ---------- */

const renderHome = () => {
  const featureRoot = $('#feature');
  const listRoot = $('#home-list');
  const topicsRoot = $('#topics');
  const posts = latest();
  const [hero, ...rest] = posts;

  if (featureRoot) {
    featureRoot.innerHTML = `
      <a class="cover" href="post.html?p=${esc(hero.slug)}" data-align="${esc(hero.cover.align)}"
         style="--c-accent:${esc(hero.cover.accent)}"
         aria-label="阅读头条：${esc(hero.title)}">
        <span class="cover-label">头条</span>
        <span class="cover-num">${esc(hero.index)}</span>
        <span class="cover-kicker">${esc(hero.kicker)}</span>
      </a>
      <div class="feature-body">
        <p class="kicker">${esc(hero.kicker)} · 长文</p>
        <h2><a href="post.html?p=${esc(hero.slug)}">${esc(hero.title)}</a></h2>
        <p class="excerpt">${esc(hero.excerpt)}</p>
        <div class="feature-foot">
          <p class="meta"><span>${fmtDate(hero.date)}</span><span>${hero.minutes} 分钟</span><span>${esc(hero.tags[0])}</span></p>
          <a class="link-arrow" href="post.html?p=${esc(hero.slug)}">读全文 <span class="arrow">→</span></a>
        </div>
      </div>`;
  }

  if (listRoot) {
    listRoot.innerHTML = rest
      .slice(0, 5)
      .map(
        (p, i) => `
      <li class="index-row">
        <a href="post.html?p=${esc(p.slug)}">
          <span class="index-no">${esc(p.index)}</span>
          <span class="index-main">
            <h3>${esc(p.title)}</h3>
            <p>${esc(p.excerpt)}</p>
          </span>
          <span class="index-side">
            ${fmtDate(p.date)}
            <span class="read">${p.minutes} 分钟阅读</span>
          </span>
        </a>
      </li>`
      )
      .join('');
  }

  if (topicsRoot) {
    topicsRoot.innerHTML = TOPICS.map(
      (t) => `
      <article class="topic reveal" style="--d:${0.06 * Number(t.no)}s">
        <span class="no">${esc(t.no)}</span>
        <h3>${esc(t.name)}</h3>
        <p>${esc(t.text)}</p>
      </article>`
    ).join('');
  }

  const count = $('#post-count');
  if (count) count.textContent = `${String(POSTS.length).padStart(2, '0')} 篇在刊`;
};

const renderArchive = () => {
  const filterRoot = $('#filters');
  const listRoot = $('#archive');
  if (!listRoot) return;

  const state = { tag: 'all' };
  const tags = allTags();

  const draw = () => {
    const posts = latest().filter((p) => state.tag === 'all' || p.tags.includes(state.tag));
    const years = [...new Set(posts.map((p) => p.date.slice(0, 4)))];

    listRoot.innerHTML = years
      .map(
        (y) => `
      <section class="year-group">
        <div class="year-label">卷 ${y}<strong>${y}</strong></div>
        <ul class="index-list">
          ${posts
            .filter((p) => p.date.startsWith(y))
            .map(
              (p) => `
            <li class="index-row">
              <a href="post.html?p=${esc(p.slug)}">
                <span class="index-no">${esc(p.index)}</span>
                <span class="index-main">
                  <h3>${esc(p.title)}</h3>
                  <p>${esc(p.excerpt)}</p>
                </span>
                <span class="index-side">
                  ${fmtDate(p.date)}
                  <span class="read">${p.minutes} 分钟阅读</span>
                </span>
              </a>
            </li>`
            )
            .join('')}
        </ul>
      </section>`
      )
      .join('');

    const total = $('#archive-count');
    if (total) total.textContent = `${String(posts.length).padStart(2, '0')} 篇`;
  };

  if (filterRoot) {
    filterRoot.innerHTML = [
      `<button class="filter" data-tag="all" aria-pressed="true">全部<span class="n">${POSTS.length}</span></button>`,
      ...tags.map(
        (t) =>
          `<button class="filter" data-tag="${esc(t)}" aria-pressed="false">${esc(t)}<span class="n">${
            POSTS.filter((p) => p.tags.includes(t)).length
          }</span></button>`
      ),
    ].join('');

    filterRoot.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter');
      if (!btn) return;
      state.tag = btn.dataset.tag;
      $$('.filter', filterRoot).forEach((b) => b.setAttribute('aria-pressed', String(b === btn)));
      draw();
    });
  }

  draw();
};

const renderPost = () => {
  const root = $('#article');
  if (!root) return;

  const slug = new URLSearchParams(location.search).get('p');
  const post = getPost(slug);
  const ordered = latest();
  const i = ordered.findIndex((p) => p.slug === post.slug);
  const prev = ordered[i + 1];
  const next = ordered[i - 1];

  document.title = `${post.title} · ${SITE.name}`;
  const desc = $('meta[name="description"]');
  if (desc) desc.setAttribute('content', post.excerpt);

  root.innerHTML = `
    <header class="article-head wrap">
      <p class="kicker">${esc(post.kicker)} · 第 ${esc(post.index)} 篇</p>
      <h1>${esc(post.title)}</h1>
      <p class="standfirst">${esc(post.excerpt)}</p>
      <div class="article-meta">
        <p class="meta"><span>${fmtDate(post.date)}</span><span>${post.minutes} 分钟</span><span>sun-mine</span></p>
        <div class="tags">${post.tags.map((t) => `<span class="tag">${esc(t)}</span>`).join('')}</div>
      </div>
    </header>

    <div class="article-layout wrap">
      <article class="prose">
        ${post.content}
      </article>
      <aside class="marginalia">
        <dl>
          <div><dt>作者</dt><dd>sun-mine</dd></div>
          <div><dt>刊出</dt><dd>${fmtDate(post.date)}</dd></div>
          <div><dt>篇幅</dt><dd>${post.minutes} 分钟</dd></div>
          <div><dt>主题</dt><dd>${esc(post.tags.join(' / '))}</dd></div>
        </dl>
        <a class="back" href="articles.html">← 返回文章索引</a>
      </aside>
    </div>

    <nav class="pager wrap" aria-label="翻页">
      ${
        prev
          ? `<a href="post.html?p=${esc(prev.slug)}"><span class="kick">← 更早</span><span class="ptitle">${esc(prev.title)}</span></a>`
          : `<span class="disabled">← 已是最早一篇</span>`
      }
      ${
        next
          ? `<a href="post.html?p=${esc(next.slug)}"><span class="kick">更新 →</span><span class="ptitle">${esc(next.title)}</span></a>`
          : `<span class="disabled">已是最新一篇 →</span>`
      }
    </nav>`;
};

/* ---------- 阅读进度 ---------- */
const initProgress = () => {
  const bar = $('.progress');
  if (!bar) return;
  const onScroll = () => {
    const h = document.documentElement;
    const max = h.scrollHeight - h.clientHeight;
    bar.style.width = `${max > 0 ? (h.scrollTop / max) * 100 : 0}%`;
  };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll);
  onScroll();
};

/* ---------- 启动 ---------- */
const boot = () => {
  const page = document.body.dataset.page;
  if (page === 'home') renderHome();
  if (page === 'archive') renderArchive();
  if (page === 'post') {
    renderPost();
    initProgress();
  }

  const year = $('#year');
  if (year) year.textContent = new Date().getFullYear();

  observeReveals();
};

document.addEventListener('DOMContentLoaded', boot);
