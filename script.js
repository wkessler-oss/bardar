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

  /* ---- sample night -------------------------------------------------------
     Plays 8 PM to midnight on the phone once each time it scrolls into view:
     bars fill up, the list re-sorts, busiest first, and the battery drains.
     Sample numbers, not live data. */
  const night = document.querySelector('.night');
  if (night && !reduce && 'IntersectionObserver' in window) {
    const HOURS = [['8:00', 82], ['9:00', 76], ['10:00', 69], ['11:00', 61], ['12:00', 52]];   // time, battery
    const CROWD = {               // percent full at each hour; a new number one also needs its photo in .app__top
      'mondays':            [15, 30, 66, 90, 100],
      'kollege-klub':       [10, 20, 57, 85, 96],
      'state-street-brats': [40, 55, 65, 75, 78],
      'nitty-gritty':       [44, 50, 55, 60, 62],
      'jordans':            [30, 38, 44, 48, 50],
    };
    const rows = [...night.querySelectorAll('.app__bar')];
    const top = night.querySelector('.app__top');
    const battery = night.querySelector('.ios__battery');
    const paint = (el, l) => {
      el.dataset.crowd = l >= 80 ? 'hot' : l >= 45 ? 'warm' : 'cool';
      el.style.setProperty('--level', l / 100);
      el.querySelector('.app__state').textContent = l >= 80 ? 'Packed' : l >= 45 ? 'Filling up' : 'Quiet';
    };
    const show = (h) => {
      const level = (row) => CROWD[row.dataset.bar][h];
      night.querySelector('.ios__time').textContent = HOURS[h][0];
      battery.style.setProperty('--charge', HOURS[h][1]);
      battery.firstElementChild.textContent = HOURS[h][1];
      const order = [...rows].sort((a, b) => level(b) - level(a));
      order.forEach((row, rank) => { paint(row, level(row)); row.style.setProperty('--rank', rank); });

      const first = order[0], l = level(first);
      paint(top, l);
      top.querySelectorAll('img').forEach((img) => img.classList.toggle('is-on', img.dataset.top === first.dataset.bar));
      top.querySelector('.app__name').textContent = first.querySelector('b').textContent;
      top.querySelector('.app__wait').textContent = l >= 80 ? `${l - 70} min wait` : 'No line';
      top.querySelector('.app__reports').textContent = `${Math.round(l / 5)} reports`;
    };
    let hour = 0, timer = 0;
    const step = () => { show(++hour); if (hour === HOURS.length - 1) clearInterval(timer); };
    new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (!e.isIntersecting) { show(hour = 0); return; }   // rewind while nobody is looking
      timer = setInterval(step, 2000);
    }, { threshold: 0.1 }).observe(night);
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

  /* ---- notify forms ------------------------------------------------------
     Saves through /api/signup, and only confirms once the address is really
     stored. The Turnstile bot check loads when someone first touches the
     form, so other visitors never contact Cloudflare. */
  let turnstile = null;          // the script, loaded once for both forms
  const loadTurnstile = () => {
    turnstile ??= new Promise((resolve, reject) => {
      const s = document.createElement('script');
      s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit';
      s.onload = resolve;
      s.onerror = reject;
      document.head.append(s);
    });
    turnstile.catch(() => { turnstile = null; }); // let the next attempt retry
    return turnstile;
  };

  document.querySelectorAll('.notify').forEach((form) => {
    const input = form.querySelector('.notify__input');
    const button = form.querySelector('button');
    const label = button.textContent;
    const error = form.querySelector('.notify__error');
    const help = form.querySelector('.notify__help');
    const done = form.parentElement.querySelector('.notify__done');

    const clearError = () => {
      error.hidden = true;
      help.hidden = false;
      input.removeAttribute('aria-invalid');
    };

    const showError = (text) => {
      error.textContent = text;
      error.hidden = false;
      help.hidden = true;
    };

    let check = null;            // resolves to the Turnstile widget id
    let settle = null;           // the submit currently waiting for a token
    const loadCheck = () => {
      check ??= (async () => {
        const res = await fetch('/api/signup');
        if (!res.ok) throw new Error('signup unavailable');
        const { sitekey } = await res.json();
        await loadTurnstile();
        const fail = () => { settle?.reject(new Error('bot check failed')); return true; };
        return window.turnstile.render(form.querySelector('.notify__check'), {
          sitekey,
          size: 'flexible',
          execution: 'execute',
          appearance: 'interaction-only',
          callback: (token) => settle?.resolve(token),
          'error-callback': fail,
          'timeout-callback': fail,
          'unsupported-callback': fail,
        });
      })();
      check.catch(() => { check = null; }); // let the next attempt retry
      return check;
    };

    // Tokens work once, so every submit asks for a fresh one.
    const getToken = async () => {
      const id = await loadCheck();
      return new Promise((resolve, reject) => {
        settle = { resolve, reject };
        window.turnstile.reset(id);
        window.turnstile.execute(id);
      });
    };

    form.addEventListener('focusin', () => { loadCheck().catch(() => {}); }, { once: true });

    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (button.disabled) return;
      const email = input.value.trim();

      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        showError('Enter a valid email address.');
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }

      clearError();
      button.disabled = true;
      button.textContent = 'Saving...';
      try {
        const token = await getToken();
        const res = await fetch('/api/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, token, fax: form.elements.fax.value }),
        });
        if (res.status === 400) {
          showError('Enter a valid email address.');
        } else if (res.status === 429) {
          showError('Too many tries. Wait a few minutes and try again.');
        } else if (!res.ok) {
          throw new Error(`signup ${res.status}`);
        } else {
          done.textContent = "You're on the list. We'll email you the moment bardar launches.";
          done.hidden = false;
          form.hidden = true;
        }
      } catch {
        showError("That didn't save. Please try again.");
      } finally {
        button.disabled = false;
        button.textContent = label;
      }
    });

    input.addEventListener('input', clearError);
  });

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
