// Les prochaines photos seront ajoutées depuis le dossier images/galerie/.
const galleryItems = [];
const galleryVideos = [
  {
    id: 'tvwkt3dNKR0',
    title: 'Lat pulldown : le tirage vertical',
    label: 'Lat Pulldown',
    image: 'images/intro-short.webp'
  },
  {
    id: 'EfHJBN0Nmlw',
    title: 'Chest Press — Presse pectorale',
    label: 'Chest Press',
    image: 'images/chest-press.webp'
  }
];

let currentItems = [...galleryItems];
let lightboxIndex = 0;
let lightboxTrigger = null;
let lightboxInertSiblings = [];

function renderGallery(filter = 'all') {
  const grid = document.getElementById('gallery-grid');
  if (!grid) return;
  const filters = document.getElementById('gallery-filters');
  if (filters) filters.hidden = false;
  currentItems = filter === 'all' ? galleryItems : galleryItems.filter(i => i.category === filter);

  const showVideo = filter === 'all' || filter === 'coaching';

  if (currentItems.length === 0 && !showVideo) {
    grid.innerHTML = `
      <div class="gallery-empty" role="status">
        <p>Aucune photo dans cette catégorie pour le moment.</p>
      </div>
    `;
    return;
  }

  const videoCards = showVideo ? galleryVideos.map(video => `
    <button class="gallery-item gallery-video-card" type="button" data-video-id="${video.id}" aria-label="Lire la vidéo : ${video.label}">
      <img class="gallery-video-image" src="${video.image}" alt="" loading="lazy">
      <span class="gallery-video-placeholder"><span class="gallery-video-play">
        <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M8 5v14l11-7Z"/></svg>
      </span></span>
      <span class="gallery-item-overlay"><span class="gallery-item-caption">${video.title}</span></span>
    </button>
  `).join('') : '';
  grid.innerHTML = videoCards + currentItems.map((item, idx) => `
    <button class="gallery-item gallery-photo-card" type="button" data-photo-index="${idx}" aria-labelledby="gallery-photo-caption-${idx}" aria-haspopup="dialog" aria-controls="gallery-lightbox">
      <img src="${item.src}" alt="" loading="lazy">
      <span class="gallery-item-overlay">
        <span class="gallery-item-caption" id="gallery-photo-caption-${idx}">${item.caption}</span>
      </span>
    </button>
  `).join('');
}

function openLightbox(idx, trigger = document.activeElement) {
  if (!currentItems[idx]) return;
  lightboxIndex = idx;
  const lb = document.getElementById('gallery-lightbox');
  if (!lb) return;
  lightboxTrigger = trigger;
  renderLightboxMedia();
  lb.classList.add('active');
  lb.setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  lightboxInertSiblings = Array.from(document.body.children).filter(element => (
    element !== lb && element.tagName !== 'SCRIPT' && !element.inert
  ));
  lightboxInertSiblings.forEach(element => { element.inert = true; });
  document.getElementById('lightbox-close')?.focus({ preventScroll: true });
}

function closeLightbox() {
  const lb = document.getElementById('gallery-lightbox');
  if (!lb) return;
  lb.classList.remove('active');
  lb.setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  lightboxInertSiblings.forEach(element => { element.inert = false; });
  lightboxInertSiblings = [];
  const returnTarget = [lightboxTrigger, document.querySelector('.gallery-filter.active')].find(element => (
    element instanceof HTMLElement && element.isConnected && !element.disabled
    && !element.closest('[hidden], [inert]') && element.getClientRects().length
    && getComputedStyle(element).visibility === 'visible'
  ));
  returnTarget?.focus({ preventScroll: true });
  lightboxTrigger = null;
}

function lightboxNav(dir) {
  if (currentItems.length === 0) return;
  lightboxIndex = (lightboxIndex + dir + currentItems.length) % currentItems.length;
  renderLightboxMedia();
}

function renderLightboxMedia() {
  const item = currentItems[lightboxIndex];
  const media = document.getElementById('lightbox-media');
  const caption = document.getElementById('lightbox-caption');
  if (!media || !item) return;
  media.innerHTML = `<img src="${item.src}" alt="${item.caption}">`;
  if (caption) caption.textContent = item.caption;
}

