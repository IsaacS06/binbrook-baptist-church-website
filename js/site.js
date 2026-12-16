// Menu: the "Menu" button on small screens, and the drop-downs on all sizes.
const nav = document.querySelector('.nav');
const menuBtn = document.querySelector('.menu-btn');
const drops = [...document.querySelectorAll('.has-drop')];

menuBtn.addEventListener('click', () => {
  menuBtn.setAttribute('aria-expanded', nav.classList.toggle('open'));
});

function setDrop(drop, open) {
  drop.classList.toggle('open', open);
  drop.querySelector('.drop-btn').setAttribute('aria-expanded', open);
}
drops.forEach(drop => {
  drop.querySelector('.drop-btn').addEventListener('click', () => {
    const open = !drop.classList.contains('open');
    drops.forEach(d => setDrop(d, d === drop && open));
  });
});
document.addEventListener('click', e => {
  if (!e.target.closest('.has-drop')) drops.forEach(d => setDrop(d, false));
});
document.addEventListener('keydown', e => {
  if (e.key !== 'Escape') return;
  const open = drops.find(d => d.classList.contains('open'));
  if (open) { setDrop(open, false); open.querySelector('.drop-btn').focus(); }
});

// Forms: a plain HTML site cannot send email by itself, so each form opens the
// visitor's email app with a message to the church already filled in.
// To send directly instead, remove data-mailto and set the form's action to a
// form service (Formspree, Netlify Forms and so on).
document.querySelectorAll('form[data-mailto]').forEach(form => {
  form.addEventListener('submit', e => {
    e.preventDefault();
    const lines = [];
    new FormData(form).forEach((value, name) => {
      if (String(value).trim()) lines.push(name + ': ' + value);
    });
    location.href = 'mailto:' + form.dataset.mailto +
      '?subject=' + encodeURIComponent(form.dataset.subject) +
      '&body=' + encodeURIComponent(lines.join('\n'));
    form.querySelector('.form-status').textContent =
      'Your email app should now be open with the message filled in. Press send there to finish.';
  });
});

// Home page: light follows the pointer across the stained glass.
const hero = document.querySelector('.hero');
if (hero && matchMedia('(hover:hover) and (prefers-reduced-motion:no-preference)').matches) {
  hero.addEventListener('pointermove', e => {
    const box = hero.getBoundingClientRect();
    hero.style.setProperty('--x', e.clientX - box.left + 'px');
    hero.style.setProperty('--y', e.clientY - box.top + 'px');
  });
}
