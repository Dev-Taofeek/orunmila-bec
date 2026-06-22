
'use strict';

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   CONFIGURATION DATA
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const RISK_STATES = {
  safe: {
    score: 8,
    label: 'Safe',
    title: 'No threats detected',
    sub: 'noreply@paypal.com · Scanned just now',
    from: 'noreply@paypal.com',
    subject: 'Your PayPal transaction receipt – June 2026',
    quarantine: false,
    fromTag: null,
  },
  caution: {
    score: 42,
    label: 'Caution',
    title: 'Minor sender anomalies',
    sub: 'billing@notifications-paypal.com · Scanned just now',
    from: 'billing@notifications-paypal.com',
    subject: 'Your account statement is ready',
    quarantine: false,
    fromTag: 'Unverified',
  },
  suspicious: {
    score: 72,
    label: 'Suspicious',
    title: 'Suspicious patterns detected',
    sub: 'security@paypal-update.net · Scanned just now',
    from: 'security@paypal-update.net',
    subject: 'Sign-in from a new device – review now',
    quarantine: false,
    fromTag: 'Suspicious',
  },
  high: {
    score: 87,
    label: 'High',
    title: 'Potential domain spoofing detected',
    sub: 'finance@paypa1-secure.com · Scanned just now',
    from: 'finance@paypa1-secure.com',
    subject: 'Urgent: Verify your PayPal account – Action required within 24 hrs',
    quarantine: true,
    fromTag: 'Flagged',
  },
};

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   DOM REFERENCES
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
const $  = id => document.getElementById(id);
const html = document.documentElement;

const banner         = $('risk-banner');
const bannerBar      = $('banner-bar');
const bannerLabel    = $('banner-label');
const bannerScore    = $('banner-score');
const bannerTitle    = $('banner-title');
const bannerSub      = $('banner-sub');
const btnDiv         = $('btn-div');
const btnUpg         = $('btn-upg');
const btnDismiss     = $('btn-dismiss');
const emailSubject   = $('email-subject');
const emailFrom      = $('email-from');
const emailBody      = $('email-body');
const quarantineEl   = $('quarantine-overlay');
const qDomain        = $('q-domain');
const btnOverride    = $('btn-override');
const divBackdrop    = $('div-backdrop');
const divLoading     = $('div-loading');
const divContent     = $('div-content');
const divClose       = $('div-close');
const divClose2      = $('div-close-2');
const upgBackdrop    = $('upg-backdrop');
const upgClose       = $('upg-close');
const upgCta         = $('upg-cta');
const upgLater       = $('upg-later');
const ctrlRisk       = $('ctrl-risk');
const ctrlTier       = $('ctrl-tier');
const btnApply       = $('btn-apply');
const toastEl        = $('toast');
const themeBtn       = $('theme-btn');
const simPanel       = $('sim-panel');
const simHeader      = $('sim-header');

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   THEME
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function setTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem('bec-theme', theme);
  themeBtn.setAttribute(
    'aria-label',
    theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'
  );
}

const storedTheme = localStorage.getItem('bec-theme');
const prefersDark = window.matchMedia('(prefers-color-scheme:dark)').matches;
setTheme(storedTheme ?? (prefersDark ? 'dark' : 'light'));

