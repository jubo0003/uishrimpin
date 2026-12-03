const accessScreen = document.querySelector('#access-screen');
const accessForm = document.querySelector('#access-form');
const accessCode = document.querySelector('#access-code');
const accessError = document.querySelector('#access-error');
const siteContent = document.querySelector('#site-content');
const accessKey = 'akademiet-project-access';

document.addEventListener('keydown', (event) => {
  if (event.key === 'Tab' && !event.altKey && !event.ctrlKey && !event.metaKey) {
    document.documentElement.setAttribute('data-tab-navigation', '');
  }
});

function endTabNavigation() {
  document.documentElement.removeAttribute('data-tab-navigation');
}

document.addEventListener('pointerdown', endTabNavigation);
document.addEventListener('wheel', endTabNavigation, { passive: true });

function showSite() {
  accessScreen.replaceWith(siteContent.content);
  siteContent.remove();
  document.title = 'Akademiet – Musik, dans og teater';

  const siteScript = document.createElement('script');
  siteScript.src = 'script.js';
  document.head.append(siteScript);

  const destination = document.getElementById(location.hash.slice(1));
  const focusTarget = destination ?? document.getElementById('indhold');
  focusTarget.setAttribute('tabindex', '-1');
  focusTarget.focus({ preventScroll: true });
  destination?.scrollIntoView({ behavior: 'instant' });
}

let hasAccess = false;
try {
  hasAccess = sessionStorage.getItem(accessKey) === 'granted';
} catch {
  // The form still works when browser storage is unavailable.
}

if (hasAccess) {
  showSite();
} else {
  accessForm.hidden = false;

  accessCode.addEventListener('input', () => {
    accessCode.removeAttribute('aria-invalid');
    accessError.textContent = '';
  });

  accessForm.addEventListener('submit', event => {
    event.preventDefault();

    if (accessCode.value.trim() !== 'ekek') {
      accessCode.setAttribute('aria-invalid', 'true');
      accessError.textContent = 'Forkert adgangskode. Prøv igen.';
      accessCode.focus();
      return;
    }

    try {
      sessionStorage.setItem(accessKey, 'granted');
    } catch {
      // Grant access for this visit even if the browser blocks storage.
    }

    showSite();
  });
}
