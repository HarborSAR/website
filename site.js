{
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pages = $$('.page');
  const now = new Date();
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, '0')).join('-');

  // Events: past ones disappear by themselves. The Events page is the one list to edit.
  const events = $$('#event-list > li');
  const upcoming = events.filter(li => { const keep = li.dataset.end >= today; if (!keep) li.remove(); return keep; });
  if (!upcoming.length) $('#event-none').hidden = false;
  $$('#guard-list > li').forEach(li => { if (li.dataset.end < today) li.remove(); });
  if (!$('#guard-list > li')) $('#guard-none').hidden = false;
  upcoming.slice(0, 3).forEach(li => $('#home-events').append(li.cloneNode(true)));
  upcoming.slice(0, 4).forEach(li => {
    const item = document.createElement('li'), a = document.createElement('a');
    a.href = '#events';
    a.textContent = li.dataset.short + ': ' + $('h3', li).textContent;
    item.append(a);
    $('#foot-events').append(item);
  });

  // Events page: show the date, title and place; the arrow opens the details.
  upcoming.forEach((li, i) => {
    const box = li.children[1], h3 = $('h3', box);
    if (!h3) return;
    const more = document.createElement('div');
    more.className = 'ev-more';
    more.id = 'ev-more-' + i;
    [...box.children].forEach(el => { if (el !== h3 && !el.classList.contains('where')) more.append(el); });
    if (!more.children.length) return;
    h3.after(more);
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ev-toggle';
    btn.setAttribute('aria-expanded', 'false');
    btn.setAttribute('aria-controls', more.id);
    btn.append(...h3.childNodes);
    h3.append(btn);
    li.classList.add('fold');
    btn.addEventListener('click', () => {
      const open = li.classList.toggle('open');
      btn.setAttribute('aria-expanded', open);
    });
  });

  // Show the next eight events, with a button for the rest of the year.
  const SHOW = 8;
  if (upcoming.length > SHOW) {
    upcoming.slice(SHOW).forEach(li => { li.hidden = true; });
    const all = document.createElement('button');
    all.type = 'button';
    all.className = 'btn ev-all';
    all.textContent = 'Show all ' + upcoming.length + ' events';
    $('#event-list').after(all);
    all.addEventListener('click', () => {
      upcoming.forEach(li => { li.hidden = false; });
      all.remove();
    });
  }

  // News: the home page shows the first three stories from the News page.
  $$('#news-list > article').slice(0, 3).forEach(a => $('#home-news').append(a.cloneNode(true)));

  // Pages: each link such as #history opens that page; #wreaths opens Programs at that section.
  function show(first) {
    const id = location.hash.slice(1) || 'home';
    const target = document.getElementById(id) || $('#home');
    const page = target.closest('.page') || $('#home');
    pages.forEach(p => p.classList.toggle('on', p === page));
    document.title = page.dataset.title ? page.dataset.title + ' | Harbor Chapter SAR' : 'Harbor Chapter SAR and Color Guard | Sons of the American Revolution, Los Angeles';
    $$('nav a, .tabs a').forEach(a => a.getAttribute('href') === '#' + id ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'));
    $('nav').classList.remove('open');
    $('#menu').setAttribute('aria-expanded', 'false');
    $$('nav details').forEach(d => d.open = false);
    if (target === page) { if (!first || id !== 'home') scrollTo({ top: 0, behavior: 'instant' }); }
    else target.scrollIntoView({ behavior: 'instant' });
  }
  addEventListener('hashchange', () => show(false));
  show(true);

  $('#menu').addEventListener('click', e => {
    const open = $('nav').classList.toggle('open');
    e.currentTarget.setAttribute('aria-expanded', open);
  });
  document.addEventListener('click', e => $$('nav details[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
  document.addEventListener('keydown', e => { if (e.key === 'Escape') $$('nav details[open]').forEach(d => d.open = false); });

  // Contact form: sends the message to the chapter's inbox through Web3Forms.
  const form = $('#contact-form'), says = $('#form-says'), send = $('#c-send'), fields = ['c-name', 'c-email', 'c-subject', 'c-message'];
  try { JSON.parse(sessionStorage.getItem('contact') || '[]').forEach((v, i) => { if (v) $('#' + fields[i]).value = v; }); } catch {}
  // A Color Guard request arrives with its subject chosen and a short outline to fill in.
  const outline = 'Event:\nDate and time:\nPlace:\nPhone number:\n';
  const askGuard = () => { $('#c-subject').value = 'Color Guard request'; if (!$('#c-message').value.trim()) $('#c-message').value = outline; };
  if (new URLSearchParams(location.search).get('topic') === 'color-guard') askGuard();
  $$('[data-topic="color-guard"]').forEach(a => a.addEventListener('click', askGuard));
  form.addEventListener('input', () => { try { sessionStorage.setItem('contact', JSON.stringify(fields.map(f => $('#' + f).value))); } catch {} });
  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (send.disabled) return;
    const thanks = () => {
      form.reset();
      try { sessionStorage.removeItem('contact'); } catch {}
      says.textContent = 'Thank you. Your message has been sent, and we will write back by email.';
    };
    if ($('#c-trap').checked) return thanks();
    $('#c-line').value = `Website message: ${$('#c-subject').value}`;
    send.disabled = true; send.textContent = 'Sending'; says.textContent = 'Sending your message.';
    try {
      const reply = await fetch(form.action, { method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' }, body: JSON.stringify(Object.fromEntries(new FormData(form))) });
      const answer = await reply.json().catch(() => ({}));
      if (!reply.ok || answer.success === false) throw 0;
      thanks();
    } catch {
      const link = document.createElement('a');
      link.textContent = form.dataset.to;
      link.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent($('#c-line').value)}&body=${encodeURIComponent(`${$('#c-message').value}\n\n${$('#c-name').value}\n${$('#c-email').value}`)}`;
      says.replaceChildren('Sorry, your message was not sent. What you wrote is still here. Please try again, or email us at ', link, '.');
    }
    send.disabled = false; send.textContent = 'Send message';
  });
  // Our Patriots: search by name and place.
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const roll = $$('#p-list li').map(li => ({ li, name: plain(li.firstChild.textContent + ' ' + li.childNodes[1].textContent), places: li.dataset.s.split('|') }));
  function sift() {
    const words = plain($('#p-name').value).split(/[\s,]+/).filter(Boolean), place = $('#p-state').value;
    let shown = 0;
    roll.forEach(p => { p.li.hidden = !(words.every(w => p.name.includes(w)) && (!place || p.places.includes(place))); shown += !p.li.hidden; });
    $('#p-says').textContent = !words.length && !place ? '' : shown ? `${shown} found` : 'No match. Try part of the name or another spelling.';
  }
  $('#p-name').addEventListener('input', sift);
  $('#p-state').addEventListener('change', sift);

  $('#year').textContent = now.getFullYear();
}
