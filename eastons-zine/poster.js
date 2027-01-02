(() => {
  const galleryButtons = [...document.querySelectorAll('.gallery-tabs button')];
  const galleryImage = document.querySelector('#gallery-image');
  const galleryCaption = document.querySelector('#gallery-caption');
  for (const b of galleryButtons) {
    b.addEventListener('click', () => {
      galleryImage.src = b.dataset.src;
      galleryImage.alt = b.dataset.caption;
      galleryCaption.textContent = b.dataset.caption;
      galleryButtons.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
    });
  }

  const note = document.querySelector('#toy-note');
  let noteTimer;
  function whisper(text, place) {
    note.hidden = false;
    note.textContent = text;
    if (place) {
      note.style.left = place.left || '';
      note.style.top = place.top || '';
      note.style.right = place.right || '';
    } else {
      note.style.left = '';
      note.style.top = '';
      note.style.right = '';
    }
    clearTimeout(noteTimer);
    noteTimer = setTimeout(() => {
      note.hidden = true;
    }, 3200);
  }

  const chairLines = [
    'The Chair doesn’t wave.',
    'The Chair ignores you.',
    'No salute from the High Box.',
    'He watches. That is all.',
  ];
  let chairTap = 0;

  const verdictPanel = document.querySelector('#verdict-panel');
  const prisonerBtn = document.querySelector('[data-toy="prisoner"]');
  const upLines = [
    'Mercy… for now.',
    'The stands shrug. Live another day.',
    'A thin cheer. Nobody knows your name yet.',
  ];
  const downLines = [
    'Blood. The sand remembers.',
    'Thumbs down. Rome wants a body.',
    'The crowd leans in. They paid for this.',
  ];
  let upTap = 0;
  let downTap = 0;

  document.querySelector('[data-toy="shackle"]').addEventListener('click', () => {
    verdictPanel.hidden = true;
    prisonerBtn.setAttribute('aria-expanded', 'false');
    whisper('Someone got out once.', { left: '23%', top: '87%', right: 'auto' });
  });

  document.querySelector('[data-toy="chair"]').addEventListener('click', () => {
    verdictPanel.hidden = true;
    prisonerBtn.setAttribute('aria-expanded', 'false');
    whisper(chairLines[chairTap++ % chairLines.length], { left: '38%', top: '38%', right: 'auto' });
  });

  prisonerBtn.addEventListener('click', () => {
    const open = verdictPanel.hidden;
    verdictPanel.hidden = !open;
    prisonerBtn.setAttribute('aria-expanded', String(open));
    note.hidden = true;
  });

  for (const btn of document.querySelectorAll('[data-vote]')) {
    btn.addEventListener('click', () => {
      const down = btn.dataset.vote === 'down';
      const line = down
        ? downLines[downTap++ % downLines.length]
        : upLines[upTap++ % upLines.length];
      verdictPanel.hidden = true;
      prisonerBtn.setAttribute('aria-expanded', 'false');
      whisper(line, { left: '54%', top: '72%', right: 'auto' });
      const cheer = document.querySelector('.moves [data-move="' + (down ? 'boo' : 'cheer') + '"]');
      if (cheer) cheer.click();
    });
  }

  const betLine = document.querySelector('#bet-line');
  let bets = 0;
  const tossLines = {
    coin: ['A coin bites the sand.', 'Someone just bought a rumor.', 'The bookies take note.'],
    rose: ['A rose lands soft. Soft doesn’t last.', 'Perfume on blood. Rome likes the show.', 'Pretty. Temporary.'],
  };
  const tossTap = { coin: 0, rose: 0 };
  for (const btn of document.querySelectorAll('[data-toss]')) {
    btn.addEventListener('click', () => {
      const kind = btn.dataset.toss;
      bets += 1;
      betLine.textContent = 'Bets in the sand: ' + bets;
      whisper(tossLines[kind][tossTap[kind]++ % tossLines[kind].length], {
        left: 'auto',
        right: '4%',
        top: '78%',
      });
    });
  }

  const stamp = document.querySelector('#ledger-stamp');
  const ledgerOut = document.querySelector('#ledger-out');
  stamp.addEventListener('click', () => {
    const n = 1000 + Math.floor(Math.random() * 9000);
    ledgerOut.textContent = 'Prisoner #' + n + '. Names are for the sand.';
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !verdictPanel.hidden) {
      verdictPanel.hidden = true;
      prisonerBtn.setAttribute('aria-expanded', 'false');
    }
  });
})();
