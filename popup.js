const BASE = 'https://doc.rust-lang.org';

async function load() {
  const d = await chrome.storage.local.get(['rbt_read', 'rbt_pages']);
  const read = d.rbt_read || {};
  const pages = d.rbt_pages || [];
  const text = document.getElementById('text');
  const fill = document.getElementById('fill');
  const next = document.getElementById('next');
  const msg = document.getElementById('msg');

  if (!pages.length) {
    text.textContent = 'No chapter list yet.';
    msg.textContent = 'Open the Rust Book once so the extension can load the table of contents.';
    next.textContent = 'Open the Rust Book';
    next.onclick = () => chrome.tabs.create({ url: BASE + '/book/' });
    fill.style.width = '0';
    return;
  }

  const done = pages.filter((p) => read[p]).length;
  const pct = Math.round((done / pages.length) * 100);
  text.textContent = `${done} of ${pages.length} pages read (${pct}%)`;
  fill.style.width = pct + '%';

  const firstUnread = pages.find((p) => !read[p]);
  if (firstUnread) {
    next.textContent = 'Continue with next unread page';
    next.onclick = () => chrome.tabs.create({ url: BASE + firstUnread });
  } else {
    next.textContent = 'All done!';
    next.disabled = true;
  }
}

document.getElementById('reset').addEventListener('click', async () => {
  if (confirm('Clear all Rust Book reading progress?')) {
    await chrome.storage.local.remove('rbt_read');
    load();
  }
});

load();
