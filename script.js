'use strict';

const $ = (sel, el = document) => el.querySelector(sel);
const $$ = (sel, el = document) => [...el.querySelectorAll(sel)];

/* ---------- Theme ---------- */
const themePicker = $('.theme-picker');
const themeBtn = $('.theme-btn');
const themeOptions = $('#theme-options');
const themeChoices = $$('[data-theme-choice]', themeOptions);
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
let themeMode = document.documentElement.dataset.themeMode || 'system';
function setThemeMode(mode, persist = false) {
  themeMode = ['system', 'light', 'dark'].includes(mode) ? mode : 'system';
  const theme = themeMode === 'system' ? (systemTheme.matches ? 'dark' : 'light') : themeMode;
  document.documentElement.dataset.themeMode = themeMode;
  document.documentElement.dataset.theme = theme;
  $('meta[name="theme-color"]').content = theme === 'dark' ? '#1e1e2e' : '#eff1f5';
  const label = themeMode === 'system' ? `System (${theme})` : themeMode === 'dark' ? 'Dark' : 'Light';
  themeBtn.setAttribute('aria-label', `Color theme: ${label}`);
  themeBtn.title = `Color theme: ${label}`;
  themeChoices.forEach(choice => choice.setAttribute('aria-pressed', String(choice.dataset.themeChoice === themeMode)));
  if (persist) try { localStorage.setItem('liwu-theme-v2', themeMode); } catch {}
}
function closeThemeOptions() {
  themeOptions.hidden = true;
  themeBtn.setAttribute('aria-expanded', 'false');
}
setThemeMode(themeMode);
systemTheme.addEventListener('change', () => {
  if (themeMode === 'system') setThemeMode('system');
});
themeBtn.addEventListener('click', () => {
  const open = themeOptions.hidden;
  themeOptions.hidden = !open;
  themeBtn.setAttribute('aria-expanded', String(open));
  if (open) themeChoices.find(choice => choice.dataset.themeChoice === themeMode).focus();
});
themeChoices.forEach(choice => choice.addEventListener('click', () => {
  setThemeMode(choice.dataset.themeChoice, true);
  closeThemeOptions();
  themeBtn.focus();
}));
themePicker.addEventListener('keydown', event => {
  if (event.key === 'Escape' && !themeOptions.hidden) {
    event.preventDefault();
    closeThemeOptions();
    themeBtn.focus();
  }
});
themePicker.addEventListener('focusout', event => {
  // Safari can blur a button without focusing the clicked option. Keep that
  // option visible until its click runs; outside clicks are handled below.
  if (event.relatedTarget && !themePicker.contains(event.relatedTarget)) closeThemeOptions();
});
document.addEventListener('click', event => {
  if (!themePicker.contains(event.target)) closeThemeOptions();
});

/* ---------- Toast ---------- */
const toastEl = $('#toast');
let toastTimer;
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2400);
}

/* ---------- Local time + status ---------- */
const timeEl = $('#la-time');
const statusEl = $('#la-status');
const timeFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' });
const hourFmt = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', hourCycle: 'h23' });
const statuses = [
  [5, 'one more boss fight, then bed'],
  [8, 'asleep. Hopefully'],
  [11, 'reading papers over coffee'],
  [14, 'in the lab'],
  [18, 'debugging something, YOASOBI on loop'],
  [21, 'training a model'],
  [24, 'deep in a JRPG'],
];
function updateClock() {
  const now = new Date();
  timeEl.textContent = timeFmt.format(now);
  timeEl.dateTime = now.toISOString();
  const hour = Number(hourFmt.format(now)) % 24;
  const status = statuses.find(([until]) => hour < until)[1];
  statusEl.textContent = `Probably ${status}.`;
}
updateClock();
setInterval(updateClock, 20000);

/* ---------- HypoMap-Bench example ---------- */
const claims = [
  {
    text: 'The device’s output recovers over repeated cycles of high humidity.',
    answer: 'revise',
    reason: 'Only one exposure was tested. The claim about repeated cycles goes beyond the evidence.',
  },
  {
    text: 'The device’s output recovers after one exposure to high humidity.',
    answer: 'keep',
    reason: 'This claim matches the single exposure in the study. Changing “repeated cycles” to “one exposure” changes the right decision.',
  },
];

