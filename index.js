'use strict';

/* CONFIG */
const RISK_STATES = {
  safe: {
    score: 8, label: 'Safe', title: 'No threats detected',
    sub: 'noreply@paypal.com · Scanned just now', from: 'noreply@paypal.com',
    subject: 'Your PayPal transaction receipt – June 2026', quarantine: false, fromTag: null,
  },
  caution: {
    score: 42, label: 'Caution', title: 'Minor sender anomalies',
    sub: 'billing@notifications-paypal.com · Scanned just now', from: 'billing@notifications-paypal.com',
    subject: 'Your account statement is ready', quarantine: false, fromTag: 'Unverified',
  },
  suspicious: {
    score: 72, label: 'Suspicious', title: 'Suspicious patterns detected',
    sub: 'security@paypal-update.net · Scanned just now', from: 'security@paypal-update.net',
    subject: 'Sign-in from a new device – review now', quarantine: false, fromTag: 'Suspicious',
  },
  high: {
    score: 87, label: 'High', title: 'Potential domain spoofing detected',
    sub: 'finance@paypa1-secure.com · Scanned just now', from: 'finance@paypa1-secure.com',
    subject: 'Urgent: Verify your PayPal account – Action required within 24 hrs',
    quarantine: true, fromTag: 'Flagged',
  },
};

/* DOM */
const $ = id => document.getElementById(id);
const html = document.documentElement;

const banner = $('risk-banner');
const bannerBar = $('banner-bar');
const bannerLabel = $('banner-label');
const bannerScore = $('banner-score');
const bannerTitle = $('banner-title');
const bannerSub = $('banner-sub');
const btnDiv = $('btn-div');
const btnUpg = $('btn-upg');
const btnDismiss = $('btn-dismiss');
const emailSubject = $('email-subject');
const emailFrom = $('email-from');
const emailBody = $('email-body');
const quarantineEl = $('quarantine-overlay');
const qDomain = $('q-domain');
const btnOverride = $('btn-override');
const divBackdrop = $('div-backdrop');
const divLoading = $('div-loading');
const divContent = $('div-content');
const divClose = $('div-close');
const divClose2 = $('div-close-2');
const upgBackdrop = $('upg-backdrop');
const upgClose = $('upg-close');
const upgCta = $('upg-cta');
const upgLater = $('upg-later');
const btnApply = $('btn-apply');
const toastEl = $('toast');
const themeBtn = $('theme-btn');

// Simulator panel elements — declared up front so they're available
// to every function below, regardless of call order.
const simHeader = $('sim-header');
const simPanel = $('sim-panel');

/* THEME */
function setTheme(theme) {
  html.setAttribute('data-theme', theme);
  localStorage.setItem('bec-theme', theme);
  themeBtn.setAttribute('aria-label', theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
}

const storedTheme = localStorage.getItem('bec-theme');
const prefersDark = window.matchMedia('(prefers-color-scheme:dark)').matches;
setTheme(storedTheme ?? (prefersDark ? 'dark' : 'light'));

themeBtn.addEventListener('click', () => {
  setTheme(html.getAttribute('data-theme') === 'dark' ? 'light' : 'dark');
});

/* APPLY STATE */
function applyState(risk, tier) {
  const d = RISK_STATES[risk];

  bannerBar.className = `banner-bar risk-${risk}`;
  bannerLabel.textContent = d.label;
  bannerScore.textContent = d.score;
  bannerScore.setAttribute('aria-label', `Risk score: ${d.score}`);
  bannerTitle.textContent = d.title;
  bannerSub.textContent = d.sub;

  emailSubject.textContent = d.subject;
  emailFrom.textContent = d.from;

  const tag = emailFrom.parentElement.querySelector('.email-meta-tag');
  if (tag) {
    if (d.fromTag) {
      tag.textContent = d.fromTag;
      tag.style.display = 'inline-flex';
    } else {
      tag.style.display = 'none';
    }
  }

  btnDiv.style.display = tier === 'basic' ? 'none' : 'flex';
  btnUpg.style.display = tier === 'basic' ? 'flex' : 'none';

  if (d.quarantine) {
    emailBody.classList.add('blurred');
    qDomain.textContent = d.from.split('@')[1] || d.from;
    openQuarantine();
  } else {
    quarantineIsOpen = false;
    emailBody.classList.remove('blurred');
    quarantineEl.classList.remove('active');
  }

  banner.classList.remove('visible');
  void banner.offsetHeight;
  requestAnimationFrame(() => {
    setTimeout(() => banner.classList.add('visible'), 30);
  });
}

/* BANNER DISMISS */
btnDismiss.addEventListener('click', () => {
  banner.classList.remove('visible');
  showToast('Banner dismissed');
});

/* QUARANTINE */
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

/* FOCUS TRAP */
function trapFocus(container) {
  const FOCUSABLE = 'button:not([disabled]), a[href], input, select, textarea, [tabindex]:not([tabindex="-1"])';

  function handler(e) {
    if (e.key !== 'Tab') return;
    if (!container.classList.contains('active')) {
      container.removeEventListener('keydown', handler);
      return;
    }
    const focusable = [...container.querySelectorAll(FOCUSABLE)].filter(el => !el.closest('[hidden]') && !el.closest('[aria-hidden="true"]'));
    if (!focusable.length) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (e.shiftKey) {
      if (document.activeElement === first) { e.preventDefault(); last.focus(); }
    } else {
      if (document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  }
  container.addEventListener('keydown', handler);
}

/* DIVINATION MODAL */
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
divBackdrop.addEventListener('click', e => { if (e.target === divBackdrop) closeDivination(); });

/* UPGRADE MODAL */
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
upgBackdrop.addEventListener('click', e => { if (e.target === upgBackdrop) closeUpgrade(); });
upgCta.addEventListener('click', () => {
  closeUpgrade();
  showToast('Redirecting to upgrade…');
});

/* GLOBAL ESC */
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  if (divIsOpen) closeDivination();
  else if (upgIsOpen) closeUpgrade();
  else closeAllSelects();
});

/* TOAST */
let toastTimer;
function showToast(message) {
  toastEl.textContent = message;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2600);
}

