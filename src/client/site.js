// Theme button, mobile menu, active section and copy buttons. Every page loads this.

const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');

// Theme. A choice that matches the system is not stored, so the page keeps following the system.

const toggle = document.querySelector('.theme-toggle');
const isDark = () => (root.dataset.theme ? root.dataset.theme === 'dark' : systemDark.matches);

function showTheme() {
  const dark = isDark();
  toggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  toggle.title = toggle.getAttribute('aria-label');
  for (const meta of document.querySelectorAll('meta[name="theme-color"]')) {
    meta.content = dark ? meta.dataset.dark : meta.dataset.light;
  }
}

function setTheme(theme) {
  if (theme) root.dataset.theme = theme;
  else delete root.dataset.theme;
  showTheme();
}

toggle.addEventListener('click', () => {
  const dark = !isDark();
  const theme = dark === systemDark.matches ? null : dark ? 'dark' : 'light';
  setTheme(theme);
  try {
    if (theme) localStorage.setItem('theme', theme);
    else localStorage.removeItem('theme');
  } catch {
    // Storage can be blocked. The choice then lasts until the page closes.
  }
});
addEventListener('storage', (event) => {
  if (event.key === 'theme') setTheme(event.newValue);
});
systemDark.addEventListener('change', showTheme);
showTheme();

// Mobile menu. It is a popover, so the browser handles Escape, focus and clicks outside.

const menu = document.getElementById('menu');
const closeMenu = () => menu.matches(':popover-open') && menu.hidePopover();
menu.addEventListener('click', (event) => event.target.closest('a') && closeMenu());
matchMedia('(min-width: 48em)').addEventListener('change', closeMenu);

// Active section. The home page marks the section that fills most of the window.

const links = [...menu.querySelectorAll('a[data-section]')];
if (links.length) {
  const sections = links
    .map((link) => ({ link, section: document.getElementById(link.dataset.section) }))
    .sort((a, b) => a.section.offsetTop - b.section.offsetTop);
  let waiting = false;

  const update = () => {
    waiting = false;
    const line = innerHeight * 0.4;
    let current = sections.findLast(({ section }) => section.getBoundingClientRect().top <= line) ?? sections[0];
    if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2) {
      // The last sections may be too short to reach the line, so go by the address or the end.
      const target = sections.find(({ section }) => `#${section.id}` === location.hash);
      current = target && target.section.getBoundingClientRect().bottom > line ? target : sections.at(-1);
    }
    for (const { link } of sections) {
      if (link === current.link) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const request = () => {
    if (!waiting) requestAnimationFrame(update);
    waiting = true;
  };
  addEventListener('scroll', request, { passive: true });
  addEventListener('resize', request);
  addEventListener('hashchange', request);
  update();
}

// Copy buttons. Newer release details can replace them, so one listener serves them all.

document.addEventListener('click', async (event) => {
  const button = event.target.closest('.copy');
  if (!button) return;
  const code = button.parentElement.querySelector('code');
  const label = button.querySelector('span');
  try {
    await navigator.clipboard.writeText(code.textContent);
    label.textContent = 'Copied';
  } catch {
    getSelection().selectAllChildren(code);
    label.textContent = 'Press Ctrl+C';
  }
  clearTimeout(button.timer);
  button.timer = setTimeout(() => (label.textContent = 'Copy'), 2000);
});