const example = $('.example');
const choices = $('#choices');
const answer = $('#answer');
const advance = $('#advance');
const feedback = $('#feedback');
let claimIndex = 0;

function showClaim() {
  $('#progress').textContent = `${claimIndex + 1} of ${claims.length}`;
  $('#claim').textContent = `“${claims[claimIndex].text}”`;
  answer.hidden = true;
  choices.hidden = false;
}
$$('[data-answer]', choices).forEach(button => {
  button.addEventListener('click', () => {
    const claim = claims[claimIndex];
    const verdict = document.createElement('strong');
    const decision = claim.answer === 'revise' ? 'Revise it.' : 'Keep the claim.';
    verdict.textContent = button.dataset.answer === claim.answer ? 'Correct. ' + decision : decision;
    feedback.replaceChildren(verdict, ' ' + claim.reason);
    advance.textContent = claimIndex === claims.length - 1 ? 'Try again' : 'Next claim';
    choices.hidden = true;
    answer.hidden = false;
    feedback.focus();
  });
});
advance.addEventListener('click', () => {
  claimIndex = (claimIndex + 1) % claims.length;
  showClaim();
  $('button', choices).focus();
});
showClaim();
example.hidden = false;

/* ---------- Interests ---------- */
const tabs = $$('.segmented [role="tab"]');
function selectInterest(active) {
  tabs.forEach(tab => {
    const selected = tab === active;
    tab.setAttribute('aria-selected', String(selected));
    tab.tabIndex = selected ? 0 : -1;
    document.getElementById(tab.getAttribute('aria-controls')).hidden = !selected;
  });
}
tabs.forEach((tab, i) => {
  tab.addEventListener('click', () => selectInterest(tab));
  tab.addEventListener('keydown', event => {
    const index = {
      ArrowLeft: (i - 1 + tabs.length) % tabs.length,
      ArrowRight: (i + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key];
    if (index === undefined) return;
    event.preventDefault();
    selectInterest(tabs[index]);
    tabs[index].focus();
  });
});

/* ---------- Lightbox ---------- */
const lightbox = $('.lightbox');
const lightboxImg = $('#lightbox-img');
const diagram = $('.lightbox-body');
const zoom = $('.zoom-toggle');
let lightboxTrigger;

function setZoom(enlarged) {
  diagram.classList.toggle('zoomed', enlarged);
  zoom.textContent = enlarged ? 'Fit to screen' : 'Zoom in';
  $('#pan-hint').hidden = !enlarged;
  diagram.scrollTop = 0;
  diagram.scrollLeft = 0;
}
zoom.addEventListener('click', () => setZoom(!diagram.classList.contains('zoomed')));
if (typeof lightbox.showModal === 'function') {
  $$('[data-lightbox]').forEach(link => {
    link.addEventListener('click', e => {
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
      e.preventDefault();
      lightboxTrigger = link;
      lightboxImg.src = link.href;
      lightboxImg.alt = link.dataset.description || $('img', link).alt;
      $('#lightbox-title').textContent = link.dataset.title;
      lightbox.showModal();
      setZoom(diagram.clientWidth < 920);
      document.body.classList.add('lightbox-open');
    });
  });
  $('.lightbox-close').addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', e => { if (e.target === lightbox) lightbox.close(); });
  lightbox.addEventListener('close', () => {
    document.body.classList.remove('lightbox-open');
    lightboxTrigger?.focus({ preventScroll: true });
  });
}


/* ---------- Active nav link ---------- */
const navLinks = $$('.nav a');
const sections = navLinks.map(a => $(a.getAttribute('href')));
function markNav() {
  const y = scrollY + innerHeight * 0.35;
  let current = null;
  sections.forEach((s, i) => { if (s.offsetTop <= y) current = navLinks[i]; });
  if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) current = navLinks.at(-1);
  navLinks.forEach(a => (a === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')));
}
addEventListener('scroll', markNav, { passive: true });
addEventListener('resize', markNav);
markNav();

/* ---------- A small secret ---------- */
const code = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a'];
let pos = 0;
addEventListener('keydown', e => {
  if (e.target.closest('input, textarea, [role="tab"]')) return;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  pos = key === code[pos] ? pos + 1 : (key === code[0] ? 1 : 0);
  if (pos === code.length) {
    pos = 0;
    toast('↑↑↓↓←→←→BA — 30 extra lives granted.');
  }
});
