(() => {
  const BASE_W = 1440;
  const BASE_H = 810;
  const NAV_H = 54;

  const canvas = document.getElementById('canvas');
  const slides = [...document.querySelectorAll('.slide')];
  const counter = document.getElementById('counter');
  const bar = document.getElementById('progressBar');
  const notesPanel = document.getElementById('notesPanel');
  const notesText = document.getElementById('notesText');
  const slideSelect = document.getElementById('slideSelect');
  const lightbox = document.getElementById('lightbox');
  const lightboxImg = document.getElementById('lightboxImg');

  let idx = 0;

  // Poblar selector de diapositivas con número y título
  slides.forEach((s, i) => {
    const titleEl = s.querySelector('h2') || s.querySelector('h1');
    const rawTitle = titleEl ? titleEl.textContent.trim() : `Diapositiva ${i + 1}`;
    const shortTitle = rawTitle.length > 34 ? `${rawTitle.slice(0, 33)}…` : rawTitle;
    const opt = document.createElement('option');
    opt.value = String(i);
    opt.textContent = `${i + 1}. ${shortTitle}`;
    slideSelect.appendChild(opt);
  });

  slideSelect.addEventListener('change', (e) => {
    show(Number(e.target.value));
    e.target.blur();
  });

  function fit() {
    const availW = window.innerWidth - 28;
    const availH = window.innerHeight - NAV_H - 24;
    const scale = Math.min(availW / BASE_W, availH / BASE_H, 1.35);
    canvas.style.transform = `scale(${scale})`;
  }

  function show(n) {
    idx = Math.max(0, Math.min(slides.length - 1, n));
    slides.forEach((s, i) => s.classList.toggle('active', i === idx));
    counter.textContent = `${idx + 1} / ${slides.length}`;
    slideSelect.value = String(idx);
    bar.style.width = `${((idx + 1) / slides.length) * 100}%`;
    notesText.textContent = slides[idx].dataset.notes || 'Sin notas en esta diapositiva.';
  }

  const btnFull = document.getElementById('btnFull');
  const canFullscreen = Boolean(
    document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen
  );
  if (!canFullscreen) btnFull.style.display = 'none';

  function syncFullscreenBtn() {
    const isFs = Boolean(document.fullscreenElement || document.webkitFullscreenElement);
    btnFull.textContent = isFs ? 'Minimizar (F)' : 'Pantalla completa (F)';
    btnFull.title = isFs ? 'Salir de pantalla completa (F / Esc)' : 'Pantalla completa (F)';
    fit();
  }

  document.addEventListener('fullscreenchange', syncFullscreenBtn);
  document.addEventListener('webkitfullscreenchange', syncFullscreenBtn);

  function toggleFullscreen() {
    try {
      const fsEl = document.fullscreenElement || document.webkitFullscreenElement;
      if (!fsEl) {
        const req =
          document.documentElement.requestFullscreen ||
          document.documentElement.webkitRequestFullscreen;
        if (req) req.call(document.documentElement);
      } else {
        const exit = document.exitFullscreen || document.webkitExitFullscreen;
        if (exit) exit.call(document);
      }
    } catch {
      // Ignora si el navegador o dispositivo bloquea pantalla completa
    }
  }

  document.getElementById('btnPrev').onclick = () => show(idx - 1);
  document.getElementById('btnNext').onclick = () => show(idx + 1);
  document.getElementById('btnNotes').onclick = () => notesPanel.classList.toggle('open');
  btnFull.onclick = toggleFullscreen;

  // Navegación táctil (swipe) para celulares y tablets
  let touchStartX = 0;
  let touchStartY = 0;
  document.addEventListener(
    'touchstart',
    (e) => {
      if (e.touches.length !== 1) return;
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    },
    { passive: true }
  );
  document.addEventListener(
    'touchend',
    (e) => {
      if (lightbox.classList.contains('open') || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) {
        if (dx < 0) show(idx + 1);
        else show(idx - 1);
      }
    },
    { passive: true }
  );

  // Zoom en imágenes al hacer clic en la imagen o en el botón de expandir
  function openZoom(img) {
    lightboxImg.src = img.src;
    lightboxImg.alt = img.alt;
    lightbox.classList.add('open');
  }
  document.querySelectorAll('.fig-card').forEach((card) => {
    const img = card.querySelector('img');
    const btn = card.querySelector('.zoom-btn');
    if (img) img.addEventListener('click', () => openZoom(img));
    if (img && btn) btn.addEventListener('click', () => openZoom(img));
  });
  lightbox.addEventListener('click', () => lightbox.classList.remove('open'));

  document.addEventListener('keydown', (e) => {
    if (lightbox.classList.contains('open')) {
      if (e.key === 'Escape') lightbox.classList.remove('open');
      return;
    }
    if (e.key === 'ArrowRight' || e.key === ' ' || e.key === 'PageDown') {
      e.preventDefault();
      show(idx + 1);
    } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
      e.preventDefault();
      show(idx - 1);
    } else if (e.key === 'Home') {
      show(0);
    } else if (e.key === 'End') {
      show(slides.length - 1);
    } else if (e.key.toLowerCase() === 'n') {
      notesPanel.classList.toggle('open');
    } else if (e.key.toLowerCase() === 'f') {
      toggleFullscreen();
    }
  });

  window.addEventListener('resize', fit);
  fit();
  show(0);
})();