document.getElementById('gallery-grid')?.addEventListener('click', event => {
  const button = event.target.closest('.gallery-photo-card');
  if (button) openLightbox(Number(button.dataset.photoIndex), button);
});

document.querySelectorAll('.gallery-filter').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.gallery-filter').forEach(b => {
      b.classList.remove('active');
      b.setAttribute('aria-pressed', 'false');
    });
    this.classList.add('active');
    this.setAttribute('aria-pressed', 'true');
    renderGallery(this.dataset.filter);
  });
});

document.addEventListener('keydown', e => {
  const lb = document.getElementById('gallery-lightbox');
  if (!lb?.classList.contains('active')) return;
  if (e.key === 'ArrowLeft') lightboxNav(-1);
  if (e.key === 'ArrowRight') lightboxNav(1);
  if (e.key === 'Escape') { e.preventDefault(); closeLightbox(); return; }
  if (e.key === 'Tab') {
    const buttons = Array.from(lb.querySelectorAll('button'));
    if (e.shiftKey && document.activeElement === buttons[0]) {
      e.preventDefault(); buttons[buttons.length - 1].focus();
    } else if (!e.shiftKey && document.activeElement === buttons[buttons.length - 1]) {
      e.preventDefault(); buttons[0].focus();
    }
  }
});

document.getElementById('gallery-lightbox')?.addEventListener('click', function(e) {
  if (e.target === this) closeLightbox();
});

// Expose handlers used by inline onclick attributes (classic script globals).
Object.assign(window, { renderGallery, openLightbox, closeLightbox, lightboxNav });

document.addEventListener('DOMContentLoaded', () => renderGallery());


// Lecteur autonome des Shorts de la galerie.
(() => {
  const lightbox = document.getElementById('gallery-video-lightbox');
  const closeButton = document.getElementById('gallery-video-close');
  const player = document.getElementById('gallery-video-player');
  const title = document.getElementById('gallery-video-title');
  const youtubeLink = lightbox.querySelector('.gallery-video-link');
  let trigger = null;
  let inertSiblings = [];

  document.getElementById('gallery-grid')?.addEventListener('click', event => {
    const button = event.target.closest('.gallery-video-card');
    if (!button) return;
    const video = galleryVideos.find(item => item.id === button.dataset.videoId);
    if (!video) return;
    trigger = button;
    title.textContent = video.title;
    youtubeLink.href = `https://www.youtube.com/shorts/${video.id}`;
    const iframe = document.createElement('iframe');
    iframe.src = `https://www.youtube-nocookie.com/embed/${video.id}?autoplay=1&rel=0`;
    iframe.title = video.title;
    iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share';
    iframe.referrerPolicy = 'strict-origin-when-cross-origin';
    iframe.allowFullscreen = true;
    player.replaceChildren(iframe);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.classList.add('video-thumb-open');
    inertSiblings = Array.from(document.body.children).filter(el => el !== lightbox && el.tagName !== 'SCRIPT' && !el.inert);
    inertSiblings.forEach(el => { el.inert = true; });
    closeButton.focus({ preventScroll: true });
  });

  function closeVideo() {
    if (!lightbox.classList.contains('is-open')) return;
    player.replaceChildren();
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.classList.remove('video-thumb-open');
    inertSiblings.forEach(el => { el.inert = false; });
    inertSiblings = [];
    trigger?.focus();
    trigger = null;
  }
  closeButton.addEventListener('click', closeVideo);
  lightbox.addEventListener('click', event => { if (event.target === lightbox) closeVideo(); });
  document.addEventListener('keydown', event => {
    if (!lightbox.classList.contains('is-open')) return;
    if (event.key === 'Escape') { event.preventDefault(); closeVideo(); return; }
    if (event.key !== 'Tab') return;
    const focusable = Array.from(lightbox.querySelectorAll('button, iframe, a[href]'));
    if (event.shiftKey && document.activeElement === focusable[0]) {
      event.preventDefault(); focusable[focusable.length - 1].focus();
    } else if (!event.shiftKey && document.activeElement === focusable[focusable.length - 1]) {
      event.preventDefault(); focusable[0].focus();
    }
  });
  document.addEventListener('focusin', event => {
    if (lightbox.classList.contains('is-open') && !lightbox.contains(event.target)) closeButton.focus();
  });
})();
