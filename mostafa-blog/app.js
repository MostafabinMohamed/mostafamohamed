(() => {
  "use strict";

  const posts = Array.isArray(window.BLOG_POSTS) ? window.BLOG_POSTS : [];
  const quotes = Array.isArray(window.BLOG_QUOTES) ? window.BLOG_QUOTES : [];
  const page = document.body.dataset.page;

  const escapeHTML = (value = "") => String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));

  const dateValue = value => {
    const date = new Date(`${value || "2000-01-01"}T00:00:00`);
    return Number.isNaN(date.getTime()) ? 0 : date.getTime();
  };

  const formatDate = value => {
    if (!value) return "";
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return escapeHTML(value);
    return new Intl.DateTimeFormat("ar-EG", { year: "numeric", month: "long", day: "numeric" }).format(date);
  };

  const sorted = list => [...list].sort((a, b) => dateValue(b.date) - dateValue(a.date));
  const writingPosts = () => sorted(posts.filter(post => post.type === "writing"));
  // كل مقال من نوع writing يدخل الأرشيف تلقائيًا، والمواد archive تظهر فيه فقط.
  const archivePosts = () => sorted(posts.filter(post => post.type === "writing" || post.type === "archive"));

  function header() {
    const links = [
      ["home", "index.html", "الرئيسية"],
      ["writings", "writings.html", "الكتابات"],
      ["archive", "archive.html", "الأرشيف"]
    ];
    const el = document.getElementById("site-header");
    if (!el) return;
    el.innerHTML = `<header class="site-header"><div class="header-inner">
      <a class="wordmark" href="index.html">مصطفى محمد<span>.</span></a>
      <nav class="main-nav" aria-label="التنقل الرئيسي">
        ${links.map(([key, href, label]) => `<a href="${href}" class="${page === key || (page === "article" && key === "writings") ? "active" : ""}">${label}</a>`).join("")}
      </nav>
      <span class="menu-note">كتابات وأرشيف شخصي</span>
    </div></header>`;
  }

  function footer() {
    const el = document.getElementById("site-footer");
    if (!el) return;
    el.innerHTML = `<footer class="site-footer"><div class="footer-inner">
      <span class="footer-name">مصطفى محمد</span>
      <span>مساحة شخصية للكتابة والحفظ</span>
      <div class="footer-meta">
        <span>© ${new Date().getFullYear()}</span>
        <a class="social-link" href="https://www.facebook.com/profile.php?id=61592133960951" target="_blank" rel="noopener noreferrer" aria-label="فيسبوك" title="فيسبوك"><i class="fa-brands fa-facebook-f" aria-hidden="true"></i></a>
      </div>
    </div></footer>`;
  }

  function card(post) {
    return `<a class="post-card" href="article.html?id=${encodeURIComponent(post.id)}">
      <div class="post-meta"><time>${formatDate(post.date)}</time><span class="post-category">${escapeHTML(post.category || "متنوع")}</span></div>
      <h3>${escapeHTML(post.title)}</h3>
      <p>${escapeHTML(post.excerpt || "")}</p>
      <span class="card-arrow">اقرأ المزيد ←</span>
    </a>`;
  }

  function initHome() {
    const latest = document.getElementById("home-latest");
    if (latest) {
      const list = writingPosts().slice(0, 3);
      latest.innerHTML = list.length ? list.map(card).join("") : `<div class="empty-state">لا توجد كتابات بعد.</div>`;
    }
    if (!quotes.length) {
      const panel = document.querySelector(".quote-section");
      if (panel) panel.hidden = true;
      return;
    }
    let current = 0;
    const text = document.getElementById("home-quote-text");
    const author = document.getElementById("home-quote-author");
    const count = document.getElementById("quote-count");
    const render = () => {
      const quote = quotes[current];
      text.textContent = quote.text || "";
      author.textContent = quote.author || "";
      count.textContent = `${current + 1} / ${quotes.length}`;
    };
    document.getElementById("quote-prev")?.addEventListener("click", () => {
      current = (current - 1 + quotes.length) % quotes.length; render();
    });
    document.getElementById("quote-next")?.addEventListener("click", () => {
      current = (current + 1) % quotes.length; render();
    });
    render();
  }

  function searchableText(post) {
    const blocks = Array.isArray(post.content) ? post.content.filter(x => x.type === "text").map(x => x.value).join(" ") : "";
    return [post.title, post.excerpt, post.category, post.author, post.source, post.body, blocks].join(" ").toLocaleLowerCase("ar");
  }

  function initListing() {
    const listEl = document.getElementById("post-list");
    const searchEl = document.getElementById("post-search");
    const filterEl = document.getElementById("category-filter");
    const countEl = document.getElementById("results-count");
    if (!listEl || !searchEl || !filterEl) return;

    const source = page === "archive" ? archivePosts() : writingPosts();
    const categories = [...new Set(source.map(post => post.category).filter(Boolean))].sort((a,b) => a.localeCompare(b, "ar"));
    filterEl.innerHTML = `<option value="all">كل التصنيفات</option>` + categories.map(cat => `<option value="${escapeHTML(cat)}">${escapeHTML(cat)}</option>`).join("");

    const render = () => {
      const term = searchEl.value.trim().toLocaleLowerCase("ar");
      const category = filterEl.value;
      const filtered = source.filter(post =>
        (category === "all" || post.category === category) &&
        (!term || searchableText(post).includes(term))
      );
      countEl.textContent = `${filtered.length} مادة`;
      if (!filtered.length) {
        listEl.innerHTML = `<div class="empty-state">لا توجد نتائج مطابقة. جرّب كلمة أو تصنيفًا آخر.</div>`;
        return;
      }
      listEl.innerHTML = filtered.map(post => `<a class="listing-item" href="article.html?id=${encodeURIComponent(post.id)}">
        <time class="listing-date">${formatDate(post.date)}</time>
        <div class="listing-content">
          <h2>${escapeHTML(post.title)}</h2>
          <p>${escapeHTML(post.excerpt || "")}</p>
          <div class="listing-meta"><span>${escapeHTML(post.category || "متنوع")}</span><span>${escapeHTML(post.author || "—")}</span></div>
        </div>
        <span class="listing-arrow">←</span>
      </a>`).join("");
    };
    searchEl.addEventListener("input", render);
    filterEl.addEventListener("change", render);
    render();
  }

  function inlineFormat(text) {
    return escapeHTML(text).replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
  }

  function renderText(value) {
    const lines = String(value || "").replace(/\r\n/g, "\n").split("\n");
    const chunks = [];
    let paragraph = [];
    let quote = [];
    const flushParagraph = () => {
      if (paragraph.length) {
        chunks.push(`<p>${paragraph.map(inlineFormat).join("<br>")}</p>`);
        paragraph = [];
      }
    };
    const flushQuote = () => {
      if (quote.length) {
        chunks.push(`<blockquote><p>${quote.map(inlineFormat).join("<br>")}</p></blockquote>`);
        quote = [];
      }
    };
    for (const line of lines) {
      if (line.trim().startsWith(">")) {
        flushParagraph();
        quote.push(line.trim().replace(/^>\s?/, ""));
      } else if (!line.trim()) {
        flushParagraph(); flushQuote();
      } else {
        flushQuote(); paragraph.push(line);
      }
    }
    flushParagraph(); flushQuote();
    return chunks.join("");
  }

  function safeURL(raw) {
    try {
      const url = new URL(raw, window.location.href);
      if (["http:", "https:"].includes(url.protocol)) return url.href;
    } catch (_) {}
    return "";
  }

  function videoEmbed(raw) {
    const safe = safeURL(raw);
    if (!safe) return "";
    try {
      const url = new URL(safe);
      let id = "";
      if (url.hostname.includes("youtu.be")) id = url.pathname.slice(1);
      else if (url.hostname.includes("youtube.com")) id = url.searchParams.get("v") || url.pathname.split("/").filter(Boolean).pop();
      else if (url.hostname.includes("vimeo.com")) id = url.pathname.split("/").filter(Boolean).pop();
      if (id && url.hostname.includes("youtube")) return `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}`;
      if (id && url.hostname.includes("vimeo")) return `https://player.vimeo.com/video/${encodeURIComponent(id)}`;
    } catch (_) {}
    return "";
  }

  function mediaBlock(block) {
    const url = safeURL(block.url || "");
    if (!url) return "";
    const caption = block.caption ? `<figcaption>${escapeHTML(block.caption)}</figcaption>` : "";
    if (block.type === "image") {
      return `<figure class="article-media"><img src="${escapeHTML(url)}" alt="${escapeHTML(block.alt || block.caption || "")}" loading="lazy" onerror="this.closest('figure').hidden=true">${caption}</figure>`;
    }
    if (block.type === "audio") {
      const isFile = /\.(mp3|wav|ogg|m4a|aac)(\?|#|$)/i.test(url);
      const player = isFile
        ? `<audio controls preload="metadata" src="${escapeHTML(url)}"></audio>`
        : `<iframe loading="lazy" title="${escapeHTML(block.title || "مشغل صوت")}" src="${escapeHTML(url)}" allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"></iframe>`;
      return `<figure class="article-media">${player}${caption}</figure>`;
    }
    if (block.type === "video") {
      const isFile = /\.(mp4|webm|ogv|mov)(\?|#|$)/i.test(url);
      const embed = videoEmbed(url);
      const player = isFile
        ? `<video controls preload="metadata" src="${escapeHTML(url)}"></video>`
        : embed
          ? `<iframe loading="lazy" title="${escapeHTML(block.title || "مشغل فيديو")}" src="${escapeHTML(embed)}" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen></iframe>`
          : `<a class="media-link" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">مشاهدة الفيديو ←</a>`;
      return `<figure class="article-media">${player}${caption}</figure>`;
    }
    return "";
  }

  function initArticle() {
    const container = document.getElementById("article-content");
    if (!container) return;
    const id = new URLSearchParams(window.location.search).get("id");
    const post = posts.find(item => item.id === id);
    if (!post) {
      container.innerHTML = `<div class="empty-state">هذه المادة غير موجودة. <a class="text-link" href="writings.html">العودة إلى الكتابات</a></div>`;
      return;
    }
    document.title = `${post.title} — مصطفى محمد`;
    const body = Array.isArray(post.content)
      ? post.content.map(block => block.type === "text" ? renderText(block.value) : mediaBlock(block)).join("")
      : renderText(post.body || "");
    container.innerHTML = `
      <header class="article-header">
        <div class="post-meta"><time>${formatDate(post.date)}</time><span class="post-category">${escapeHTML(post.category || "متنوع")}</span></div>
        <h1>${escapeHTML(post.title)}</h1>
        ${post.excerpt ? `<p class="article-excerpt">${escapeHTML(post.excerpt)}</p>` : ""}
        <div class="article-byline"><span class="byline-author">بقلم: ${escapeHTML(post.author || "غير محدد")}</span>${post.source ? `<span>المصدر: ${escapeHTML(post.source)}</span>` : ""}</div>
      </header>
      <div class="article-body">${body}</div>
      ${post.source ? `<div class="article-source">المصدر: ${escapeHTML(post.source)}</div>` : ""}
    `;
  }

  header();
  footer();
  if (page === "home") initHome();
  if (page === "writings" || page === "archive") initListing();
  if (page === "article") initArticle();
})();
