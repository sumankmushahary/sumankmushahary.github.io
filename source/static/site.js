// Drop-down boxes (opening one closes the others), book tabs, and links that open the right box
{
  const boxes = [...document.querySelectorAll('details.box')];
  boxes.forEach(d => d.addEventListener('toggle', () => { if (d.open && d.hasAttribute('name')) boxes.forEach(o => { if (o !== d) o.open = false; }); }));
  const all = document.getElementById('open-all');
  if (all) {
    all.hidden = false;
    all.onclick = () => {
      const open = all.textContent.startsWith('Open');
      boxes.forEach(d => { if (open) { d.removeAttribute('name'); d.open = true; } else { d.open = d.id === 'publications'; d.setAttribute('name', 'sec'); } });
      all.textContent = open ? 'Close the sections' : 'Open the full CV';
    };
  }
  const books = [...document.querySelectorAll('article.panel')], tabs = [...document.querySelectorAll('a.tab')];
  const showBook = b => {
    books.forEach(x => { x.hidden = x !== b; });
    tabs.forEach(t => { const on = t.hash === '#' + b.id; t.classList.toggle('active', on); on ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'); });
  };
  const go = () => {
    const el = location.hash && document.getElementById(location.hash.slice(1));
    const box = el && el.closest('details.box'), book = el && el.closest('article.panel');
    if (box) { boxes.forEach(o => { if (o.getAttribute('name') || o === box) o.open = o === box; }); }
    if (books.length) showBook(book || books[0]);
    if (el && el !== book) requestAnimationFrame(() => el.scrollIntoView());
  };
  tabs.forEach(t => t.addEventListener('click', e => { e.preventDefault(); history.replaceState(null, '', t.hash); showBook(document.getElementById(t.hash.slice(1))); }));
  addEventListener('hashchange', go); go();
  // The email address is put together only when the icon is pressed, so it is not written on the page
  document.querySelectorAll('button.mail').forEach(b => {
    b.hidden = false;
    b.onclick = () => { location.href = 'mailto:' + b.dataset.u + '@' + b.dataset.d; };
  });
  // Link icons copy the short address; without clipboard access they simply open it
  const said = Object.assign(document.createElement('span'), { className: 'said', role: 'status' });
  document.querySelectorAll('a[data-copy]').forEach(a => a.addEventListener('click', async e => {
    if (!navigator.clipboard || e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault(); a.after(said);
    try { await navigator.clipboard.writeText(a.href); said.textContent = 'Link copied'; } catch { location.href = a.href; return; }
    clearTimeout(said.t); said.t = setTimeout(() => { said.textContent = ''; }, 2000);
  }));
}