/* ─────────────────────────────
   CUSTOM SELECT DROPDOWNS
   Single, unified implementation for every [data-select] panel
   (risk level + user tier). Each panel owns its own trigger,
   menu, options, label, and hidden input — looked up by
   .closest()/.querySelector() scoped to that panel, never by a
   single global id, so any number of dropdowns can coexist
   without colliding.

   Before opening, each dropdown measures the space available
   below its trigger (relative to the viewport). If the menu's
   natural height won't fit, it opens upward instead — this is
   what stops the second dropdown in a short panel (e.g. the
   simulator) from overlapping the Apply button or spilling past
   the panel's own border. Long option lists still scroll inside
   whichever direction the menu opens (see max-height in CSS);
   nothing about flipping direction removes the scroll behavior.
   ───────────────────────────── */
const customSelects = document.querySelectorAll('[data-select]');
const SELECT_MENU_MARGIN = 8;   // gap kept clear of the viewport edge

customSelects.forEach(select => {
  const trigger = select.querySelector('.select-trigger');
  const menu = select.querySelector('.select-menu');
  const label = select.querySelector('.selected-value');
  const hiddenInput = select.querySelector('input[type="hidden"]');
  const options = select.querySelectorAll('.select-option');

  trigger.addEventListener('click', e => {
    e.stopPropagation();
    const isOpen = select.classList.contains('open');
    closeAllSelects();
    if (!isOpen) openSelect(select, trigger, menu);
  });

  options.forEach(option => {
    option.addEventListener('click', () => {
      options.forEach(o => o.classList.remove('active'));
      option.classList.add('active');
      label.textContent = option.textContent.trim();
      hiddenInput.value = option.dataset.value;
      select.classList.remove('open', 'open-up');
    });
  });
});

function openSelect(select, trigger, menu) {
  // Reset any previous direction before measuring, so stale state
  // from a prior open doesn't skew the measurement.
  select.classList.remove('open-up');

  const triggerRect = trigger.getBoundingClientRect();
  const menuHeight = menu.scrollHeight; // full content height, even while hidden
  const spaceBelow = window.innerHeight - triggerRect.bottom - SELECT_MENU_MARGIN;
  const spaceAbove = triggerRect.top - SELECT_MENU_MARGIN;

  // Prefer opening downward; flip up only if downward space is
  // insufficient AND there's genuinely more room above. This keeps
  // the menu (and its internal scroll, for long lists) fully inside
  // the viewport and off of neighboring UI like the Apply button.
  const needsFlip = spaceBelow < menuHeight && spaceAbove > spaceBelow;
  if (needsFlip) select.classList.add('open-up');

  select.classList.add('open');
}

function closeAllSelects(except = null) {
  customSelects.forEach(select => {
    if (select !== except) select.classList.remove('open', 'open-up');
  });
}

document.addEventListener('click', e => {
  // Close any open dropdown unless the click landed inside one.
  if (![...customSelects].some(select => select.contains(e.target))) {
    closeAllSelects();
  }
});

// Re-evaluate open direction if the viewport changes size while a
// dropdown is open (e.g. mobile orientation change, devtools resize).
window.addEventListener('resize', () => {
  customSelects.forEach(select => {
    if (!select.classList.contains('open')) return;
    const trigger = select.querySelector('.select-trigger');
    const menu = select.querySelector('.select-menu');
    openSelect(select, trigger, menu);
  });
});

/* ─────────────────────────────
   SIMULATOR PANEL TOGGLE
   ───────────────────────────── */
function toggleSimulator() {
  const collapsed = simPanel.classList.toggle('collapsed');
  simHeader.setAttribute('aria-expanded', String(!collapsed));
}

simHeader.addEventListener('click', toggleSimulator);
simHeader.addEventListener('keydown', e => {
  if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleSimulator(); }
});

/* APPLY BUTTON — reads current values straight off the two hidden inputs */
btnApply.addEventListener('click', () => {
  const riskValue = $('ctrl-risk').value;
  const tierValue = $('ctrl-tier').value;
  applyState(riskValue, tierValue);
});

/* INIT */
applyState('high', 'oracle');