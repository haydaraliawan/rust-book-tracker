(() => {
  const READ_KEY = "rbt_read"; // { "/book/ch01-01-installation.html": timestamp }
  const PAGES_KEY = "rbt_pages"; // ordered list of all chapter paths (from the sidebar)
  const DWELL_MS = 4000; // must stay on the page at least this long before auto-marking

  // ---------- helpers ----------
  function norm(href) {
    try {
      const u = new URL(href, location.href);
      if (u.origin !== location.origin) return null;
      let p = u.pathname;
      if (!p.startsWith("/book/")) return null;
      if (p.endsWith("/")) p += "index.html";
      if (p.endsWith("/print.html") || p.endsWith("/toc.html")) return null;
      return p;
    } catch (e) {
      return null;
    }
  }

  async function getRead() {
    const d = await chrome.storage.local.get(READ_KEY);
    return d[READ_KEY] || {};
  }

  async function setRead(path, value) {
    const r = await getRead();
    if (value) r[path] = Date.now();
    else delete r[path];
    await chrome.storage.local.set({ [READ_KEY]: r });
  }

  // ---------- sidebar (runs in whichever frame holds the chapter list) ----------
  let links = [];

  function decorate() {
    const found = [...document.querySelectorAll("ol.chapter a[href]")];
    if (!found.length) return false;

    const pages = [];
    links = [];
    found.forEach((a) => {
      const p = norm(a.getAttribute("href"));
      if (!p) return;
      a.dataset.rbtPath = p;
      if (!a.querySelector(".rbt-check")) {
        const c = document.createElement("span");
        c.className = "rbt-check";
        c.title = "Click to mark as read / unread";
        c.addEventListener("click", async (e) => {
          e.preventDefault();
          e.stopPropagation();
          const r = await getRead();
          await setRead(p, !r[p]);
        });
        a.prepend(c);
      }
      links.push(a);
      if (!pages.includes(p)) pages.push(p);
    });

    ensureProgressBox();
    chrome.storage.local.get(PAGES_KEY).then((d) => {
      const old = d[PAGES_KEY] || [];
      if (JSON.stringify(old) !== JSON.stringify(pages)) {
        chrome.storage.local.set({ [PAGES_KEY]: pages });
      }
    });
    paint();
    return true;
  }

  function ensureProgressBox() {
    if (document.querySelector(".rbt-progress")) return;
    const box = document.createElement("div");
    box.className = "rbt-progress";
    box.innerHTML =
      '<div class="rbt-progress-text"></div>' +
      '<div class="rbt-progress-track"><div class="rbt-progress-fill"></div></div>';
    const host = document.querySelector(".sidebar-scrollbox") || document.body;
    host.prepend(box);
  }

  async function paint() {
    if (!links.length) return;
    const read = await getRead();
    const unique = new Set();
    let done = 0;
    links.forEach((a) => {
      const p = a.dataset.rbtPath;
      const isRead = !!read[p];
      a.classList.toggle("rbt-read", isRead);
      const c = a.querySelector(".rbt-check");
      if (c) c.textContent = isRead ? "\u2713" : "";
      if (!unique.has(p)) {
        unique.add(p);
        if (isRead) done++;
      }
    });
    const total = unique.size;
    const pct = total ? Math.round((done / total) * 100) : 0;
    const text = document.querySelector(".rbt-progress-text");
    const fill = document.querySelector(".rbt-progress-fill");
    if (text) text.textContent = `Progress: ${done} / ${total} pages (${pct}%)`;
    if (fill) fill.style.width = pct + "%";
  }

  // ---------- reading tracker (top frame only) ----------
  function atBottom() {
    const candidates = [
      document.scrollingElement || document.documentElement,
      document.querySelector(".content"),
      document.querySelector(".page"),
      document.querySelector("#content"),
    ].filter(Boolean);
    let sawScrollable = false;
    for (const el of candidates) {
      if (el.scrollHeight > el.clientHeight + 4) {
        sawScrollable = true;
        if (el.scrollTop + el.clientHeight >= el.scrollHeight - 80) return true;
      }
    }
    return !sawScrollable; // short page that fits on screen
  }

  function track() {
    const path = norm(location.href);
    if (!path) return;

    const badge = document.createElement("button");
    badge.className = "rbt-badge";
    badge.type = "button";
    document.body.appendChild(badge);

    let isRead = false;
    let autoDone = false;
    const t0 = Date.now();

    function render() {
      badge.classList.toggle("rbt-badge-read", isRead);
      badge.textContent = isRead
        ? "\u2713 Read (click to undo)"
        : "Mark as read";
    }

    badge.addEventListener("click", async () => {
      autoDone = true; // user took control; stop auto-marking on this load
      await setRead(path, !isRead);
    });

    getRead().then((r) => {
      isRead = !!r[path];
      autoDone = isRead;
      render();
    });

    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[READ_KEY]) {
        isRead = !!(changes[READ_KEY].newValue || {})[path];
        render();
      }
    });

    function check() {
      if (autoDone || isRead) return;
      if (Date.now() - t0 >= DWELL_MS && atBottom()) {
        autoDone = true;
        setRead(path, true);
      }
    }
    document.addEventListener("scroll", check, true);
    setInterval(check, 1000);
    render();
  }

  // ---------- theme sync ----------
  const THEMES = ["light", "rust", "coal", "navy", "ayu"];

  function themeRoot() {
    // The sidebar can live in an iframe, so read the theme from the top page.
    try {
      if (window !== window.top) return window.top.document.documentElement;
    } catch (e) {}
    return document.documentElement;
  }

  function applyTheme() {
    const root = themeRoot();
    const theme = THEMES.find((t) => root.classList.contains(t)) || "light";
    document.documentElement.setAttribute("data-rbt-theme", theme);
  }

  function watchTheme() {
    applyTheme();
    new MutationObserver(applyTheme).observe(themeRoot(), {
      attributes: true,
      attributeFilter: ["class"],
    });
  }
  // ---------- boot ----------
  function init() {
    // Sidebar may be in this document (older mdBook) or in the toc.html iframe (newer).

    watchTheme();

    if (!decorate()) {
      const mo = new MutationObserver(() => {
        if (decorate()) mo.disconnect();
      });
      mo.observe(document.documentElement, { childList: true, subtree: true });
      setTimeout(() => mo.disconnect(), 10000);
    }
    chrome.storage.onChanged.addListener((changes, area) => {
      if (area === "local" && changes[READ_KEY]) paint();
    });

    if (window === window.top) track();
  }

  init();
})();
