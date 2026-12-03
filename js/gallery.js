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
        <h3>Les photos arrivent bientôt.</h3>
        <p>De nouvelles images seront ajoutées prochainement.</p>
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
    <div class="gallery-item" onclick="openLightbox(${idx})">
      <img src="${item.src}" alt="${item.caption}" loading="lazy">
      <div class="gallery-item-overlay">
        <span class="gallery-item-caption">${item.caption}</span>
      </div>
    </div>
  `).join('');

  document.querySelectorAll('.gallery-item').forEach(item => {
    item.addEventListener('mousemove', function(e) {
      const rect = this.getBoundingClientRect();
      const x = ((e.clientX - rect.left) / rect.width) * 100;
      const y = ((e.clientY - rect.top) / rect.height) * 100;
      this.style.setProperty('--x', x + '%');
      this.style.setProperty('--y', y + '%');
    });
  });
}

function openLightbox(idx) {
  lightboxIndex = idx;
  const lb = document.getElementById('gallery-lightbox');
  if (!lb) return;
  lb.classList.add('active');
  document.body.style.overflow = 'hidden';
  renderLightboxMedia();
}

function closeLightbox() {
  const lb = document.getElementById('gallery-lightbox');
  if (!lb) return;
  lb.classList.remove('active');
  document.body.style.overflow = '';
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

document.querySelectorAll('.gallery-filter').forEach(btn => {
  btn.addEventListener('click', function() {
    document.querySelectorAll('.gallery-filter').forEach(b => b.classList.remove('active'));
    this.classList.add('active');
    renderGallery(this.dataset.filter);
  });
});

document.addEventListener('keydown', e => {
  const lb = document.getElementById('gallery-lightbox');
  if (!lb?.classList.contains('active')) return;
  if (e.key === 'ArrowLeft') lightboxNav(-1);
  if (e.key === 'ArrowRight') lightboxNav(1);
  if (e.key === 'Escape') closeLightbox();
});

document.getElementById('gallery-lightbox')?.addEventListener('click', function(e) {
  if (e.target === this) closeLightbox();
});

// Expose handlers used by inline onclick attributes (classic script globals).
Object.assign(window, { renderGallery, openLightbox, closeLightbox, lightboxNav });

document.addEventListener('DOMContentLoaded', () => renderGallery());


// Lecteur autonome, suivant le comportement du lecteur d'accueil.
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
