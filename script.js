/* Stanward front end. No dependencies, no backend: forms are checked in the browser and never sent. */
(() => {
  'use strict';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const root = document.documentElement;
  const QUOTE_EMAIL = 'hello@stanward.example';
  const CAREERS_EMAIL = 'careers@stanward.example';

  /* Header, menu, back to top */
  const header = $('.site-header');
  const menuBtn = $('.menu-btn');
  const nav = $('#nav');
  const toTop = $('.to-top');
  const behind = [$('main'), $('.footer'), toTop];

  const onScroll = () => {
    header.classList.toggle('solid', scrollY > 40);
    toTop.classList.toggle('on', scrollY > innerHeight);
  };
  addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  const setMenu = (open) => {
    root.classList.toggle('menu-open', open);
    menuBtn.setAttribute('aria-expanded', open);
    $('.menu-label').textContent = open ? 'Close' : 'Menu';
    behind.forEach((el) => { el.inert = open; });
  };
  menuBtn.addEventListener('click', () => setMenu(!root.classList.contains('menu-open')));
  nav.addEventListener('click', (e) => { if (e.target.closest('a')) setMenu(false); });
  addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && root.classList.contains('menu-open')) { setMenu(false); menuBtn.focus(); }
  });
  matchMedia('(min-width: 1180px)').addEventListener('change', (e) => { if (e.matches) setMenu(false); });

  /* Current section in the navigation */
  const links = new Map($$('.nav ul a').map((a) => [a.hash.slice(1), a]));
  const watched = [['top', $('.hero')], ...['about', 'services', 'industries', 'careers', 'contact'].map((id) => [id, document.getElementById(id)])];
  const mark = new IntersectionObserver((entries) => entries.forEach((en) => {
    const link = links.get(watched.find(([, el]) => el === en.target)[0]);
    if (en.isIntersecting) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  }), { rootMargin: '-45% 0px -54%' });
  watched.forEach(([, el]) => mark.observe(el));

  /* Posts stand up when they come into view */
  const seen = new IntersectionObserver((entries) => entries.forEach((en) => {
    if (en.isIntersecting) { en.target.classList.add('seen'); seen.unobserve(en.target); }
  }), { threshold: 0.15 });
  $$('.steps, .lineup').forEach((el) => seen.observe(el));

  /* Keep the back-to-top button off form fields on small screens */
  const formsShown = new Set();
  const cover = new IntersectionObserver((entries) => {
    entries.forEach((en) => formsShown[en.isIntersecting ? 'add' : 'delete'](en.target));
    toTop.classList.toggle('over-form', formsShown.size > 0);
  });
  $$('form').forEach((f) => cover.observe(f));

  /* Industries: links become tabs once scripts run */
  $$('[data-tabs]').forEach((group) => {
    const list = $('.ind-tabs', group);
    const tabs = $$('a', list);
    const panels = tabs.map((t) => $(t.hash));
    list.setAttribute('role', 'tablist');
    const select = (i, focus) => {
      tabs.forEach((t, n) => {
        t.setAttribute('aria-selected', n === i);
        t.tabIndex = n === i ? 0 : -1;
        panels[n].hidden = n !== i;
      });
      if (focus) tabs[i].focus();
    };
    tabs.forEach((t, i) => {
      t.setAttribute('role', 'tab');
      t.id = `tab-${panels[i].id}`;
      t.setAttribute('aria-controls', panels[i].id);
      panels[i].setAttribute('role', 'tabpanel');
      panels[i].setAttribute('aria-labelledby', t.id);
      t.addEventListener('click', (e) => { e.preventDefault(); select(i); });
      t.addEventListener('keydown', (e) => {
        const to = { ArrowDown: i + 1, ArrowRight: i + 1, ArrowUp: i - 1, ArrowLeft: i - 1, Home: 0, End: tabs.length - 1 }[e.key];
        if (to !== undefined) { e.preventDefault(); select((to + tabs.length) % tabs.length, true); }
        if (e.key === ' ') { e.preventDefault(); select(i); }
      });
    });
    select(0);
  });

  /* Links that pre-select a service or position */
  const flash = (el) => { el.classList.remove('flash'); void el.offsetWidth; el.classList.add('flash'); };
  const fill = (el, value) => { el.value = value; flash(el); if (el.getAttribute('aria-invalid')) check(el); };
  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-service], [data-position]');
    if (!a) return;
    if (a.dataset.service) fill($('#q-type'), a.dataset.service);
    if (a.dataset.position) fill($('#a-position'), a.dataset.position);
  });

  /* Site plan: count posts, hand the number to the form */
  const plan = $('#plan');
  const posts = $$('.plan-board button', plan);
  const shiftsNow = () => $('input[name=shifts]:checked', plan);
  const count = () => {
    const chosen = posts.filter((p) => p.getAttribute('aria-pressed') === 'true');
    const shifts = +shiftsNow().value;
    const people = chosen.length * shifts;
    $('#plan-count').textContent = people;
    $('#plan-text').textContent = people === 0 ? 'Mark at least one post on the plan'
      : `${people === 1 ? 'person' : 'people'} to start the conversation`;
    $('#plan-use').disabled = people === 0;
    return { chosen, people };
  };
  posts.forEach((p) => p.addEventListener('click', () => {
    p.setAttribute('aria-pressed', p.getAttribute('aria-pressed') !== 'true');
    count();
  }));
  $$('input[name=shifts]', plan).forEach((r) => r.addEventListener('change', count));
  $('#plan-use').addEventListener('click', () => {
    const { chosen, people } = count();
    const line = `Posts to cover: ${chosen.map((p) => p.textContent.trim().toLowerCase()).join(', ')} (${shiftsNow().nextElementSibling.textContent.toLowerCase()}).`;
    const notes = $('#q-notes');
    const rest = notes.value.split('\n').filter((l) => l && !l.startsWith('Posts to cover:'));
    fill(notes, [line, ...rest].join('\n'));
    fill($('#q-number'), people);
    $('#q-number').focus({ preventScroll: true });
    $('#q-number').scrollIntoView({ block: 'center' });
    toast(`Added ${people} ${people === 1 ? 'person' : 'people'} to your request.`);
  });
  plan.hidden = false;
  count();

  /* Form validation */
  const localToday = () => { const d = new Date(); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 10); };
  $('#q-date').min = localToday();

  const nameOf = (el) => $(`label[for=${el.id}]`).firstChild.textContent.trim().toLowerCase();
  const messageFor = (el) => {
    const v = el.value.trim();
    if (el.validity.badInput) return el.type === 'date' ? 'Enter a complete date.' : 'Enter a whole number, using digits only.';
    if (!v) {
      if (!el.required) return '';
      return el.tagName === 'SELECT' ? `${el.options[0].text}.` : `Enter your ${nameOf(el)}.`
        .replace('your number of', 'the number of').replace('your service', 'the service').replace('your contact person', 'a contact person');
    }
    if (el.type === 'email' && !/^[^\s@]+@[^\s@.]+(\.[^\s@.]+)+$/.test(v)) return 'Enter an email address like name@company.com.';
    if (el.type === 'tel') {
      const digits = v.replace(/\D/g, '');
      if (!/^\+?[\d\s().-]+$/.test(v) || digits.length < 7 || digits.length > 15) return 'Enter a phone number with 7 to 15 digits, such as +1 202 555 0147.';
    }
    if (el.type === 'number' && (!Number.isInteger(+v) || +v < 1 || +v > 500)) return 'Enter a whole number from 1 to 500.';
    if (el.type === 'date' && v < localToday()) return 'Choose today or a later date.';
    if (el.minLength > 0 && v.length < el.minLength) return `Write at least ${el.minLength} characters about yourself.`;
    return '';
  };
  function check(el) {
    const msg = messageFor(el);
    const id = `${el.id}-err`;
    let p = document.getElementById(id);
    const described = (el.getAttribute('aria-describedby') || '').split(' ').filter((x) => x && x !== id);
    if (msg) {
      if (!p) { p = document.createElement('p'); p.className = 'err'; p.id = id; el.after(p); }
      p.textContent = msg;
      el.setAttribute('aria-invalid', 'true');
      described.push(id);
    } else {
      p?.remove();
      el.removeAttribute('aria-invalid');
    }
    if (described.length) el.setAttribute('aria-describedby', described.join(' ')); else el.removeAttribute('aria-describedby');
    return !msg;
  }

  const button = (tag, cls, text) => Object.assign(document.createElement(tag), { className: `btn ${cls}`, textContent: text });
  $$('form').forEach((form) => {
    const fields = $$('input, select, textarea', form);
    const box = $('.result', form);
    const show = (bad, title, text) => {
      box.className = `result${bad ? ' bad' : ''}`;
      box.replaceChildren(Object.assign(document.createElement('h4'), { textContent: title }), Object.assign(document.createElement('p'), { textContent: text }));
      box.hidden = false;
    };
    fields.forEach((el) => {
      el.addEventListener('blur', () => { if (el.value.trim() || el.validity.badInput || el.getAttribute('aria-invalid')) check(el); });
      el.addEventListener('input', () => { if (el.getAttribute('aria-invalid')) check(el); box.hidden = true; });
    });
    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const bad = fields.filter((el) => !check(el));
      if (bad.length) {
        show(true, bad.length === 1 ? 'One field needs attention' : `${bad.length} fields need attention`, 'Each one is marked above with what to change.');
        bad[0].focus();
        return;
      }
      const summary = fields.filter((el) => el.value.trim()).map((el) => `${el.name}: ${el.value.trim()}`).join('\n');
      const isJob = form.id === 'apply';
      show(false, 'Your details are complete, but nothing has been sent',
        `This demo has no backend, so Stanward has not received your ${isJob ? 'application' : 'request'}. On a live site, this form would connect to an email service or CRM. You can copy your details or open them in your email app.`);
      const row = document.createElement('div');
      row.className = 'actions';
      const copy = button('button', 'btn-navy', 'Copy my details');
      copy.type = 'button';
      copy.addEventListener('click', async () => {
        try { await navigator.clipboard.writeText(summary); toast('Details copied.'); }
        catch { toast('Copying is blocked in this browser. Use the email option.'); }
      });
      const mail = button('a', 'btn-line', 'Open in email app');
      mail.href = `mailto:${isJob ? CAREERS_EMAIL : QUOTE_EMAIL}?subject=${encodeURIComponent(form.dataset.subject)}&body=${encodeURIComponent(summary)}`;
      row.append(copy, mail);
      box.append(row);
      box.focus({ preventScroll: true });
      box.scrollIntoView({ block: 'center' });
    });
  });

  const intro = $('#a-intro');
  intro.addEventListener('input', () => { $('#a-count').textContent = `${intro.value.length} of ${intro.maxLength} characters`; });

  /* Toast */
  let timer;
  function toast(text) {
    const t = $('.toast');
    t.textContent = text;
    t.classList.add('on');
    clearTimeout(timer);
    timer = setTimeout(() => t.classList.remove('on'), 4500);
  }
  $$('[data-social]').forEach((b) => b.addEventListener('click', () => toast(`${b.dataset.social} is not set up for this demo company.`)));
})();
