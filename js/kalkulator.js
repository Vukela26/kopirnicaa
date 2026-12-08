/* Centar Ruma — cenovnik + kalkulator. Sve cene dolaze iz js/cene.js (window.CENE). */
(() => {
  const C = window.CENE;
  if (!C) return;
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const nf = new Intl.NumberFormat('sr-Latn-RS');
  const din = n => `${nf.format(Math.round(n))} din`;
  const esc = s => String(s).replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  const cat = id => C.kategorije.find(k => k.id === id);
  const BOJA = { cb: 'crno-belo', kolor: 'u boji' };

  const ICONS = {
    printer: '<path d="M6 9V2h12v7"/><rect x="2" y="9" width="20" height="8" rx="2"/><path d="M6 14h12v8H6z"/>',
    book: '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V2H6.5A2.5 2.5 0 0 0 4 4.5v15z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>',
    key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m11.5 11.5 10-10M17 6l3 3M15 8l2 2"/>',
    stamp: '<path d="M9 3h6v6l2 4H7l2-4z"/><path d="M4 17h16v3H4z"/>',
    laser: '<path d="M12 2v6M8 4l4 4 4-4"/><path d="M12 12v.01"/><rect x="3" y="15" width="18" height="6" rx="1"/>'
  };
  const icon = name => `<svg aria-hidden="true" viewBox="0 0 24 24">${ICONS[name] || ''}</svg>`;

  const printPct = pages => C.stampa.popusti.reduce((p, t) => (pages >= t.od ? t.procenat : p), 0);

  /* =================== CENOVNIK =================== */
  const tabs = $('[data-price-tabs]');
  const panels = $('[data-price-panels]');
  const upd = $('[data-price-updated]');
  if (upd) upd.textContent = C.azurirano;

  function rowsFor(k) {
    const rows = [];
    if (k.id === 'stampa') {
      Object.entries(C.stampa.formati).forEach(([f, b]) => {
        Object.entries(b).forEach(([boja, cena]) => rows.push({ naziv: `${f} ${BOJA[boja]}`, cena, jedinica: 'strana' }));
      });
    }
    return rows.concat(k.stavke, (k.dodaci || []).map(d => ({ ...d, naziv: `+ ${d.naziv}`, jedinica: 'kom' })));
  }

  if (tabs && panels) {
    C.kategorije.forEach((k, i) => {
      const sel = i === 0;
      tabs.insertAdjacentHTML('beforeend',
        `<button role="tab" id="tab-${k.id}" aria-controls="panel-${k.id}" aria-selected="${sel}" tabindex="${sel ? 0 : -1}" class="ptab">${icon(k.ikona)}<span>${esc(k.naziv)}</span></button>`);
      panels.insertAdjacentHTML('beforeend',
        `<div role="tabpanel" id="panel-${k.id}" aria-labelledby="tab-${k.id}" class="ppanel" ${sel ? '' : 'hidden'} tabindex="0">
          <ul class="plist">${rowsFor(k).map(r => `
            <li><span class="plist__name">${esc(r.naziv)}</span><span class="plist__dots" aria-hidden="true"></span>
            <span class="plist__price">${r.od ? '<small>od</small> ' : ''}${din(r.cena)}<small> / ${esc(r.jedinica)}</small></span></li>`).join('')}
          </ul>
          ${k.napomena ? `<p class="ppanel__note">${esc(k.napomena)}</p>` : ''}
          <button type="button" class="link ppanel__calc" data-goto-calc="${k.id}">Izračunajte cenu za ${esc(k.naziv.toLowerCase())} →</button>
        </div>`);
    });

    const selectTab = btn => {
      $$('[role=tab]', tabs).forEach(t => { const on = t === btn; t.setAttribute('aria-selected', on); t.tabIndex = on ? 0 : -1; });
      $$('[role=tabpanel]', panels).forEach(p => {
        const on = p.id === btn.getAttribute('aria-controls');
        p.hidden = !on;
        if (on && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          gsap.from($$('li', p), { y: 12, autoAlpha: 0, duration: .45, stagger: .035, ease: 'power2.out' });
        }
      });
    };
    tabs.addEventListener('click', e => { const b = e.target.closest('[role=tab]'); if (b) selectTab(b); });
    tabs.addEventListener('keydown', e => {
      const list = $$('[role=tab]', tabs), i = list.indexOf(document.activeElement);
      if (i < 0) return;
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % list.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + list.length) % list.length;
      if (e.key === 'Home') n = 0;
      if (e.key === 'End') n = list.length - 1;
      if (n !== null) { e.preventDefault(); list[n].focus(); selectTab(list[n]); }
    });
  }

  /* =================== KALKULATOR =================== */
  const catsEl = $('[data-calc-cats]');
  const formEl = $('[data-calc-form]');
  const lineEl = $('[data-line-price]');
  const receiptEl = $('[data-receipt]');
  const totalEl = $('[data-total]');
  const clearBtn = $('[data-clear]');
  // Home page has the price list but not the calculator: send "Izračunajte cenu" to ponuda.html
  if (!catsEl || !formEl) {
    document.addEventListener('click', e => {
      const b = e.target.closest('[data-goto-calc]');
      if (b) location.href = `ponuda.html?usluga=${encodeURIComponent(b.dataset.gotoCalc)}#kalkulator`;
    });
    return;
  }

  const state = { cat: 'stampa', print: { vrsta: 'stampa', format: 'A4', boja: 'cb', strana: 100, primeraka: 1 }, item: {}, qty: 1, extras: [] };
  let lines = [];
  let uid = 0;

  // category switch
  catsEl.innerHTML = C.kategorije.map(k =>
    `<label class="seg__opt"><input type="radio" name="calc-cat" value="${k.id}" ${k.id === state.cat ? 'checked' : ''}><span>${icon(k.ikona)}${esc(k.naziv)}</span></label>`).join('');
  catsEl.addEventListener('change', e => { setCat(e.target.value); });

  function setCat(id, { scroll } = {}) {
    state.cat = id;
    state.qty = 1;
    state.extras = [];
    const r = $(`input[value="${id}"]`, catsEl); if (r) r.checked = true;
    renderForm();
    if (scroll) {
      const target = $('#kalkulator');
      window.__lenis ? window.__lenis.scrollTo(target, { offset: -80 }) : target.scrollIntoView({ behavior: 'smooth' });
    }
  }

  const stepper = (name, val, label, min = 1, max = 5000) => `
    <div class="field">
      <label class="calc__label" for="f-${name}">${label}</label>
      <div class="stepper">
        <button type="button" data-step="${name}" data-d="-1" aria-label="Smanji: ${label}">−</button>
        <input id="f-${name}" name="${name}" type="number" inputmode="numeric" min="${min}" max="${max}" value="${val}">
        <button type="button" data-step="${name}" data-d="1" aria-label="Povećaj: ${label}">+</button>
      </div>
    </div>`;
  const seg = (name, opts, cur, label) => `
    <fieldset class="field"><legend class="calc__label">${label}</legend>
      <div class="seg">${opts.map(([v, t]) => `<label class="seg__opt"><input type="radio" name="${name}" value="${v}" ${v === cur ? 'checked' : ''}><span>${t}</span></label>`).join('')}</div>
    </fieldset>`;

  function renderForm() {
    const k = cat(state.cat);
    let html = '<p class="calc__label">2. Detalji</p>';
    if (k.id === 'stampa') {
      const p = state.print;
      html += seg('vrsta', [['stampa', 'Štampa / kopiranje'], ['sken', 'Skeniranje']], p.vrsta, 'Vrsta');
      if (p.vrsta === 'stampa') {
        html += `<div class="fields-2">${seg('format', Object.keys(C.stampa.formati).map(f => [f, f]), p.format, 'Format')}
                 ${seg('boja', [['cb', 'Crno-belo'], ['kolor', 'U boji']], p.boja, 'Boja')}</div>
                 <div class="fields-2">${stepper('strana', p.strana, 'Broj strana')}${stepper('primeraka', p.primeraka, 'Broj primeraka', 1, 500)}</div>
                 <p class="hint" data-hint></p>`;
      } else {
        html += stepper('strana', p.strana, 'Broj strana');
      }
    } else {
      if (!state.item[k.id]) state.item[k.id] = k.stavke[0].id;
      html += `<fieldset class="field"><legend class="calc__label">Vrsta</legend><div class="opts">${k.stavke.map(s => `
        <label class="opt"><input type="radio" name="stavka" value="${s.id}" ${s.id === state.item[k.id] ? 'checked' : ''}>
          <span class="opt__name">${esc(s.naziv)}</span><span class="opt__price">${s.od ? 'od ' : ''}${din(s.cena)}</span></label>`).join('')}</div></fieldset>`;
      html += stepper('kolicina', state.qty, 'Količina', 1, 500);
      const dodaci = (k.dodaci || []).filter(d => !d.samoZa || d.samoZa.includes(state.item[k.id]));
      if (dodaci.length) {
        html += `<fieldset class="field"><legend class="calc__label">Dodatno</legend>${dodaci.map(d => `
          <label class="check"><input type="checkbox" name="dodatak" value="${d.id}" ${state.extras.includes(d.id) ? 'checked' : ''}>
          <span>${esc(d.naziv)} <em>+${din(d.cena)} / kom</em></span></label>`).join('')}</fieldset>`;
      }
    }
    formEl.innerHTML = html;
    update();
  }

  formEl.addEventListener('click', e => {
    const b = e.target.closest('[data-step]');
    if (!b) return;
    const inp = $(`#f-${b.dataset.step}`);
    inp.value = Math.min(+inp.max, Math.max(+inp.min, (+inp.value || 0) + +b.dataset.d * (+inp.value >= 50 && b.dataset.step === 'strana' ? 10 : 1)));
    readForm();
  });
  formEl.addEventListener('input', readForm);
  formEl.addEventListener('change', e => {
    readForm();
    if (['stavka', 'vrsta'].includes(e.target.name)) renderForm(); // show/hide dependent fields
  });

  function readForm() {
    const v = n => { const el = $(`[name="${n}"]:checked`, formEl) || $(`[name="${n}"]`, formEl); return el ? el.value : null; };
    const num = (n, min, max) => { const x = parseInt(v(n), 10); return isNaN(x) ? min : Math.min(max, Math.max(min, x)); };
    if (state.cat === 'stampa') {
      const p = state.print;
      p.vrsta = v('vrsta') || p.vrsta;
      if (v('format')) p.format = v('format');
      if (v('boja')) p.boja = v('boja');
      p.strana = num('strana', 1, 5000);
      if (v('primeraka') !== null) p.primeraka = num('primeraka', 1, 500);
    } else {
      state.item[state.cat] = v('stavka');
      state.qty = num('kolicina', 1, 500);
      state.extras = $$('[name="dodatak"]:checked', formEl).map(c => c.value);
    }
    update();
  }

  // Build a receipt line from a spec (also used by presets)
  function buildLine(spec) {
    if (spec.tip === 'stampa' || spec.kategorija === 'stampa') {
      if (spec.vrsta === 'sken') {
        const s = cat('stampa').stavke.find(x => x.id === 'sken');
        return { naslov: 'Skeniranje', detalj: `${nf.format(spec.strana)} strana`, cena: s.cena * spec.strana };
      }
      const unit = C.stampa.formati[spec.format][spec.boja];
      const pages = spec.strana * spec.primeraka;
      const pct = printPct(pages);
      return {
        naslov: `Štampa ${spec.format} ${BOJA[spec.boja]}`,
        detalj: `${nf.format(spec.strana)} str. × ${spec.primeraka} prim. = ${nf.format(pages)} str. × ${din(unit)}${pct ? ` · popust −${pct}%` : ''}`,
        cena: pages * unit * (1 - pct / 100)
      };
    }
    const k = cat(spec.kategorija);
    const s = k.stavke.find(x => x.id === spec.stavka);
    const extras = (k.dodaci || []).filter(d => (spec.dodaci || []).includes(d.id) && (!d.samoZa || d.samoZa.includes(s.id)));
    const each = s.cena + extras.reduce((a, d) => a + d.cena, 0);
    return {
      naslov: s.naziv,
      detalj: `${spec.kolicina} × ${din(each)}${extras.length ? ` · ${extras.map(d => d.naziv.toLowerCase()).join(', ')}` : ''}`,
      cena: each * spec.kolicina,
      od: !!s.od
    };
  }

  const currentSpec = () => state.cat === 'stampa'
    ? { tip: 'stampa', ...state.print }
    : { kategorija: state.cat, stavka: state.item[state.cat], kolicina: state.qty, dodaci: state.extras };

  function update() {
    const line = buildLine(currentSpec());
    lineEl.textContent = (line.od ? 'od ' : '') + din(line.cena);
    const hint = $('[data-hint]', formEl);
    if (hint) {
      const pages = state.print.strana * state.print.primeraka;
      const next = C.stampa.popusti.find(t => pages < t.od);
      const pct = printPct(pages);
      hint.textContent = pct
        ? `Ukupno ${nf.format(pages)} strana: ostvaren popust −${pct}%.${next ? ` Od ${next.od} strana popust je −${next.procenat}%.` : ''}`
        : next ? `Za ${next.od}+ strana dobijate popust −${next.procenat}%.` : '';
    }
  }

  /* receipt */
  const shown = { v: 0 };
  function renderReceipt(animateId) {
    if (!lines.length) {
      receiptEl.innerHTML = '<li class="receipt__empty">Još niste dodali nijednu stavku. Izaberite uslugu levo ili kliknite na brzi izbor.</li>';
    } else {
      receiptEl.innerHTML = lines.map(l => `
        <li data-id="${l.id}">
          <div><strong>${esc(l.naslov)}</strong><span>${esc(l.detalj)}</span></div>
          <b>${l.od ? 'od ' : ''}${din(l.cena)}</b>
          <button type="button" class="receipt__rm" data-rm="${l.id}" aria-label="Ukloni: ${esc(l.naslov)}">×</button>
        </li>`).join('');
    }
    clearBtn.hidden = !lines.length;
    const total = lines.reduce((a, l) => a + l.cena, 0);
    const anyOd = lines.some(l => l.od);
    const odEl = $('[data-total-od]');
    if (odEl) odEl.textContent = anyOd ? 'od ' : '';
    if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      gsap.to(shown, { v: total, duration: .7, ease: 'power3.out', overwrite: true, onUpdate: () => { totalEl.textContent = nf.format(Math.round(shown.v)); } });
      gsap.fromTo(totalEl.parentElement, { scale: 1.06 }, { scale: 1, duration: .5, ease: 'back.out(2)' });
      const newEls = animateId === 'all' ? $$('li', receiptEl) : $$(`li[data-id="${animateId}"]`, receiptEl);
      if (newEls.length) gsap.from(newEls, { x: -16, autoAlpha: 0, duration: .5, stagger: .06, ease: 'power3.out' });
    } else {
      shown.v = total; totalEl.textContent = nf.format(Math.round(total));
    }
  }

  function addLine(spec, anim = true) {
    const l = { id: ++uid, ...buildLine(spec) };
    lines.push(l);
    if (anim) renderReceipt(l.id);
    return l;
  }

  $('[data-add]').addEventListener('click', () => {
    addLine(currentSpec());
    if (matchMedia('(max-width: 1024px)').matches) {
      const r = $('.receipt');
      window.__lenis ? window.__lenis.scrollTo(r, { offset: -90 }) : r.scrollIntoView({ behavior: 'smooth' });
    }
  });
  receiptEl.addEventListener('click', e => {
    const b = e.target.closest('[data-rm]');
    if (!b) return;
    lines = lines.filter(l => l.id !== +b.dataset.rm);
    renderReceipt();
  });
  clearBtn.addEventListener('click', () => { lines = []; renderReceipt(); });

  // presets
  const presetsEl = $('[data-presets]');
  presetsEl.innerHTML = C.brziIzbor.map((p, i) => `<button type="button" class="chip" data-preset="${i}">${esc(p.naziv)}</button>`).join('');
  presetsEl.addEventListener('click', e => {
    const b = e.target.closest('[data-preset]');
    if (!b) return;
    lines = [];
    C.brziIzbor[b.dataset.preset].stavke.forEach(s => addLine(s, false));
    renderReceipt('all');
  });

  // plain-text receipt, also used by the quote form (js/ponuda.js)
  function receiptText() {
    if (!lines.length) return '';
    const total = lines.reduce((a, l) => a + l.cena, 0);
    const od = lines.some(l => l.od) ? 'od ' : '';
    return [...lines.map(l => `• ${l.naslov} (${l.detalj}): ${l.od ? 'od ' : ''}${din(l.cena)}`), `Ukupno okvirno: ${od}${din(total)}`].join('\n');
  }
  window.__obracunText = receiptText;

  // copy receipt (for Viber / mail)
  $('[data-copy-receipt]').addEventListener('click', async () => {
    const toast = $('.toast');
    const say = m => { toast.textContent = m; toast.classList.add('is-on'); setTimeout(() => toast.classList.remove('is-on'), 2200); };
    if (!lines.length) return say('Obračun je prazan');
    const text = 'Upit — Centar Ruma\n' + receiptText();
    try { await navigator.clipboard.writeText(text); say('Obračun je kopiran'); } catch { say('Kopiranje nije uspelo'); }
  });

  // "Izračunajte cenu" links from the price list
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-goto-calc]');
    if (b) setCat(b.dataset.gotoCalc, { scroll: true });
  });

  // ?usluga=kljucevi preselects a category (links from the home page price list)
  const pre = new URLSearchParams(location.search).get('usluga');
  if (pre && cat(pre)) setCat(pre); else renderForm();
})();
