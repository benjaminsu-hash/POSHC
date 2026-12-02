// Shared script for the Cedar College and Vacation Care portal pages.
// Loads the Policies & Information and Spike text, shows only what applies to this service,
// and builds the "Jump to" list.
(async function () {
  // The Enrolment row is open by default on every screen size (set with `open` in the HTML).

  const service = document.body.dataset.service;          // "cedar" or "vacation"

  // Opened from the admin page's Preview button: show a bar with a way straight back to editing
  if (/[?&]preview=1/.test(location.search)) {
    const bar = document.createElement('div');
    bar.setAttribute('role', 'region'); bar.setAttribute('aria-label', 'Preview');
    bar.style.cssText = 'position:fixed;top:0;left:0;right:0;z-index:99999;display:flex;flex-wrap:wrap;gap:8px 16px;align-items:center;justify-content:space-between;padding:8px 16px;background:#111;color:#fff;font:600 14px/1.3 Inter,system-ui,sans-serif;box-shadow:0 2px 12px rgba(0,0,0,.3)';
    const msg = document.createElement('span'); msg.textContent = 'Preview: this is how visitors see this page.';
    const back = document.createElement('button'); back.type = 'button'; back.textContent = '\u2190 Back to editing';
    back.style.cssText = 'font:inherit;font-weight:700;padding:7px 16px;border-radius:999px;border:2px solid #BEDD96;background:#BEDD96;color:#111;cursor:pointer';
    back.addEventListener('click', () => {
      // Opened from the admin page: close this tab, which returns to the editor with nothing lost
      if (window.opener && !window.opener.closed) { try { window.opener.focus(); } catch (e) { /* ignore */ } window.close(); }
      // If the browser did not close it, go to the editor in this tab
      setTimeout(() => { location.href = '/admin/#edit=' + service; }, 250);
    });
    bar.append(msg, back);
    document.body.prepend(bar);
    document.body.style.paddingTop = '52px';
    const shift = document.createElement('style'); shift.textContent = '.site-header--float { top: 52px !important; }'; document.head.append(shift);   // keep the logo and back button below the bar
  }

  // Desktop layout: a list of sections on the left and the chosen section on the right.
  // Phones keep the expandable rows.
  const desktop = window.matchMedia('(min-width: 900px)');
  const items = [...document.querySelectorAll('.acc-item')];
  const portal = document.querySelector('.portal');
  // Tabs are found by name (data-kind), not by position, so they can be reordered in the HTML
  const POL = items.findIndex((it) => it.dataset.kind === 'policies');
  const SPK = items.findIndex((it) => it.dataset.kind === 'spike');
  const GDE = items.findIndex((it) => it.dataset.kind === 'guide');   // -1 on portals without a Welcome Guide
  let current = 0;                                           // the first tab is shown first

  const side = document.createElement('nav');
  side.className = 'side';
  side.setAttribute('aria-label', 'Sections');
  const sideList = document.createElement('ul');
  const sideSub = {};        // the two sub-items under Policies & Information
  let sideSubList = null;    // the list of policy sections (filled once the text has loaded)
  let sideDrop = null;       // wrapper: section list + the green Parent Acknowledgement button
  const sideSections = {};   // section id -> its button in the left list
  let subOpen = true;        // is the Policies & Information dropdown open?
  let spikeOpen = true;      // is the Spike dropdown open?
  let guideOpen = true;      // is the Welcome Guide dropdown open?
  let guideDrop = null;
  let guideList = null;
  const guideSections = {};
  let spikeDrop = null;      // wrapper for the Spike section list
  let spikeList = null;      // the Spike section list (filled once the text has loaded)
  const spikeSections = {};  // Spike section id -> its button in the left list
  let ready = false;         // set once the page has finished loading its content
  let forcedId = null;       // the section you just clicked (highlighted even if the page can't scroll it to the top)
  const sideButtons = items.map((item, i) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = item.querySelector('h2').textContent;
    b.addEventListener('click', () => {
      if (i === POL && current === POL) { subOpen = !subOpen; layout(); }   // click again to close or open the dropdown
      else if (i === SPK && current === SPK) { spikeOpen = !spikeOpen; layout(); }
      else if (i === GDE && current === GDE) { guideOpen = !guideOpen; layout(); }
      else { if (i === POL) subOpen = true; if (i === SPK) spikeOpen = true; if (i === GDE) guideOpen = true; select(i); }
    });
    li.append(b);
    if (i === POL) {
      // Dropdown under Policies & Information: every section, then a green Parent Acknowledgement button
      b.classList.add('has-sub');
      sideDrop = document.createElement('div');
      sideDrop.className = 'side-drop';
      sideSubList = document.createElement('ul');
      sideSubList.className = 'side-sub';
      const ackBtn = document.createElement('button');
      ackBtn.type = 'button';
      ackBtn.className = 'side-ack';
      ackBtn.textContent = 'Parent Acknowledgement';
      ackBtn.addEventListener('click', () => { subOpen = true; select(POL); showSub('ack'); items[POL].scrollIntoView({ block: 'start' }); });
      sideSub.ack = ackBtn;
      sideDrop.append(sideSubList, ackBtn);
      li.append(sideDrop);
    }
    if (i === SPK) {
      // Dropdown under Spike: its sections
      b.classList.add('has-sub');
      spikeDrop = document.createElement('div');
      spikeDrop.className = 'side-drop';
      spikeList = document.createElement('ul');
      spikeList.className = 'side-sub';
      spikeDrop.append(spikeList);
      li.append(spikeDrop);
    }
    if (i === GDE) {
      // Dropdown under Welcome Guide: its sections
      b.classList.add('has-sub');
      guideDrop = document.createElement('div');
      guideDrop.className = 'side-drop';
      guideList = document.createElement('ul');
      guideList.className = 'side-sub';
      guideDrop.append(guideList);
      li.append(guideDrop);
    }
    sideList.append(li);
    return b;
  });
  side.append(sideList);
  portal.prepend(side);

  function layout() {
    if (desktop.matches) {
      items.forEach((it, i) => { it.hidden = i !== current; it.open = i === current; });
    } else {
      items.forEach((it) => { it.hidden = false; });
    }
    sideButtons.forEach((b, i) => b.setAttribute('aria-current', String(i === current)));
    const open = desktop.matches && current === POL && subOpen;
    sideDrop.hidden = !open;
    sideButtons[POL].setAttribute('aria-expanded', String(open));
    const spikeShown = desktop.matches && current === SPK && spikeOpen;
    spikeDrop.hidden = !spikeShown;
    sideButtons[SPK].setAttribute('aria-expanded', String(spikeShown));
    if (guideDrop) {
      const guideShown = desktop.matches && current === GDE && guideOpen;
      guideDrop.hidden = !guideShown;
      sideButtons[GDE].setAttribute('aria-expanded', String(guideShown));
    }
    if (ready) requestAnimationFrame(updateSpy);
  }
  function select(i) { current = i; layout(); }

  // On desktop the section heading is a title, not a toggle
  items.forEach((it) => it.querySelector('summary').addEventListener('click', (e) => { if (desktop.matches) e.preventDefault(); }));
  desktop.addEventListener('change', () => {
    if (!desktop.matches) items.forEach((it) => { it.open = it.dataset.kind === 'enrolment'; });
    layout();
  });
  layout();

  const key = service === 'cedar' ? 'cedar' : 'vac';       // matches data-s="cedar" / data-s="vac"

  // Sections edited from the admin page replace the original text. If this can't be fetched the original text shows.
  const saved = fetch('/api/content' + (/[?&]edit=1/.test(location.search) ? '?t=' + Date.now() : '')).then((r) => (r.ok ? r.json() : null)).then((d) => (d && d.sections) || {}).catch(() => ({}));

  async function load(id, url) {
    const el = document.getElementById(id);
    if (!el) return;                       // this portal doesn't have that tab
    try {
      const res = await fetch(url);
      if (!res.ok) throw new Error(res.status);
      el.innerHTML = await res.text();
      const prefix = { 'handbook-body': 'handbook', 'spike-body': 'spike', 'guide-body': 'guide' }[id];
      if (prefix) {
        const edits = await saved;
        // Anything above the first section (the intro text and, for Spike, the Open Spike button) becomes one editable block
        const lead = [];
        for (const n of [...el.children]) { if (n.tagName === 'SECTION') break; lead.push(n); }
        if (lead.length) {
          const intro = document.createElement('div');
          intro.className = 'frag-intro'; intro.id = prefix + '-intro';
          el.insertBefore(intro, lead[0]);
          lead.forEach((n) => intro.append(n));
          if (typeof edits[prefix + ':intro'] === 'string') intro.innerHTML = edits[prefix + ':intro'];
        }
        el.querySelectorAll(':scope > section[id]').forEach((sec) => {
          const html = edits[prefix + ':' + sec.id];
          if (typeof html === 'string') sec.innerHTML = html;
        });
      }
    } catch {
      el.innerHTML = '<p>Sorry, this section could not be loaded. Please refresh the page or contact us on <a href="tel:0420244150">0420 244 150</a>.</p>';
      return;
    }
    el.querySelectorAll('[data-s]').forEach((n) => {
      if (!n.dataset.s.split(' ').includes(key)) n.hidden = true;
    });
  }

  saved.then((edits) => {
    [['enrol-body', 'enrol:' + service], ['program-body', 'program:' + service]].forEach(([id, k]) => {
      const el = document.getElementById(id);
      if (el && typeof edits[k] === 'string') el.innerHTML = edits[k];
    });
  });

  await Promise.all([
    load('handbook-body', '/handbook/content.html'),
    load('spike-body', '/spike/content.html'),
    load('guide-body', '/guide/content.html'),
    load('ack-body', '/acknowledgement/content.html'),
  ]);

  // Parent Acknowledgement form: fill in service and date, then send it without leaving the page
  const ackForm = document.getElementById('ack-form');
  if (ackForm) {
    document.getElementById('ack-service').value = service;
    document.getElementById('ack-date').textContent = new Date().toLocaleDateString('en-AU', { day: 'numeric', month: 'long', year: 'numeric' });

    // Signature pad: draw with finger or mouse
    const canvas = document.getElementById('sig-canvas');
    const ctx = canvas.getContext('2d');
    const sigWrap = canvas.parentElement;
    let drawing = false, hasInk = false;
    function clearPad() {
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.strokeStyle = '#000';
      hasInk = false;
      document.getElementById('sig-image').value = '';
    }
    function pos(ev) {
      const r = canvas.getBoundingClientRect();
      return { x: (ev.clientX - r.left) * (canvas.width / r.width), y: (ev.clientY - r.top) * (canvas.height / r.height) };
    }
    canvas.addEventListener('pointerdown', (ev) => {
      drawing = true;
      canvas.setPointerCapture(ev.pointerId);
      const p = pos(ev);
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + 0.01, p.y + 0.01); // so a single tap leaves a dot
      ctx.stroke();
      hasInk = true;
      sigWrap.classList.remove('sig-error');
      ev.preventDefault();
    });
    canvas.addEventListener('pointermove', (ev) => {
      if (!drawing) return;
      const p = pos(ev);
      ctx.lineTo(p.x, p.y);
      ctx.stroke();
      ev.preventDefault();
    });
    ['pointerup', 'pointercancel'].forEach((t) => canvas.addEventListener(t, () => { drawing = false; }));
    document.getElementById('sig-clear').addEventListener('click', clearPad);
    // The saved PDF takes its file name from the page title, so while printing the title becomes
    // "POSHC Parent Acknowledgement - <family name> - <date>"
    let printTitle = '', pageTitle = document.title;
    window.addEventListener('beforeprint', () => { if (printTitle) { pageTitle = document.title; document.title = printTitle; } });
    window.addEventListener('afterprint', () => { if (printTitle) document.title = pageTitle; });
    document.getElementById('ack-print').addEventListener('click', () => window.print());
    clearPad();

    ackForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (!hasInk) {
        sigWrap.classList.add('sig-error');
        sigWrap.scrollIntoView({ block: 'center' });
        return;
      }
      document.getElementById('sig-image').value = canvas.toDataURL('image/png');
      const btn = document.getElementById('ack-submit');
      const err = document.getElementById('ack-error');
      err.hidden = true;
      btn.disabled = true;
      btn.textContent = 'Sending…';
      try {
        const res = await fetch('/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: new URLSearchParams(new FormData(ackForm)).toString(),
        });
        if (!res.ok) throw new Error(res.status);
        // On-screen copy for the parent to save or print (kept only on their screen, not stored by us)
        const fd = new FormData(ackForm);
        const set = (id, v) => { document.getElementById(id).textContent = v; };
        set('rc-service', service === 'cedar' ? 'Cedar College' : 'Vacation Care');
        set('rc-family', fd.get('family-name'));
        set('rc-parents', fd.get('parent-names'));
        set('rc-children', fd.get('children-names'));
        set('rc-signature', fd.get('signature'));
        set('rc-date', new Date().toLocaleString('en-AU', { day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Australia/Adelaide' }));
        const sigImg = document.getElementById('rc-sig-img');
        sigImg.src = fd.get('signature-image');
        sigImg.hidden = false;
        const safeName = String(fd.get('family-name')).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);
        const isoDate = new Date().toLocaleDateString('en-CA', { timeZone: 'Australia/Adelaide' }); // 2026-12-02
        printTitle = 'POSHC Parent Acknowledgement - ' + safeName + ' - ' + isoDate;
        ackForm.hidden = true;
        document.getElementById('ack-done').hidden = false;
        markAckDone();
        document.getElementById('ack-done').scrollIntoView({ block: 'nearest' });
      } catch {
        err.hidden = false;
        btn.disabled = false;
        btn.textContent = 'Submit acknowledgement';
      }
    });
  }

  // "Jump to" list for Policies & Information
  const sections = document.querySelectorAll('#handbook-body > section[data-title]');
  if (sections.length) {
    const nav = document.createElement('nav');
    nav.className = 'toc';
    nav.setAttribute('aria-label', 'Contents');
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

  // Left list: one entry per policy section, with the current one highlighted as you scroll
  sections.forEach((sec) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = sec.dataset.title;
    b.setAttribute('aria-current', 'false');
    b.addEventListener('click', () => {
      subOpen = true;
      select(POL);
      showSub('policies');
      forcedId = sec.id;
      sec.scrollIntoView({ block: 'start' });
    });
    sideSections[sec.id] = b;
    li.append(b);
    sideSubList.append(li);
  });
  // Left list for Spike: one entry per Spike section
  const spikeSecs = document.querySelectorAll('#spike-body > section[data-title]');
  spikeSecs.forEach((sec) => {
    const li = document.createElement('li');
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = sec.dataset.title;
    b.setAttribute('aria-current', 'false');
    b.addEventListener('click', () => { spikeOpen = true; select(SPK); forcedId = sec.id; sec.scrollIntoView({ block: 'start' }); });
    spikeSections[sec.id] = b;
    li.append(b);
    spikeList.append(li);
  });

  // Left list for the Welcome Guide: one entry per section
  const guideSecs = [...document.querySelectorAll('#guide-body > section[data-title]')].filter((sec) => !sec.hidden);
  if (guideList) {
    guideSecs.forEach((sec) => {
      const li = document.createElement('li');
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = sec.dataset.title;
      b.setAttribute('aria-current', 'false');
      b.addEventListener('click', () => { guideOpen = true; select(GDE); forcedId = sec.id; sec.scrollIntoView({ block: 'start' }); });
      guideSections[sec.id] = b;
      li.append(b);
      guideList.append(li);
    });
  }

  // Highlight the section you are reading: the last one whose top has reached the top of the screen
  let spyQueued = false;
  function updateSpy() {
    spyQueued = false;
    if (!desktop.matches) return;
    const mark = (secs, map) => {
      let currentId = null;
      secs.forEach((sec) => { if (sec.getBoundingClientRect().top <= 190) currentId = sec.id; });
      if (!currentId && secs.length) currentId = secs[0].id;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 4;
      if (atBottom) secs.forEach((sec) => { if (sec.getBoundingClientRect().top < window.innerHeight - 80) currentId = sec.id; });
      if (forcedId && map[forcedId]) currentId = forcedId;
      Object.entries(map).forEach(([id, btn]) => btn.setAttribute('aria-current', String(id === currentId)));
    };
    if (current === POL && !policiesView.hidden) mark(sections, sideSections);
    else if (current === SPK) mark(spikeSecs, spikeSections);
    else if (GDE !== -1 && current === GDE) mark(guideSecs, guideSections);
  }
  // Scrolling by hand (wheel, touch or keys) goes back to following where you are
  ['wheel', 'touchstart', 'keydown'].forEach((t) => window.addEventListener(t, () => { forcedId = null; }, { passive: true }));
  window.addEventListener('scroll', () => { if (!spyQueued) { spyQueued = true; requestAnimationFrame(updateSpy); } }, { passive: true });

  // Sub-tabs inside Policies & Information: "Policies" and "Parent Acknowledgement"
  const panel = document.getElementById('policies-panel');
  const policiesView = document.getElementById('handbook-body');
  const ackView = document.getElementById('ack-body');
  const subBar = document.createElement('div');
  subBar.className = 'subtabs';
  subBar.setAttribute('role', 'tablist');
  const subButtons = {};
  [['policies', 'Policies'], ['ack', 'Parent Acknowledgement']].forEach(([id, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.setAttribute('role', 'tab');
    b.textContent = label;
    b.addEventListener('click', () => showSub(id));
    subButtons[id] = b;
    subBar.append(b);
  });
  panel.prepend(subBar);

  // "Action needed" banner above the policies text
  const ackKey = 'poshc-ack-done-' + service;
  const ackDone = () => { try { return localStorage.getItem(ackKey) === '1'; } catch { return false; } };
  const banner = document.createElement('div');
  banner.className = 'ack-banner';
  banner.setAttribute('role', 'note');
  const bannerText = document.createElement('p');
  const bannerBtn = document.createElement('button');
  bannerBtn.type = 'button';
  bannerBtn.className = 'btn';
  bannerBtn.dataset.sub = 'ack';
  bannerBtn.textContent = 'Complete it now';
  banner.append(bannerText, bannerBtn);
  panel.insertBefore(banner, policiesView);

  // Button at the end of the policies text
  const cta = document.createElement('div');
  cta.className = 'ack-cta';
  const ctaTitle = document.createElement('h3');
  const ctaText = document.createElement('p');
  const ctaBtn = document.createElement('button');
  ctaBtn.type = 'button';
  ctaBtn.className = 'btn';
  ctaBtn.dataset.sub = 'ack';
  ctaBtn.textContent = 'Complete your Parent Acknowledgement';
  cta.append(ctaTitle, ctaText, ctaBtn);
  policiesView.append(cta);

  // "Required" tag on the list row and the phone button
  function addTag(button) {
    const label = document.createElement('span');
    label.className = 'ack-label';
    label.textContent = button.textContent;
    const tag = document.createElement('span');
    tag.className = 'req-tag';
    button.textContent = '';
    button.append(label, tag);
    return tag;
  }
  const tags = [addTag(sideSub.ack), addTag(subButtons.ack)];

  function renderAckState() {
    const done = ackDone();
    banner.classList.toggle('is-done', done);
    bannerText.innerHTML = done
      ? '<strong>&#10003; Parent Acknowledgement completed.</strong> Thank you!'
      : '<strong>Action needed:</strong> please complete your Parent Acknowledgement.';
    bannerBtn.hidden = done;
    cta.classList.toggle('is-done', done);
    ctaTitle.textContent = done ? 'Thank you' : 'You\u2019ve finished reading';
    ctaText.textContent = done
      ? 'You have completed your Parent Acknowledgement.'
      : 'Please complete your Parent Acknowledgement to confirm you have read and understood this information.';
    ctaBtn.hidden = done;
    [sideSub.ack, subButtons.ack].forEach((b) => b.classList.toggle('is-done', done));
    tags.forEach((t) => { t.textContent = done ? 'Done \u2713' : 'Required'; });
    updateSubBar();
  }
  // Called after the form is sent: remembers on this device that it has been done
  function markAckDone() {
    try { localStorage.setItem(ackKey, '1'); } catch { /* private mode: just skip */ }
    renderAckState();
  }

  // Phones: while the orange "Action needed" banner is showing, the sub-tab bar is not needed
  let currentSub = 'policies';
  function updateSubBar() { panel.classList.toggle('no-subtabs', currentSub === 'policies' && !ackDone()); }
  function showSub(id) {
    currentSub = id;
    banner.hidden = id !== 'policies';
    policiesView.hidden = id !== 'policies';
    ackView.hidden = id !== 'ack';
    subButtons.policies.setAttribute('aria-selected', String(id === 'policies'));
    subButtons.ack.setAttribute('aria-selected', String(id === 'ack'));
    sideSub.ack.setAttribute('aria-current', String(id === 'ack'));
    if (id === 'ack') Object.values(sideSections).forEach((b) => b.setAttribute('aria-current', 'false'));
    else if (typeof updateSpy === 'function') requestAnimationFrame(updateSpy);
    updateSubBar();
  }
  showSub('policies');
  renderAckState();
  // Links inside the text (data-sub="ack") switch to the acknowledgement
  document.addEventListener('click', (e) => {
    const link = e.target.closest('[data-sub]');
    if (!link) return;
    e.preventDefault();
    showSub(link.dataset.sub);
    select(POL);
    items[POL].scrollIntoView({ block: "start" });
  });

  // Open and scroll to a section if the link has one (e.g. /cedar/#fees)
  if (location.hash === '#parent-acknowledgement') {
    showSub('ack');
    select(POL);
    items[POL].scrollIntoView();
  } else if (location.hash) {
    const target = document.getElementById(location.hash.slice(1));
    if (target) {
      const item = target.closest('details');
      if (item) { item.open = true; select(items.indexOf(item)); }
      target.scrollIntoView();
      // Scroll again once the web font has loaded, because the page height shifts
      if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => target.scrollIntoView());
    }
  }

  await saved;
  window.__portalReady = true;   // the admin editor waits for this
  ready = true;
  requestAnimationFrame(updateSpy);
})();
