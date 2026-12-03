const motionPreference = window.matchMedia('(prefers-reduced-motion: no-preference)');

const menuButton = document.querySelector('.menu-toggle');
const menu = document.querySelector('#menu');
const menuCloseButton = menu.querySelector('.menu-close');
const menuScroll = menu.querySelector('.menu-scroll');
let menuClosing = false;

async function closeMenu() {
  if (!menu.open || menuClosing) return;
  menuClosing = true;

  if (motionPreference.matches) {
    const animations = menu.getAnimations().filter(animation => animation.currentTime > 0);
    await Promise.allSettled(animations.map(animation => {
      animation.reverse();
      return animation.finished;
    }));
  }

  menu.close();
  menuClosing = false;
}

menuButton.addEventListener('click', () => {
  menu.showModal();
  menuScroll.scrollTop = 0;
  menuButton.setAttribute('aria-expanded', 'true');
});

menuCloseButton.addEventListener('click', closeMenu);
menu.addEventListener('cancel', (event) => {
  event.preventDefault();
  closeMenu();
});
menu.addEventListener('close', () => menuButton.setAttribute('aria-expanded', 'false'));

menu.addEventListener('click', async (event) => {
  const link = event.target.closest('a');
  if (!menu.open || !link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  if (menuClosing) {
    event.preventDefault();
    return;
  }

  const href = link.getAttribute('href');
  if (!href.startsWith('#')) {
    menu.close();
    return;
  }

  event.preventDefault();
  await closeMenu();
  const section = document.getElementById(href.slice(1));
  section.setAttribute('tabindex', '-1');
  section.focus({ preventScroll: true });
  link.click();
});

const buttonHoverMotion = window.matchMedia('(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)');

document.querySelectorAll('.button:not(.button--static)').forEach(button => {
  button.addEventListener('pointermove', (event) => {
    if (!buttonHoverMotion.matches || event.pointerType === 'touch') return;

    const { left, top, width, height } = button.getBoundingClientRect();
    button.style.setProperty('--button-pointer-x', ((event.clientX - left) / width).toFixed(3));
    button.style.setProperty('--button-pointer-y', ((event.clientY - top) / height).toFixed(3));
  });
});

const heroMedia = document.querySelector('.hero-media');
const heroMotionControl = document.querySelector('.hero-motion-control');
const heroSources = [
  'assets/hero-02.webp',
  'assets/hero-03.webp',
  'assets/hero-04.webp',
  'assets/hero-05.webp',
  'assets/hero-06.webp',
  'assets/hero-07.webp',
  'assets/hero-08.webp',
  'assets/hero-09.webp',
];
const heroFrames = [heroMedia.querySelector('img')];
const heroFrameDuration = 400;
let activeHeroFrame = 0;
let heroPaused = false;
let heroPlaybackTimer;
let heroFramesReady;

async function loadHeroFrames() {
  await heroFrames[0].decode().catch(() => {});

  const images = await Promise.all(heroSources.map(async (source) => {
    const image = document.createElement('img');
    image.className = 'hero-art';
    image.alt = '';
    image.hidden = true;
    image.src = source;
    return image.decode().then(() => image, () => null);
  }));

  const readyFrames = images.filter(Boolean);
  heroMedia.append(...readyFrames);
  heroFrames.push(...readyFrames);
}

function advanceHeroFrame() {
  if (!motionPreference.matches) return;
  heroFrames[activeHeroFrame].hidden = true;
  activeHeroFrame = (activeHeroFrame + 1) % heroFrames.length;
  heroFrames[activeHeroFrame].hidden = false;
}

function setHeroPlayback(playing) {
  clearInterval(heroPlaybackTimer);
  heroPlaybackTimer = playing ? setInterval(advanceHeroFrame, heroFrameDuration) : undefined;
  heroMotionControl.toggleAttribute('data-playing', playing);
  heroMotionControl.setAttribute('aria-label', playing ? 'Sæt billedskift på pause' : 'Afspil billedskift');
}

async function syncHeroMotion() {
  if (!motionPreference.matches) {
    setHeroPlayback(false);
    heroMotionControl.hidden = true;
    return;
  }

  heroFramesReady ??= loadHeroFrames();
  await heroFramesReady;
  if (!motionPreference.matches || heroFrames.length < 2 || !heroMotionControl.hidden) return;

  heroMotionControl.hidden = false;
  setHeroPlayback(!heroPaused);
}

heroMotionControl.addEventListener('click', () => {
  if (!motionPreference.matches) return;
  heroPaused = !heroPaused;
  setHeroPlayback(!heroPaused);
});
motionPreference.addEventListener('change', syncHeroMotion);
syncHeroMotion();

if ('IntersectionObserver' in window) {
  const revealInset = 24;
  const sectionObserver = new IntersectionObserver((entries) => {
    for (const { isIntersecting, target } of entries) {
      const state = isIntersecting ? 'revealed' : 'pending';
      if (target.dataset.scrollRevealState === state) continue;

      target.setAttribute('data-scroll-reveal-animated', '');
      target.dataset.scrollRevealState = state;
    }
  }, { rootMargin: `-${revealInset}px 0px` });

  for (const region of document.querySelectorAll('[data-scroll-reveal]')) {
    const { top, bottom } = region.getBoundingClientRect();
    const inView = top <= window.innerHeight - revealInset && bottom >= revealInset;
    region.dataset.scrollRevealState = inView ? 'revealed' : 'pending';
    sectionObserver.observe(region);
  }
}

const xfeltSlideshow = document.querySelector('.xfelt-art');
const xfeltSlides = [...xfeltSlideshow.querySelectorAll('.xfelt-slide')];
const xfeltPlayback = xfeltSlideshow.querySelector('.xfelt-playback');
const xfeltHold = 1000;
const xfeltDissolve = 900;
let xfeltSlide = xfeltSlides[0];
let xfeltReadySlides = [];
let xfeltLoading;
let xfeltInView = false;
let xfeltPaused = false;
let xfeltTimer;

xfeltSlideshow.style.setProperty('--xfelt-dissolve', `${xfeltDissolve}ms`);

function scheduleXfeltSlide(delay = xfeltHold) {
  clearTimeout(xfeltTimer);
  if (!xfeltInView || xfeltPaused || !motionPreference.matches || xfeltReadySlides.length < 2) return;

  xfeltTimer = setTimeout(() => {
    if (!motionPreference.matches) return;
    const nextIndex = (xfeltReadySlides.indexOf(xfeltSlide) + 1) % xfeltReadySlides.length;
    const nextSlide = xfeltReadySlides[nextIndex];
    for (const slide of xfeltReadySlides) {
      slide.classList.toggle('is-outgoing', slide === xfeltSlide);
    }
    xfeltSlide.classList.remove('is-current');
    nextSlide.classList.add('is-current');
    xfeltSlide = nextSlide;
    scheduleXfeltSlide(xfeltDissolve + xfeltHold);
  }, delay);
}

function syncXfeltPlayback() {
  xfeltPlayback.hidden = !motionPreference.matches || xfeltReadySlides.length < 2;
  xfeltPlayback.toggleAttribute('data-playing', !xfeltPaused && !xfeltPlayback.hidden);
  xfeltPlayback.setAttribute('aria-label', xfeltPaused ? 'Afspil billedvisningen' : 'Sæt billedvisningen på pause');
  scheduleXfeltSlide();
}

const xfeltObserver = new IntersectionObserver(async ([entry]) => {
  xfeltInView = entry.intersectionRatio >= 0.2;
  if (xfeltInView) {
    xfeltLoading ??= Promise.all(xfeltSlides.map(slide => slide.decode().then(() => slide, () => null)));
    xfeltReadySlides = (await xfeltLoading).filter(Boolean);
  }
  syncXfeltPlayback();
}, { threshold: 0.2 });

xfeltObserver.observe(xfeltSlideshow);
xfeltPlayback.addEventListener('click', () => {
  xfeltPaused = !xfeltPaused;
  syncXfeltPlayback();
});
motionPreference.addEventListener('change', syncXfeltPlayback);

const newsletterForm = document.querySelector('#newsletter-form');
const newsletterStatus = document.querySelector('#newsletter-status');

newsletterForm.addEventListener('submit', (event) => {
  event.preventDefault();
  newsletterStatus.textContent = 'Tilmelding er ikke tilgængelig endnu.';
});
