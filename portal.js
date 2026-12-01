// Shared script for the Cedar College and Vacation Care portal pages.
// Loads the handbook and Spike text, shows only what applies to this service,
// and builds the handbook "Jump to" list.
(async function () {
  // On phones every row starts closed, so parents see the whole list first.
  // (On larger screens the Family Handbook row is open by default.)
  if (window.matchMedia('(max-width: 560px)').matches) {
    document.querySelectorAll('.acc-item[open]').forEach((d) => d.removeAttribute('open'));
  }

  const service = document.body.dataset.service;          // "cedar" or "vacation"
  const key = service === 'cedar' ? 'cedar' : 'vac';       // matches data-s="cedar" / data-s="vac"

  async function load(id, url) {
    const el = document.getElementById(id);
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      el.innerHTML = await res.text();
    } catch {
      el.innerHTML = '<p>Sorry, this section could not be loaded. Please refresh the page or contact us on <a href="tel:0420244150">0420 244 150</a>.</p>';
      return;
    }
    el.querySelectorAll('[data-s]').forEach((n) => {
      if (!n.dataset.s.split(' ').includes(key)) n.hidden = true;
    });
  }

  await Promise.all([
    load('handbook-body', '/handbook/content.html'),
    load('spike-body', '/spike/content.html'),
  ]);

  // "Jump to" list for the handbook
  const sections = document.querySelectorAll('#handbook-body > section[data-title]');
  if (sections.length) {
    const nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', 'Handbook contents');
    nav.innerHTML = '<strong>Jump to</strong>';
    const ul = document.createElement('ul');
    sections.forEach((sec) => {
      const li = document.createElement('li');
      const a = document.createElement('a');
      a.href = '#' + sec.id;
      a.textContent = sec.dataset.title;
      li.append(a);
      ul.append(li);
    });
    nav.append(ul);
    document.getElementById('handbook-body').prepend(nav);
  }

  // Open and scroll to a section if the link has one (e.g. /cedar/#fees)
  if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      const item = target.closest('details');
      if (item) item.open = true;
      target.scrollIntoView();
      // Scroll again once the web font has loaded, because the page height shifts
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => target.scrollIntoView());
    }
  }
})();