themeBtn.addEventListener('click', () => {
  setTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   RISK STATE
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
function applyState(risk, tier) {
  const d = RISK_STATES[risk];

  // Banner risk class
  bannerBar.className = `banner-bar risk-${risk}`;
  bannerLabel.textContent = d.label;
  bannerScore.textContent = d.score;
  bannerScore.setAttribute('aria-label', `Risk score: ${d.score}`);
  bannerTitle.textContent = d.title;
  bannerSub.textContent   = d.sub;

  // Email metadata
  emailSubject.textContent = d.subject;
  emailFrom.textContent    = d.from;

  // Sender tag visibility
  const tag = emailFrom.parentElement.querySelector('.email-meta-tag');
  if (tag) {
    if (d.fromTag) {
      tag.textContent = d.fromTag;
      tag.removeAttribute('hidden');
      tag.style.display = 'inline-flex';
    } else {
      tag.style.display = 'none';
    }
  }

  // Tier-gated buttons
  btnDiv.style.display = tier === 'basic' ? 'none' : 'flex';
  btnUpg.style.display = tier === 'basic' ? 'flex' : 'none';

  // Quarantine state
  if (d.quarantine) {
    emailBody.classList.add('blurred');
    qDomain.textContent = d.from.split('@')[1] || d.from;
    openQuarantine();
  } else {
    quarantineIsOpen = false;
    emailBody.classList.remove('blurred');
    quarantineEl.classList.remove('active');
  }

  // Animate banner in
  banner.classList.remove('visible');
  void banner.offsetHeight; // force reflow
  requestAnimationFrame(() => {
    setTimeout(() => banner.classList.add('visible'), 30);
  });
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   BANNER DISMISS
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
btnDismiss.addEventListener('click', () => {
  banner.classList.remove('visible');
  showToast('Banner dismissed');
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   QUARANTINE OVERLAY — focus trap + override
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
let quarantineIsOpen = false;

function openQuarantine() {
  quarantineIsOpen = true;
  quarantineEl.classList.add('active');
  trapFocus(quarantineEl);
  setTimeout(() => btnOverride.focus(), 80);
}

function closeQuarantine() {
  quarantineIsOpen = false;
  emailBody.classList.remove('blurred');
  quarantineEl.classList.remove('active');
  showToast('Content revealed — proceed with caution');
}

btnOverride.addEventListener('click', closeQuarantine);

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   MODAL UTILITIES
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */

/**
 * Trap keyboard focus within a container while it is open.
 * Automatically cleans up when the container loses `.active`.
 */
function trapFocus(container) {
  const FOCUSABLE = [
    'button:not([disabled])',
    'a[href]',
    'input',
    'select',
    'textarea',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  function handler(e) {
    if (e.key !== 'Tab') return;
    if (!container.classList.contains('active')) {
      container.removeEventListener('keydown', handler);
      return;
    }

    const focusable = [...container.querySelectorAll(FOCUSABLE)]
      .filter(el => !el.closest('[hidden]') && !el.closest('[aria-hidden="true"]'));

    if (!focusable.length) return;

    const first = focusable[0];
    const last  = focusable[focusable.length - 1];

    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last)  { e.preventDefault(); first.focus(); }
    }
  }

  container.addEventListener('keydown', handler);
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   DIVINATION MODAL
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
let divIsOpen = false;
const DIV_ANALYSE_DELAY_MS = 1400;

function openDivination() {
  divIsOpen = true;
  divBackdrop.classList.add('active');
  divLoading.classList.add('active');
  divContent.classList.add('hidden');
  trapFocus(divBackdrop);

  setTimeout(() => {
    divLoading.classList.remove('active');
    divContent.classList.remove('hidden');
    divClose.focus();
  }, DIV_ANALYSE_DELAY_MS);
}

function closeDivination() {
  divIsOpen = false;
  divBackdrop.classList.remove('active');
  btnDiv.focus();
}

btnDiv.addEventListener('click', openDivination);
divClose.addEventListener('click', closeDivination);
divClose2.addEventListener('click', closeDivination);
divBackdrop.addEventListener('click', e => {
  if (e.target === divBackdrop) closeDivination();
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   UPGRADE MODAL
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
let upgIsOpen = false;

function openUpgrade() {
  upgIsOpen = true;
  upgBackdrop.classList.add('active');
  trapFocus(upgBackdrop);
  setTimeout(() => upgCta.focus(), 50);
}

function closeUpgrade() {
  upgIsOpen = false;
  upgBackdrop.classList.remove('active');
  btnUpg.focus();
}

btnUpg.addEventListener('click', openUpgrade);
upgClose.addEventListener('click', closeUpgrade);
upgLater.addEventListener('click', closeUpgrade);
upgBackdrop.addEventListener('click', e => {
  if (e.target === upgBackdrop) closeUpgrade();
});
upgCta.addEventListener('click', () => {
  closeUpgrade();
  showToast('Redirecting to upgrade…');
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   GLOBAL KEYBOARD — ESC to close
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (divIsOpen)           closeDivination();
  else if (upgIsOpen)      closeUpgrade();
  // Quarantine: ESC is intentionally NOT an override — user must
  // make a deliberate click to reveal dangerous content.
  // Accessibility: trap ensures focus stays on the override button.
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   TOAST
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
let toastTimer;

function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   SIMULATOR
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
btnApply.addEventListener('click', () => {
  applyState(ctrlRisk.value, ctrlTier.value);
});

function toggleSimulator() {
  const collapsed = simPanel.classList.toggle('collapsed');
  simHeader.setAttribute('aria-expanded', String(!collapsed));
}

simHeader.addEventListener('click', toggleSimulator);
simHeader.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    toggleSimulator();
  }
});

/* ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
   INIT
   ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━ */
applyState('high', 'oracle');