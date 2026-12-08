/*
 * Centar Ruma — forma "Zatražite ponudu"
 *
 * PODEŠAVANJE (opciono):
 *   FORMSPREE_ID — kad napravite besplatnu formu na formspree.io,
 *   upišite ovde njen ID (npr. 'xyzabcd'). Upiti tada stižu na mejl.
 *
 *   Dok je prazno (''), forma radi bez ikakvog naloga: posle provere
 *   otvara WhatsApp sa već upisanom porukom na broj radnje, a kupac
 *   samo pritisne "Pošalji".
 */
(() => {
  const FORMSPREE_ID = '';
  const WHATSAPP_BROJ = '38163534149'; // 063 534 149, bez + i nula

  const form = document.querySelector('[data-quote-form]');
  if (!form) return;
  const $ = (s, c = document) => c.querySelector(s);
  const thanks = $('[data-quote-thanks]');
  const thanksText = $('[data-quote-thanks-text]');
  const status = $('[data-quote-status]');
  const submitBtn = $('[data-quote-submit]');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- validation ---------- */
  const rules = {
    ime: v => v.trim().length >= 2,
    telefon: v => v.replace(/\D/g, '').length >= 6
  };
  function setError(input, bad) {
    const err = $('#' + input.getAttribute('aria-describedby'));
    input.setAttribute('aria-invalid', bad ? 'true' : 'false');
    input.closest('.qfield').classList.toggle('is-bad', bad);
    if (err) err.hidden = !bad;
  }
  function validate() {
    let first = null;
    Object.entries(rules).forEach(([name, ok]) => {
      const input = form.elements[name];
      const bad = !ok(input.value);
      setError(input, bad);
      if (bad && !first) first = input;
    });
    return first;
  }
  // clear an error as soon as the field becomes valid (don't nag while typing)
  form.addEventListener('input', e => {
    const ok = rules[e.target.name];
    if (ok && e.target.getAttribute('aria-invalid') === 'true' && ok(e.target.value)) setError(e.target, false);
  });
  form.addEventListener('focusout', e => {
    const ok = rules[e.target.name];
    if (ok && e.target.value) setError(e.target, !ok(e.target.value));
  });

  function composeMessage() {
    const usluge = [...form.querySelectorAll('[name="usluga"]:checked')].map(c => c.value);
    return [
      'Upit sa sajta — Centar Ruma',
      `Ime: ${form.elements.ime.value.trim()}`,
      `Telefon: ${form.elements.telefon.value.trim()}`,
      usluge.length ? `Treba: ${usluge.join(', ')}` : '',
      form.elements.poruka.value.trim() ? `Poruka: ${form.elements.poruka.value.trim()}` : ''
    ].filter(Boolean).join('\n');
  }

  function showThanks(text) {
    thanksText.textContent = text;
    form.hidden = true;
    thanks.hidden = false;
    thanks.focus({ preventScroll: true });
    if (window.gsap && !reduce) {
      gsap.from(thanks, { y: 24, autoAlpha: 0, duration: .7, ease: 'expo.out' });
      gsap.from('.qthanks__icon', { scale: 0, rotate: -45, duration: .7, ease: 'back.out(2)', delay: .1 });
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    status.hidden = true;
    if (form.elements._gotcha.value) return; // bot
    const bad = validate();
    if (bad) {
      bad.focus();
      if (window.gsap && !reduce) gsap.fromTo(bad.closest('.qfield'), { x: -6 }, { x: 0, duration: .5, ease: 'elastic.out(1, .3)' });
      return;
    }

    // No form service configured: hand the message to WhatsApp
    if (!FORMSPREE_ID) {
      const url = `https://wa.me/${WHATSAPP_BROJ}?text=${encodeURIComponent(composeMessage())}`;
      window.open(url, '_blank', 'noopener');
      showThanks('Poruka je pripremljena u WhatsApp-u. Pritisnite „Pošalji“ i javljamo se u toku radnog dana.');
      return;
    }

    submitBtn.disabled = true;
    const label = submitBtn.textContent;
    submitBtn.textContent = 'Šaljem…';
    try {
      const data = new FormData(form);
      data.set('usluga', [...form.querySelectorAll('[name="usluga"]:checked')].map(c => c.value).join(', '));
      data.set('_subject', 'Upit sa sajta — ' + form.elements.ime.value.trim());
      const res = await fetch(`https://formspree.io/f/${FORMSPREE_ID}`, { method: 'POST', body: data, headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error(res.status);
      form.reset();
      showThanks('Upit je poslat. Javljamo se u toku radnog dana.');
    } catch {
      status.innerHTML = 'Slanje nije uspelo. Pozovite nas na <a href="tel:+38122471845">022 471 845</a> ili pišite na Viber.';
      status.hidden = false;
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = label;
    }
  });

  $('[data-quote-again]').addEventListener('click', () => {
    thanks.hidden = true;
    form.hidden = false;
    form.elements.ime.focus();
  });

  /* ---------- "Pošalji kao upit" from the calculator ---------- */
  const fromCalc = $('[data-receipt-to-form]');
  if (fromCalc) fromCalc.addEventListener('click', () => {
    const text = window.__obracunText ? window.__obracunText() : '';
    const toast = $('.toast');
    if (!text) {
      toast.textContent = 'Prvo dodajte stavku u obračun';
      toast.classList.add('is-on');
      setTimeout(() => toast.classList.remove('is-on'), 2200);
      return;
    }
    thanks.hidden = true;
    form.hidden = false;
    form.elements.poruka.value = 'Obračun iz kalkulatora:\n' + text;
    const target = $('#ponuda');
    window.__lenis ? window.__lenis.scrollTo(target, { offset: -80 }) : target.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth' });
    setTimeout(() => form.elements.ime.focus({ preventScroll: true }), reduce ? 0 : 1100);
    if (window.gsap && !reduce) gsap.fromTo(form.elements.poruka, { backgroundColor: 'rgba(185,137,58,.25)' }, { backgroundColor: 'rgba(255,255,255,1)', duration: 1.6, delay: 1 });
  });
})();
