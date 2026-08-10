// bardar landing: rotating headline, mobile nav, notify form, scroll reveals.
(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---- rotating headline word --------------------------------------------
     CSS-transition driven so it needs no library. The outgoing word slides up
     and out; the incoming one is reset below the line (without a transition)
     then springs up into place. */
  const rotator = document.querySelector('.rotator');
  if (rotator && !reduce) {
    const words = [...rotator.querySelectorAll('.rotator__word')];
    if (words.length > 1) {
      let cur = 0;
      setInterval(() => {
        const outgoing = words[cur];
        cur = (cur + 1) % words.length;
        const incoming = words[cur];

        outgoing.classList.remove('is-active');
        outgoing.classList.add('is-up');

        incoming.classList.add('no-transition');
        incoming.classList.remove('is-up', 'is-active'); // -> default (below)
        void incoming.offsetWidth;                       // commit position
        incoming.classList.remove('no-transition');
        void incoming.offsetWidth;
        incoming.classList.add('is-active');             // spring up into view
      }, 2400);
    }
  }

  /* ---- mobile nav --------------------------------------------------------- */
  const nav = document.querySelector('.nav');
  const toggle = document.querySelector('.nav__toggle');
  if (nav && toggle) {
    const setOpen = (open) => {
      nav.classList.toggle('is-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      toggle.querySelector('i')?.setAttribute('class', open ? 'ph ph-x' : 'ph ph-list');
    };

    toggle.addEventListener('click', () => setOpen(!nav.classList.contains('is-open')));

    // close after choosing a destination, and on Escape
    nav.querySelectorAll('.nav__links a').forEach((a) =>
      a.addEventListener('click', () => setOpen(false))
    );
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        setOpen(false);
        toggle.focus();
      }
    });
  }

  /* ---- brand always scrolls to the very top ------------------------------- */
  const brand = document.querySelector('.nav .brand');
  if (brand) {
    brand.addEventListener('click', (e) => {
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: reduce ? 'auto' : 'smooth' });
    });
  }

  /* ---- notify form -------------------------------------------------------
     No backend yet, so this validates inline and confirms. Error text sits
     below the input; the success message replaces the form. */
  const form = document.querySelector('.cta__notify');
  if (form) {
    const input = form.querySelector('.cta__input');
    const error = document.getElementById('notify-error');
    const help = document.getElementById('notify-help');
    const done = document.getElementById('notify-msg');

    const clearError = () => {
      error.hidden = true;
      help.hidden = false;
      input.removeAttribute('aria-invalid');
    };

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());

      if (!ok) {
        error.hidden = false;
        help.hidden = true;
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      clearError();
      done.textContent = "You're on the list. We'll email you the moment bardar launches.";
      done.hidden = false;
      form.hidden = true;
    });

    input.addEventListener('input', clearError);
  }

  /* ---- image skeletons ---------------------------------------------------
     The photo cells hold a skeleton until their image decodes. Two cases
     matter more than the happy path: a cached image must resolve before
     paint so the skeleton never flashes, and a failed image must clear the
     skeleton too, leaving the scrim and alt text rather than shimmering
     forever. */
  document.querySelectorAll('.cell--photo').forEach((cell) => {
    const img = cell.querySelector('img');
    if (!img) return;

    const settle = () => cell.classList.add('is-loaded');

    // Already decoded (cache, or bfcache restore): resolve immediately.
    if (img.complete && img.naturalWidth > 0) {
      settle();
      return;
    }

    img.addEventListener('load', settle, { once: true });
    img.addEventListener('error', settle, { once: true });
  });

  /* ---- scroll reveals ----------------------------------------------------
     Reveals the contents of each section rather than the whole block, so the
     page reads as things arriving in sequence instead of slabs fading in. */
  const groups = [
    ['.strip__line', '.strip__facts'],
    ['.how__head', '.how__steps li'],
    ['#features .section__head', '.bento .cell'],
    ['#faq .section__head', '.faq__item'],
    ['.cta__inner > *'],
  ];

  const targets = [];
  groups.forEach((selectors) => {
    const els = selectors.flatMap((s) => [...document.querySelectorAll(s)]);
    els.forEach((el, i) => {
      el.classList.add('reveal');
      // 60ms between siblings: enough to read as a cascade, short enough
      // that the last item never feels like it is waiting its turn.
      el.style.setProperty('--d', `${Math.min(i * 60, 240)}ms`);
      targets.push(el);
    });
  });

  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach((el) => el.classList.add('is-in'));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-in');
        io.unobserve(entry.target);
      });
    },
    { threshold: 0.15, rootMargin: '0px 0px -8% 0px' }
  );

  targets.forEach((el) => io.observe(el));
})();
