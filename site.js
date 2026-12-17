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

  // Contact form: opens the visitor's own email with the message filled in.
  const form = $('#contact-form'), says = $('#form-says'), fields = ['c-name', 'c-email', 'c-subject', 'c-message'];
  const text = () => `${$('#c-message').value}\n\n${$('#c-name').value}\n${$('#c-email').value}`;
  try { JSON.parse(sessionStorage.getItem('contact') || '[]').forEach((v, i) => { if (v) $('#' + fields[i]).value = v; }); } catch {}
  form.addEventListener('input', () => { try { sessionStorage.setItem('contact', JSON.stringify(fields.map(f => $('#' + f).value))); } catch {} });
  form.addEventListener('submit', e => {
    e.preventDefault();
    location.href = `mailto:${form.dataset.to}?subject=${encodeURIComponent('Harbor Chapter SAR: ' + $('#c-subject').value)}&body=${encodeURIComponent(text())}`;
    says.textContent = `Your email program should open with this message ready to send. If it doesn't, use Copy message and email it to ${form.dataset.to}.`;
  });
  $('#c-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(text()); says.textContent = `Copied. Paste it into an email to ${form.dataset.to}.`; }
    catch { says.textContent = `Please select and copy your message, then email it to ${form.dataset.to}.`; }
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
