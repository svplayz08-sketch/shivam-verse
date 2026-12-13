/* ==========================================================================
   SHIVAM VERSE — Interactive Motion & Studio Experience Controller
   ========================================================================== */

document.documentElement.classList.remove('no-js');

(() => {
  'use strict';

  /* ------------------------------------------------------------------------
     1. PROJECT ARCHIVE DATA
     ------------------------------------------------------------------------ */
  const PROJECTS = {
    'shivan-verse-1': {
      title: 'SHIVAN VERSE 1',
      category: 'FEATURED CUT // SIGNATURE STUDIO EDIT',
      fileName: 'Shivan Verse 1.mp4',
      role: 'Lead Video Editor, Pacing & Sound Sync',
      format: 'MP4 Video Master',
      fileSize: '19.6 MB',
      videoSrc: 'assets/Shivan%20Verse%201.mp4',
      summary:
        'Signature studio edit loaded directly from your uploaded master file (Shivan Verse 1.mp4). Streamed in full resolution with native audio, scrubbable timeline, speed controls, and fullscreen playback.'
    },
    'shivam-verse-2': {
      title: 'SHIVAM VERSE 2',
      category: 'COMMERCIAL EDIT // COLOR & SOUND',
      fileName: 'Shivam Verse 2.mp4',
      role: 'Editor, Colorist & Sound Designer',
      format: 'MP4 Video Master',
      fileSize: '371.6 MB',
      videoSrc: 'assets/Shivam%20Verse%202.mp4',
      summary:
        'Full high-bitrate production cut loaded directly from your uploaded file (Shivam Verse 2.mp4). Built for cinema playback with crisp audio, adaptive aspect framing, and fullscreen viewing.'
    },
    'shivam-verse-3': {
      title: 'SHIVAM VERSE 3',
      category: 'CREATIVE CUT // VISUAL STORYTELLING',
      fileName: 'Shivam Verse 3.mp4',
      role: 'Director’s Timeline & Finishing',
      format: 'MP4 Video Master',
      fileSize: '140.4 MB',
      videoSrc: 'assets/Shivam%20Verse%203.mp4',
      summary:
        'Visual storytelling timeline streamed directly from your uploaded file (Shivam Verse 3.mp4), preserving original framing, audio mix, and color grade inside the studio theater modal.'
    }
  };

  /* ------------------------------------------------------------------------
     2. NAVBAR, ACTIVE LINKS & MOBILE DRAWER
     ------------------------------------------------------------------------ */
  const navbarWrap = document.getElementById('navbarWrap');
  const navLinks = Array.from(document.querySelectorAll('.nav-link'));
  const menuToggle = document.getElementById('menuToggle');
  const mobileDrawer = document.getElementById('mobileDrawer');
  const mobileLinks = Array.from(document.querySelectorAll('.mobile-nav-link, .mobile-cta'));

  const handleScrollNav = () => {
    if (!navbarWrap) return;
    navbarWrap.classList.toggle('scrolled', window.scrollY > 32);
  };

  window.addEventListener('scroll', handleScrollNav, { passive: true });
  handleScrollNav();

  const toggleMobileMenu = (forceState) => {
    const isOpen = typeof forceState === 'boolean' ? forceState : !mobileDrawer.classList.contains('open');
    mobileDrawer.classList.toggle('open', isOpen);
    menuToggle.classList.toggle('open', isOpen);
    menuToggle.setAttribute('aria-expanded', String(isOpen));
    mobileDrawer.setAttribute('aria-hidden', String(!isOpen));
    document.body.style.overflow = isOpen ? 'hidden' : '';
  };

  if (menuToggle && mobileDrawer) {
    menuToggle.addEventListener('click', () => toggleMobileMenu());
    mobileLinks.forEach((link) => {
      link.addEventListener('click', () => toggleMobileMenu(false));
    });
  }

  // Highlight active section in navbar
  const trackedSections = ['home', 'work', 'services', 'about', 'contact']
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  if ('IntersectionObserver' in window && trackedSections.length) {
    const navObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = entry.target.getAttribute('id');
          navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${id}`);
          });
        });
      },
      { rootMargin: '-42% 0px -48% 0px' }
    );
    trackedSections.forEach((sec) => navObserver.observe(sec));
  }

  /* ------------------------------------------------------------------------
     3. CUSTOM CURSOR & MAGNETIC BUTTONS (DESKTOP)
     ------------------------------------------------------------------------ */
  const customCursor = document.getElementById('customCursor');
  const cursorLabel = document.getElementById('cursorLabel');
  const supportsFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  if (supportsFinePointer && customCursor) {
    let cursorX = -100;
    let cursorY = -100;
    let targetX = -100;
    let targetY = -100;

    window.addEventListener(
      'mousemove',
      (e) => {
        targetX = e.clientX;
        targetY = e.clientY;
        customCursor.classList.add('visible');
      },
      { passive: true }
    );

    document.addEventListener('mouseleave', () => {
      customCursor.classList.remove('visible');
    });

    const animateCursor = () => {
      cursorX += (targetX - cursorX) * 0.22;
      cursorY += (targetY - cursorY) * 0.22;
      customCursor.style.left = `${cursorX}px`;
      customCursor.style.top = `${cursorY}px`;
      requestAnimationFrame(animateCursor);
    };
    requestAnimationFrame(animateCursor);

    document.querySelectorAll('[data-cursor]').forEach((el) => {
      el.addEventListener('mouseenter', () => {
        cursorLabel.textContent = el.getAttribute('data-cursor') || '';
        customCursor.classList.add('has-label');
      });
      el.addEventListener('mouseleave', () => {
        customCursor.classList.remove('has-label');
      });
    });

    // Subtle magnetic pull
    document.querySelectorAll('.magnetic').forEach((btn) => {
      btn.addEventListener('mousemove', (e) => {
        const rect = btn.getBoundingClientRect();
        const relX = (e.clientX - rect.left - rect.width / 2) * 0.18;
        const relY = (e.clientY - rect.top - rect.height / 2) * 0.18;
        btn.style.transform = `translate(${relX}px, ${relY}px)`;
      });
      btn.addEventListener('mouseleave', () => {
        btn.style.transform = '';
      });
    });
  }

  /* ------------------------------------------------------------------------
     4. HERO VOLUMETRIC LIGHT & CINEMA DUST CANVAS + TIMECODE
     ------------------------------------------------------------------------ */
  const heroCanvas = document.getElementById('heroCanvas');
  const heroTimecodeEl = document.getElementById('heroTimecode');

  if (heroCanvas) {
    const ctx = heroCanvas.getContext('2d');
    let width = 0;
    let height = 0;
    let mouseNormX = 0.5;
    let mouseNormY = 0.5;
    let t = 0;

    const particles = Array.from({ length: 48 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: Math.random() * 1.6 + 0.5,
      vx: (Math.random() - 0.5) * 0.00022,
      vy: -Math.random() * 0.00028 - 0.00008,
      alpha: Math.random() * 0.45 + 0.15
    }));

    const resizeHero = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = heroCanvas.clientWidth;
      height = heroCanvas.clientHeight;
      heroCanvas.width = Math.floor(width * dpr);
      heroCanvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    window.addEventListener('resize', resizeHero);
    resizeHero();

    window.addEventListener(
      'mousemove',
      (e) => {
        mouseNormX = e.clientX / Math.max(window.innerWidth, 1);
        mouseNormY = e.clientY / Math.max(window.innerHeight, 1);
      },
      { passive: true }
    );

    const drawHeroFrame = () => {
      t += 0.0065;
      ctx.clearRect(0, 0, width, height);

      // Subtle volumetric anamorphic light ribbons
      const ribbonCount = 3;
      for (let i = 0; i < ribbonCount; i++) {
        ctx.beginPath();
        const baseY = height * (0.36 + i * 0.14) + (mouseNormY - 0.5) * 28 * (i + 1);
        const amp = 48 + i * 22;

        for (let x = 0; x <= width; x += 24) {
          const wave =
            Math.sin(x * 0.0028 + t * (1 + i * 0.25) + i * 1.4) * amp +
            Math.cos(x * 0.0014 - t * 0.8 + mouseNormX * 2.2) * (amp * 0.55);
          const y = baseY + wave;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }

        const grad = ctx.createLinearGradient(0, baseY - 60, width, baseY + 60);
        grad.addColorStop(0, 'rgba(139, 92, 246, 0)');
        grad.addColorStop(0.35, i % 2 === 0 ? 'rgba(168, 85, 247, 0.14)' : 'rgba(59, 130, 246, 0.11)');
        grad.addColorStop(0.7, 'rgba(99, 102, 241, 0.12)');
        grad.addColorStop(1, 'rgba(59, 130, 246, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = 1.6 + i * 0.5;
        ctx.stroke();
      }

      // Drifting cinema dust particles
      for (const p of particles) {
        p.x += p.vx + (mouseNormX - 0.5) * 0.00012;
        p.y += p.vy;
        if (p.y < -0.02) p.y = 1.02;
        if (p.x < -0.02) p.x = 1.02;
        if (p.x > 1.02) p.x = -0.02;

        ctx.beginPath();
        ctx.arc(p.x * width, p.y * height, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(216, 180, 254, ${p.alpha})`;
        ctx.fill();
      }

      requestAnimationFrame(drawHeroFrame);
    };

    requestAnimationFrame(drawHeroFrame);
  }

  // Live 24fps Hero Timecode Ticker
  if (heroTimecodeEl) {
    let totalFrames = 0;
    setInterval(() => {
      totalFrames = (totalFrames + 1) % (24 * 3600);
      const frames = totalFrames % 24;
      const secs = Math.floor(totalFrames / 24) % 60;
      const mins = Math.floor(totalFrames / (24 * 60)) % 60;
      const hrs = Math.floor(totalFrames / (24 * 3600));
      const pad = (n) => String(n).padStart(2, '0');
      heroTimecodeEl.textContent = `${pad(hrs)}:${pad(mins)}:${pad(secs)}:${pad(frames)}`;
    }, 1000 / 24);
  }

  /* ------------------------------------------------------------------------
     5. WORK FILTERING, MP4 THUMBNAILS & MODAL VIDEO PLAYER
     ------------------------------------------------------------------------ */
  const filterBtns = Array.from(document.querySelectorAll('.filter-btn'));
  const projectCards = Array.from(document.querySelectorAll('.project-card'));

  const formatDurationShort = (secs) => {
    if (!Number.isFinite(secs) || secs <= 0) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  const formatResolutionTag = (w, h) => {
    const maxDim = Math.max(w || 0, h || 0);
    if (maxDim >= 3800) return '4K';
    if (maxDim >= 2500) return '2.5K';
    if (maxDim >= 1900) return '1080P';
    if (maxDim >= 1200) return '720P';
    return 'HD';
  };

  // Hydrate each uploaded MP4 card thumbnail, metadata badge, and hover preview
  projectCards.forEach((card) => {
    const thumbVideo = card.querySelector('.project-video-thumb');
    const metaBadge = card.querySelector('[data-meta-badge]');
    const key = card.getAttribute('data-project');
    if (!thumbVideo) return;

    thumbVideo.addEventListener('loadedmetadata', () => {
      const durText = formatDurationShort(thumbVideo.duration);
      const resTag = formatResolutionTag(thumbVideo.videoWidth, thumbVideo.videoHeight);
      if (metaBadge) {
        metaBadge.textContent = `${durText} // ${resTag} MP4`;
      }
      if (PROJECTS[key]) {
        PROJECTS[key].durationLabel = durText;
        PROJECTS[key].resolution = `${thumbVideo.videoWidth}x${thumbVideo.videoHeight}`;
      }
      // Seek slightly past black intro frames for a crisp video thumbnail
      if (Number.isFinite(thumbVideo.duration) && thumbVideo.duration > 1.2) {
        try {
          thumbVideo.currentTime = Math.min(1.5, thumbVideo.duration * 0.12);
        } catch {
          // Keep initial frame if seeking is blocked
        }
      }
    });

    card.addEventListener('mouseenter', () => {
      if (thumbVideo.readyState >= 2) {
        thumbVideo.play().catch(() => {});
      }
    });

    card.addEventListener('mouseleave', () => {
      thumbVideo.pause();
    });
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      const filter = btn.getAttribute('data-filter');
      filterBtns.forEach((b) => {
        const active = b === btn;
        b.classList.toggle('active', active);
        b.setAttribute('aria-selected', String(active));
      });

      projectCards.forEach((card) => {
        const cat = card.getAttribute('data-category');
        const show = filter === 'all' || cat === filter;
        card.classList.toggle('is-hidden', !show);
      });
    });
  });

  // Modal Video Player
  const projectModal = document.getElementById('projectModal');
  const modalBackdrop = document.getElementById('modalBackdrop');
  const modalClose = document.getElementById('modalClose');
  const modalVideo = document.getElementById('modalVideo');
  const modalVideoStage = document.getElementById('modalVideoStage');
  const modalTimecode = document.getElementById('modalTimecode');
  const modalCategory = document.getElementById('modalCategory');
  const modalTitle = document.getElementById('modalTitle');
  const modalSummary = document.getElementById('modalSummary');
  const modalClient = document.getElementById('modalClient');
  const modalRole = document.getElementById('modalRole');
  const modalDeliverables = document.getElementById('modalDeliverables');
  const modalTools = document.getElementById('modalTools');
  const modalPlayToggle = document.getElementById('modalPlayToggle');
  const modalSoundToggle = document.getElementById('modalSoundToggle');
  const modalSoundLabel = document.getElementById('modalSoundLabel');
  const modalDurationReadout = document.getElementById('modalDurationReadout');
  const modalFullscreenBtn = document.getElementById('modalFullscreenBtn');
  const speedBtns = Array.from(document.querySelectorAll('.speed-btn'));

  const syncSoundUI = () => {
    if (!modalVideo || !modalSoundToggle || !modalSoundLabel) return;
    const soundOn = !modalVideo.muted && modalVideo.volume > 0;
    modalSoundToggle.classList.toggle('active', soundOn);
    modalSoundLabel.textContent = soundOn ? 'Sound: ON' : 'Sound: OFF';
  };

  const syncDurationUI = () => {
    if (!modalVideo || !modalDurationReadout) return;
    const cur = formatDurationShort(modalVideo.currentTime || 0);
    const total = formatDurationShort(modalVideo.duration || 0);
    modalDurationReadout.textContent = `${cur} / ${total}`;
  };

  if (modalVideo) {
    modalVideo.addEventListener('timeupdate', syncDurationUI);
    modalVideo.addEventListener('loadedmetadata', () => {
      syncDurationUI();
      if (modalTimecode && modalVideo.videoWidth) {
        const resTag = formatResolutionTag(modalVideo.videoWidth, modalVideo.videoHeight);
        modalTimecode.textContent = `${resTag} (${modalVideo.videoWidth}x${modalVideo.videoHeight}) // MP4`;
      }
    });
    modalVideo.addEventListener('volumechange', syncSoundUI);
  }

  const openProjectModal = (key) => {
    const data = PROJECTS[key];
    if (!data || !projectModal || !modalVideo) return;

    modalTimecode.textContent = data.durationLabel ? `${data.durationLabel} // MP4 MASTER` : 'MP4 // STUDIO PLAYER';
    modalCategory.textContent = data.category;
    modalTitle.textContent = data.title;
    modalSummary.textContent = data.summary;
    modalClient.textContent = data.fileName;
    modalRole.textContent = data.role;
    modalDeliverables.textContent = data.resolution || data.format;
    modalTools.textContent = data.fileSize;

    modalVideo.src = data.videoSrc;
    modalVideo.muted = false;
    modalVideo.volume = 1;
    modalVideo.playbackRate = 1;
    speedBtns.forEach((b) => b.classList.toggle('active', b.getAttribute('data-speed') === '1'));
    syncSoundUI();
    syncDurationUI();

    projectModal.classList.add('open');
    projectModal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    modalVideo.play().catch(() => {
      // User can press play on native controls if browser blocks autoplay
    });
  };

  const closeProjectModal = () => {
    if (!projectModal) return;
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {});
    }
    if (modalVideo) {
      modalVideo.pause();
      modalVideo.removeAttribute('src');
      modalVideo.load();
    }
    projectModal.classList.remove('open');
    projectModal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  projectCards.forEach((card) => {
    card.addEventListener('click', () => {
      openProjectModal(card.getAttribute('data-project'));
    });
  });

  if (modalPlayToggle && modalVideo) {
    modalPlayToggle.addEventListener('click', () => {
      if (modalVideo.paused) modalVideo.play().catch(() => {});
      else modalVideo.pause();
    });
  }

  if (modalSoundToggle && modalVideo) {
    modalSoundToggle.addEventListener('click', () => {
      modalVideo.muted = !modalVideo.muted;
      if (!modalVideo.muted && modalVideo.volume === 0) modalVideo.volume = 1;
      syncSoundUI();
    });
  }

  speedBtns.forEach((btn) => {
    btn.addEventListener('click', () => {
      if (!modalVideo) return;
      const spd = parseFloat(btn.getAttribute('data-speed') || '1');
      modalVideo.playbackRate = spd;
      speedBtns.forEach((b) => b.classList.toggle('active', b === btn));
    });
  });

  const toggleModalFullscreen = () => {
    const targetEl = modalVideo || modalVideoStage;
    if (!targetEl) return;
    if (!document.fullscreenElement) {
      if (targetEl.requestFullscreen) {
        targetEl.requestFullscreen().catch(() => {});
      } else if (targetEl.webkitEnterFullscreen) {
        targetEl.webkitEnterFullscreen();
      }
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  if (modalFullscreenBtn) {
    modalFullscreenBtn.addEventListener('click', toggleModalFullscreen);
  }

  if (modalBackdrop) modalBackdrop.addEventListener('click', closeProjectModal);
  if (modalClose) modalClose.addEventListener('click', closeProjectModal);

  document.addEventListener('keydown', (e) => {
    if (!projectModal?.classList.contains('open')) return;
    if (e.key === 'Escape') {
      closeProjectModal();
    } else if (e.key === ' ' && document.activeElement !== modalVideo) {
      e.preventDefault();
      if (modalVideo.paused) modalVideo.play().catch(() => {});
      else modalVideo.pause();
    } else if (e.key.toLowerCase() === 'm') {
      modalVideo.muted = !modalVideo.muted;
      syncSoundUI();
    } else if (e.key.toLowerCase() === 'f') {
      toggleModalFullscreen();
    }
  });

  /* ------------------------------------------------------------------------
     7. SERVICE CARD SPOTLIGHT, SCROLL REVEALS, CLOCK & CONTACT FORM
     ------------------------------------------------------------------------ */
  document.querySelectorAll('.service-card').forEach((card) => {
    card.addEventListener('mousemove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mouse-x', `${e.clientX - rect.left}px`);
      card.style.setProperty('--mouse-y', `${e.clientY - rect.top}px`);
    });
  });

  // Scroll Reveal Observer
  const revealEls = Array.from(document.querySelectorAll('.reveal-up'));
  if ('IntersectionObserver' in window) {
    const revealObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('in-view');
            revealObs.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
    );
    revealEls.forEach((el) => revealObs.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in-view'));
  }

  // Subtle Metric Count-Up Animation
  const metricVals = Array.from(document.querySelectorAll('.metric-val[data-count]'));
  if ('IntersectionObserver' in window && metricVals.length) {
    const metricObs = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const el = entry.target;
          const target = parseInt(el.getAttribute('data-count') || '0', 10);
          const suffix = el.getAttribute('data-suffix') || '';
          const start = performance.now();
          const dur = 1100;

          const tick = (now) => {
            const p = Math.min(1, (now - start) / dur);
            const eased = 1 - Math.pow(1 - p, 3);
            el.textContent = `${Math.round(target * eased)}${suffix}`;
            if (p < 1) requestAnimationFrame(tick);
          };
          requestAnimationFrame(tick);
          metricObs.unobserve(el);
        });
      },
      { threshold: 0.4 }
    );
    metricVals.forEach((m) => metricObs.observe(m));
  }

  // Copy UPI ID Button
  const copyUpiBtn = document.getElementById('copyUpiBtn');
  const copyUpiText = document.getElementById('copyUpiText');
  const upiIdValue = document.getElementById('upiIdValue');
  if (copyUpiBtn && copyUpiText && upiIdValue) {
    copyUpiBtn.addEventListener('click', async () => {
      const upi = upiIdValue.textContent.trim();
      try {
        await navigator.clipboard.writeText(upi);
        copyUpiText.textContent = 'Copied!';
        setTimeout(() => {
          copyUpiText.textContent = 'Copy';
        }, 2000);
      } catch {
        copyUpiText.textContent = upi;
      }
    });
  }

  // Google OAuth Gate, Backend Token Verification & Verified Inquiry Submission
  const authGateCard = document.getElementById('authGateCard');
  const googleSignInBtn = document.getElementById('googleSignInBtn');
  const gsiButtonWrap = document.getElementById('gsiButtonWrap');
  const authFeedback = document.getElementById('authFeedback');
  const inquiryForm = document.getElementById('inquiryForm');
  const verifiedAvatar = document.getElementById('verifiedAvatar');
  const verifiedAvatarFallback = document.getElementById('verifiedAvatarFallback');
  const verifiedNameDisplay = document.getElementById('verifiedNameDisplay');
  const verifiedEmailDisplay = document.getElementById('verifiedEmailDisplay');
  const googleSignOutBtn = document.getElementById('googleSignOutBtn');
  const clientNameInput = document.getElementById('clientName');
  const clientEmailInput = document.getElementById('clientEmail');
  const projectBriefInput = document.getElementById('projectBrief');
  const submitBtn = document.getElementById('submitBtn');
  const submitBtnText = document.getElementById('submitBtnText');
  const formFeedback = document.getElementById('formFeedback');
  const scopePills = Array.from(document.querySelectorAll('.scope-pill'));

  let selectedScope = 'Commercial';
  let activeIdToken = null;
  let googleClientId = '';

  const TOKEN_STORAGE_KEY = 'shivam_verse_google_id_token';

  const setAuthMessage = (msg, isError = false) => {
    if (!authFeedback) return;
    authFeedback.classList.toggle('is-error', isError);
    authFeedback.textContent = msg;
  };

  const applyAuthenticatedState = (user, idToken) => {
    activeIdToken = idToken;
    try {
      sessionStorage.setItem(TOKEN_STORAGE_KEY, idToken);
    } catch {
      // Ignore storage errors in private mode
    }

    if (verifiedNameDisplay) verifiedNameDisplay.textContent = user.name;
    if (verifiedEmailDisplay) verifiedEmailDisplay.textContent = user.email;
    if (clientNameInput) clientNameInput.value = user.name;
    if (clientEmailInput) clientEmailInput.value = user.email;

    if (user.picture && verifiedAvatar && verifiedAvatarFallback) {
      verifiedAvatar.src = user.picture;
      verifiedAvatar.hidden = false;
      verifiedAvatarFallback.hidden = true;
    } else if (verifiedAvatar && verifiedAvatarFallback) {
      verifiedAvatar.hidden = true;
      verifiedAvatarFallback.hidden = false;
      verifiedAvatarFallback.textContent = (user.name || 'S').charAt(0).toUpperCase();
    }

    if (authGateCard) authGateCard.hidden = true;
    if (inquiryForm) inquiryForm.hidden = false;
    setAuthMessage('');
  };

  const clearAuthenticatedState = () => {
    activeIdToken = null;
    try {
      sessionStorage.removeItem(TOKEN_STORAGE_KEY);
    } catch {
      // Ignore
    }
    if (window.google?.accounts?.id) {
      window.google.accounts.id.disableAutoSelect();
    }
    if (clientNameInput) clientNameInput.value = '';
    if (clientEmailInput) clientEmailInput.value = '';
    if (projectBriefInput) projectBriefInput.value = '';
    if (formFeedback) {
      formFeedback.classList.remove('is-error');
      formFeedback.textContent = '';
    }
    if (inquiryForm) inquiryForm.hidden = true;
    if (authGateCard) authGateCard.hidden = false;
  };

  const verifyTokenWithBackend = async (idToken, silent = false) => {
    if (!silent) setAuthMessage('Verifying Google account...');
    try {
      const res = await fetch('/api/auth/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.verified) {
        throw new Error(data.error || 'Google authentication verification failed.');
      }
      applyAuthenticatedState(data, idToken);
    } catch (err) {
      clearAuthenticatedState();
      if (!silent) {
        setAuthMessage(err.message || 'Unable to verify Google token with server.', true);
      }
    }
  };

  const initGoogleOAuth = async () => {
    try {
      const cfgRes = await fetch('/api/auth-config');
      if (!cfgRes.ok) throw new Error('Backend server unavailable');
      const cfg = await cfgRes.json();
      googleClientId = cfg.googleClientId || '';

      if (cfg.videoOverrides) {
        Object.entries(cfg.videoOverrides).forEach(([projKey, url]) => {
          if (PROJECTS[projKey] && url) {
            PROJECTS[projKey].videoSrc = url;
            const thumb = document.querySelector(`.project-card[data-project="${projKey}"] .project-video-thumb`);
            if (thumb) thumb.src = url;
          }
        });
      }

      const savedToken = sessionStorage.getItem(TOKEN_STORAGE_KEY);
      if (savedToken && googleClientId) {
        await verifyTokenWithBackend(savedToken, true);
      }

      if (!googleClientId) {
        setAuthMessage(
          'Google OAuth setup required: add GOOGLE_CLIENT_ID to .env and restart server.py.'
        );
        return;
      }

      const mountGsi = () => {
        if (!window.google?.accounts?.id) return false;
        window.google.accounts.id.initialize({
          client_id: googleClientId,
          use_fedcm_for_prompt: true,
          callback: (response) => {
            if (response?.credential) {
              verifyTokenWithBackend(response.credential);
            }
          }
        });
        if (gsiButtonWrap) {
          gsiButtonWrap.innerHTML = '';
          window.google.accounts.id.renderButton(gsiButtonWrap, {
            theme: 'filled_black',
            size: 'large',
            shape: 'pill',
            text: 'continue_with',
            width: 300
          });
        }
        return true;
      };

      if (!mountGsi()) {
        let attempts = 0;
        const waitGsi = setInterval(() => {
          attempts += 1;
          if (mountGsi() || attempts > 30) clearInterval(waitGsi);
        }, 250);
      }
    } catch {
      setAuthMessage('Run server.py (port 5500) to enable Google authentication & email delivery.');
    }
  };

  if (googleSignInBtn) {
    googleSignInBtn.addEventListener('click', () => {
      if (!googleClientId) {
        setAuthMessage(
          'Google Sign-In is not configured on the server yet. Please contact the studio owner.',
          true
        );
        return;
      }
      if (window.google?.accounts?.id) {
        window.google.accounts.id.prompt((notification) => {
          const notDisplayed =
            typeof notification.isNotDisplayed === 'function' && notification.isNotDisplayed();
          const skipped =
            typeof notification.isSkippedMoment === 'function' && notification.isSkippedMoment();
          if (notDisplayed || skipped) {
            setAuthMessage('Please use the official Google Sign-In button right below to continue.');
          }
        });
      } else {
        setAuthMessage('Google Sign-In script is still loading. Please try again in a moment.', true);
      }
    });
  }

  if (googleSignOutBtn) {
    googleSignOutBtn.addEventListener('click', clearAuthenticatedState);
  }

  initGoogleOAuth();

  scopePills.forEach((pill) => {
    pill.addEventListener('click', () => {
      selectedScope = pill.getAttribute('data-scope') || 'Commercial';
      scopePills.forEach((p) => p.classList.toggle('active', p === pill));
    });
  });

  if (inquiryForm && formFeedback) {
    inquiryForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const brief = projectBriefInput?.value.trim() || '';

      if (!activeIdToken) {
        clearAuthenticatedState();
        setAuthMessage('Please sign in with Google before submitting an inquiry.', true);
        return;
      }

      if (brief.length < 10) {
        formFeedback.classList.add('is-error');
        formFeedback.textContent = 'Please enter at least 10 characters describing your project.';
        return;
      }

      if (submitBtn) submitBtn.disabled = true;
      if (submitBtnText) submitBtnText.textContent = 'Sending Verified Brief...';
      formFeedback.classList.remove('is-error');
      formFeedback.textContent = '';

      try {
        const res = await fetch('/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            idToken: activeIdToken,
            scope: selectedScope,
            description: brief
          })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          throw new Error(data.error || 'Unable to submit inquiry.');
        }

        formFeedback.classList.remove('is-error');
        formFeedback.textContent =
          data.message || 'Your verified inquiry has been sent to shivameditor325@gmail.com.';
        if (projectBriefInput) projectBriefInput.value = '';
      } catch (err) {
        formFeedback.classList.add('is-error');
        formFeedback.textContent = err.message || 'Submission failed. Please try again.';
      } finally {
        if (submitBtn) submitBtn.disabled = false;
        if (submitBtnText) submitBtnText.textContent = 'Send Project Brief';
      }
    });
  }

  // Live Studio Clock & Footer Year
  const studioClockEl = document.getElementById('studioClock');
  const footerYearEl = document.getElementById('footerYear');
  if (footerYearEl) footerYearEl.textContent = String(new Date().getFullYear());

  if (studioClockEl) {
    const updateClock = () => {
      const now = new Date();
      const istTime = new Intl.DateTimeFormat('en-GB', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false
      }).format(now);
      studioClockEl.textContent = `IST ${istTime}`;
    };
    updateClock();
    setInterval(updateClock, 1000);
  }
})();
