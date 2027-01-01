// Theme button, mobile menu, sidebar and copy buttons. Every page loads this.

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

function savedTheme() {
  try {
    return localStorage.getItem('theme');
  } catch {
    return root.dataset.theme; // Storage is blocked, so this page's choice is all there is.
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
addEventListener('pageshow', ({ persisted }) => {
  // Back and Forward can bring back a page as it was before the theme changed on another one.
  if (persisted) setTheme(savedTheme());
});
systemDark.addEventListener('change', showTheme);
showTheme();

// Links within a page scroll smoothly from the first click or key on.

for (const event of ['pointerdown', 'keydown']) addEventListener(event, () => root.classList.add('in-use'), { once: true });

// Mobile menu. It is a popover, so the browser handles Escape, focus and clicks outside.

const menu = document.getElementById('menu');
const closeMenu = () => menu.matches(':popover-open') && menu.hidePopover();
menu.addEventListener('click', (event) => event.target.closest('a') && closeMenu());
matchMedia('(min-width: 48em)').addEventListener('change', closeMenu);

// Sidebar. It marks the section being read. Newer releases can replace both, so it looks them up again.

const sidebar = document.querySelector('.docs > nav');
if (sidebar) {
  let waiting = false;
  const update = () => {
    waiting = false;
    const links = [...sidebar.querySelectorAll('a[href^="#"]')];
    const top = (link) => document.getElementById(link.hash.slice(1)).getBoundingClientRect().top;
    const line = 130; // Just below the header, where the links on the page lead.
    let current = links.findLast((link) => top(link) <= line) ?? links[0];
    if (scrollY > 0 && scrollY + innerHeight >= root.scrollHeight - 2) {
      // The last sections may be too short to get there, so go by the address or the end.
      current = links.find((link) => link.hash === location.hash && top(link) > line) ?? links.at(-1);
    }
    for (const link of links) {
      if (link === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };
  const request = () => {
    if (!waiting) requestAnimationFrame(update);
    waiting = true;
  };
  for (const event of ['scroll', 'resize', 'hashchange', 'slotschange']) addEventListener(event, request, { passive: true });
  request();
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
