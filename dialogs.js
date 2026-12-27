const root = document.documentElement;
const menu = document.querySelector('.menu');
const navigation = document.getElementById('navigation');
const booking = document.getElementById('booking');
if (typeof document.getElementById('school').showModal === 'function') menu.hidden = false;
const motion = matchMedia('(prefers-reduced-motion: no-preference)');

function finishReveal() {
  root.classList.remove('preparing', 'reveal');
}
if (root.classList.contains('preparing')) {
  const assets = [...document.images].map(image => image.decode());
  document.body.getBoundingClientRect();
  Promise.allSettled([...assets, document.fonts.ready]).then(() => {
    requestAnimationFrame(() => root.classList.replace('preparing', 'reveal'));
  });
  document.querySelector('.portrait').addEventListener('animationend', finishReveal, {once: true});
  document.addEventListener('focusin', finishReveal, {once: true});
  document.addEventListener('pointerdown', finishReveal, {once: true});
  window.addEventListener('pagehide', finishReveal, {once: true});
  motion.addEventListener('change', finishReveal, {once: true});
}

// The close control in the modal layer exactly covers the original two bars.
function alignToggle() {
  const box = menu.getBoundingClientRect();
  navigation.style.setProperty('--right', (innerWidth - box.right) + 'px');
  navigation.style.setProperty('--center', (box.top + box.height / 2) + 'px');
}
window.addEventListener('resize', () => {
  if (!navigation.hidden) alignToggle();
});

const dialog = document.getElementById('school');
const drawer = navigation.querySelector('.drawer');
let current;
let returnTo;

function setMenu(expanded) {
  const control = expanded ? menu : navigation.querySelector('.toggle');
  navigation.classList.toggle('hover-start', control.matches(':hover'));
  menu.setAttribute('aria-expanded', String(expanded));
}

function resetPanel(panel) {
  panel.hidden = true;
  panel.inert = false;
  panel.classList.remove('closing', 'shown');
}

function finishDialog() {
  dialog.close();
  resetPanel(booking);
  resetPanel(navigation);
  dialog.classList.remove('shown', 'switching', 'instant');
  current = null;
  returnTo?.focus({preventScroll: true});
}

function showPanel(trigger, keyboard) {
  const panel = document.getElementById(trigger.dataset.open);
  if (panel === current || (dialog.open && !dialog.classList.contains('shown'))) return;

  // Keep a single native focus trap and one uninterrupted backdrop.
  const switching = dialog.open;
  if (!switching) returnTo = trigger;
  dialog.classList.toggle('instant', keyboard);
  dialog.classList.toggle('switching', switching);
  dialog.setAttribute('aria-labelledby', panel.querySelector('h2').id);
  drawer.scrollTop = 0;
  booking.scrollTop = 0;
  if (panel === navigation) {
    alignToggle();
    setMenu(true);
  }
  current = panel;
  panel.hidden = false;
  if (!switching) dialog.showModal();
  panel.querySelector('.dismiss').focus({preventScroll: true});

  if (switching) {
    setMenu(false);
    navigation.inert = true;
    navigation.classList.replace('shown', 'closing');
    const exits = drawer.getAnimations();
    const clean = () => {
      if (current === booking && navigation.classList.contains('closing')) resetPanel(navigation);
    };
    Promise.allSettled(exits.map(a => a.finished)).then(clean);
  }

  dialog.getBoundingClientRect();
  dialog.classList.add('shown');
  panel.classList.add('shown');
}

function dismiss(keyboard = false) {
  if (!dialog.open) return;
  if (keyboard) {
    setMenu(false);
    finishDialog();
    return;
  }
  if (!dialog.classList.contains('shown')) return;
  if (current === navigation) setMenu(false);
  dialog.classList.remove('instant', 'shown', 'switching');
  current.classList.replace('shown', 'closing');
  const panel = current === navigation ? drawer : booking;
  const exits = [...dialog.getAnimations(), ...panel.getAnimations()];
  const closingPanel = current;
  Promise.allSettled(exits.map(a => a.finished)).then(() => {
    if (closingPanel === current && !dialog.classList.contains('shown')) finishDialog();
  });
}

for (const trigger of document.querySelectorAll('[data-open]')) {
  trigger.addEventListener('click', event => {
    if (!dialog.showModal || event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    finishReveal();
    showPanel(trigger, event.detail === 0);
  });
}
for (const close of dialog.querySelectorAll('.dismiss')) {
  close.addEventListener('click', event => dismiss(event.detail === 0));
}
dialog.addEventListener('cancel', event => {
  event.preventDefault();
  dismiss(true);
});
let backdropPress = false;
dialog.addEventListener('pointerdown', event => { backdropPress = event.target === dialog });
dialog.addEventListener('click', event => {
  if (backdropPress && event.target === dialog) dismiss();
  backdropPress = false;
});
