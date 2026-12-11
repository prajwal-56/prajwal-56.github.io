/**
 * diagrams.js — Site-wide drafting-table canvas, progressive looping math/mechanical
 * SVG plates across all modes, edge telemetry, and Ctrl+K command palette.
 */
(function () {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const isTouch = window.matchMedia('(pointer: coarse)').matches;
  const SVG_NS = 'http://www.w3.org/2000/svg';

  function svgEl(tag, attrs) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) {
      el.setAttribute(k, v);
    }
    return el;
  }

  // --- 0. Global Atmospheric & Edge Chrome ---
  let canvas = document.getElementById('drafting-bg');
  if (!canvas) {
    canvas = document.createElement('canvas');
    canvas.id = 'drafting-bg';
    canvas.setAttribute('aria-hidden', 'true');
    document.body.prepend(canvas);
  }

  if (!document.querySelector('.grain-overlay')) {
    const grain = document.createElement('div');
    grain.className = 'grain-overlay';
    grain.setAttribute('aria-hidden', 'true');
    document.body.prepend(grain);
  }

  let progressBar = document.getElementById('scroll-progress');
  if (!progressBar) {
    progressBar = document.createElement('div');
    progressBar.id = 'scroll-progress';
    progressBar.setAttribute('aria-hidden', 'true');
    document.body.prepend(progressBar);
  }

  // Left-margin vernier ruler
  const vernier = document.createElement('div');
  vernier.className = 'vernier-ruler';
  vernier.setAttribute('aria-hidden', 'true');
  const vernierTrack = document.createElement('div');
  vernierTrack.className = 'vernier-track';
  for (let i = 0; i < 64; i++) {
    const tick = document.createElement('span');
    tick.className = i % 5 === 0 ? 'vernier-tick major' : 'vernier-tick';
    vernierTrack.appendChild(tick);
  }
  vernier.appendChild(vernierTrack);
  document.body.appendChild(vernier);

  // Corner registration HUDs
  const hudBottomLeft = document.createElement('div');
  hudBottomLeft.className = 'corner-hud corner-bl';
  hudBottomLeft.setAttribute('aria-hidden', 'true');
  hudBottomLeft.innerHTML = `<span class="hud-cross">+</span> <span id="hud-uptime">T+00:00</span>`;
  document.body.appendChild(hudBottomLeft);

  const hudTopRight = document.createElement('div');
  hudTopRight.className = 'corner-hud corner-tr';
  hudTopRight.setAttribute('aria-hidden', 'true');
  hudTopRight.innerHTML = `<span id="telemetry-coords">X:0000  Y:0000</span><span id="telemetry-angle">θ:000.0°</span>`;
  document.body.appendChild(hudTopRight);

  const hudBottomRight = document.createElement('button');
  hudBottomRight.type = 'button';
  hudBottomRight.className = 'corner-hud corner-br cmd-trigger';
  hudBottomRight.title = 'Open command palette (Ctrl+K or /)';
  hudBottomRight.innerHTML = `<span>${isTouch ? 'MENU' : 'CTLR + K'}</span>`;
  document.body.appendChild(hudBottomRight);

  const startTime = Date.now();
  setInterval(() => {
    const secs = Math.floor((Date.now() - startTime) / 1000);
    const mm = String(Math.floor(secs / 60)).padStart(2, '0');
    const ss = String(secs % 60).padStart(2, '0');
    const el = document.getElementById('hud-uptime');
    if (el) el.textContent = `T+${mm}:${ss}`;
  }, 1000);

  function updateScrollUI() {
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const pct = docHeight > 0 ? (window.scrollY / docHeight) * 100 : 0;
    progressBar.style.width = pct.toFixed(2) + '%';
    vernierTrack.style.transform = `translateY(${(-window.scrollY * 0.25) % 120}px)`;
  }
  window.addEventListener('scroll', updateScrollUI, { passive: true });
  updateScrollUI();

  // --- 1. Monochrome Magnetic Drafting Dot-Matrix & Crosshair Canvas ---
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let mouseX = -1000;
  let mouseY = -1000;
  let rafId = null;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function getThemeColors() {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    return {
      dot: isLight ? [15, 15, 15] : [225, 225, 225],
      accent: isLight ? [10, 10, 10] : [255, 255, 255],
      baseAlpha: isLight ? 0.08 : 0.065,
      cross: isLight ? 'rgba(10, 10, 10, 0.14)' : 'rgba(255, 255, 255, 0.14)',
      ring: isLight ? 'rgba(10, 10, 10, 0.08)' : 'rgba(255, 255, 255, 0.07)',
    };
  }

  function drawCanvas() {
    ctx.clearRect(0, 0, width, height);
    const colors = getThemeColors();
    const spacing = 44;
    const radius = 150;

    for (let x = spacing / 2; x < width; x += spacing) {
      for (let y = spacing / 2; y < height; y += spacing) {
        let alpha = colors.baseAlpha;
        let size = 1;
        let rgb = colors.dot;

        if (mouseX > 0 && mouseY > 0 && !isTouch && !prefersReducedMotion) {
          const dist = Math.hypot(x - mouseX, y - mouseY);
          if (dist < radius) {
            const factor = 1 - dist / radius;
            alpha += factor * 0.28;
            size = 1 + factor * 1.15;
            if (factor > 0.45) rgb = colors.accent;
          }
        }

        ctx.fillStyle = `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha.toFixed(3)})`;
        ctx.fillRect(x - size / 2, y - size / 2, size, size);
      }
    }

    if (mouseX > 0 && mouseY > 0 && !prefersReducedMotion && !isTouch) {
      ctx.strokeStyle = colors.cross;
      ctx.lineWidth = 0.75;
      ctx.setLineDash([3, 5]);

      ctx.beginPath();
      ctx.moveTo(mouseX, 0);
      ctx.lineTo(mouseX, height);
      ctx.moveTo(0, mouseY);
      ctx.lineTo(width, mouseY);
      ctx.stroke();

      ctx.setLineDash([]);
      ctx.strokeStyle = colors.ring;
      ctx.beginPath();
      ctx.arc(mouseX, mouseY, 22, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  function scheduleDraw() {
    if (rafId) cancelAnimationFrame(rafId);
    rafId = requestAnimationFrame(drawCanvas);
  }

  window.addEventListener('resize', () => {
    resize();
    scheduleDraw();
  });

  window.addEventListener('mousemove', (e) => {
    mouseX = e.clientX;
    mouseY = e.clientY;
    scheduleDraw();
  }, { passive: true });

  window.addEventListener('mouseleave', () => {
    mouseX = -1000;
    mouseY = -1000;
    scheduleDraw();
  });

  new MutationObserver(scheduleDraw).observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['data-theme'],
  });

  resize();
  drawCanvas();

  // --- 2. Tactile Custom Cursor Ring ---
  if (!prefersReducedMotion && !isTouch) {
    const cursorRing = document.createElement('div');
    cursorRing.className = 'cursor-ring';
    cursorRing.setAttribute('aria-hidden', 'true');
    document.body.appendChild(cursorRing);

    let ringX = -100;
    let ringY = -100;
    let targetRingX = -100;
    let targetRingY = -100;

    window.addEventListener('mousemove', (e) => {
      targetRingX = e.clientX;
      targetRingY = e.clientY;
      cursorRing.style.opacity = '1';
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
      cursorRing.style.opacity = '0';
    });

    document.addEventListener('mouseover', (e) => {
      if (e.target.closest('a, button, .hero-plate-wrap, .tag')) {
        cursorRing.classList.add('cursor-hover');
      } else {
        cursorRing.classList.remove('cursor-hover');
      }
    });

    function animateCursor() {
      ringX += (targetRingX - ringX) * 0.16;
      ringY += (targetRingY - ringY) * 0.16;
      cursorRing.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) translate(-50%, -50%)`;
      requestAnimationFrame(animateCursor);
    }
    requestAnimationFrame(animateCursor);
  }

  // --- 3. Auto-Inject Right-Clinging Mathematical & Mechanical Plate Across All Pages ---
  const PLATE_LABELS = [
    'PLATE 01 · SPIRAL',
    'PLATE 02 · EPICYCLOID',
    'PLATE 03 · GF(2⁴)',
    'PLATE 04 · HARMONIC',
  ];

  let plateWrap = document.querySelector('.hero-plate-wrap');
  if (!plateWrap) {
    plateWrap = document.createElement('div');
    plateWrap.className = 'hero-plate-wrap';
    plateWrap.title = 'Click to cycle plate';
    plateWrap.innerHTML = `
      <svg id="hero-plate" class="hero-plate" viewBox="0 0 600 600" fill="none" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <radialGradient id="plateGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stop-color="currentColor" stop-opacity="0.1"/>
            <stop offset="100%" stop-color="currentColor" stop-opacity="0"/>
          </radialGradient>
        </defs>
        <g class="plate-spin-slow">
          <circle cx="320" cy="300" r="275" stroke="currentColor" stroke-width="0.55" stroke-dasharray="1 7" opacity="0.32"/>
          <circle cx="320" cy="300" r="260" stroke="currentColor" stroke-width="0.65" stroke-dasharray="4 8" opacity="0.38"/>
          <circle cx="320" cy="300" r="210" stroke="currentColor" stroke-width="0.75" opacity="0.22"/>
          <circle cx="320" cy="300" r="145" stroke="currentColor" stroke-width="0.6" stroke-dasharray="2 6" opacity="0.28"/>
          <line x1="320" y1="20" x2="320" y2="46" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>
          <line x1="320" y1="554" x2="320" y2="580" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>
          <line x1="40" y1="300" x2="66" y2="300" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>
          <line x1="574" y1="300" x2="600" y2="300" stroke="currentColor" stroke-width="0.8" opacity="0.55"/>
        </g>
        <g class="plate-spin-reverse" opacity="0.24">
          <circle cx="320" cy="300" r="236" stroke="currentColor" stroke-width="0.6" stroke-dasharray="14 6 2 6"/>
          <circle cx="320" cy="300" r="88" stroke="currentColor" stroke-width="0.55" stroke-dasharray="3 5"/>
        </g>
        <g class="plate-layer plate-layer-0">
          <circle cx="320" cy="300" r="160" fill="url(#plateGlow)" opacity="0.55"/>
          <g id="spiral-zoom-group"></g>
          <g opacity="0.55">
            <line x1="306" y1="300" x2="334" y2="300" stroke="currentColor" stroke-width="0.75"/>
            <line x1="320" y1="286" x2="320" y2="314" stroke="currentColor" stroke-width="0.75"/>
            <circle cx="320" cy="300" r="2.2" fill="currentColor"/>
          </g>
        </g>
        <g class="plate-layer plate-layer-1"><g id="gear-group"></g></g>
        <g class="plate-layer plate-layer-2"><g id="galois-group"></g></g>
        <g class="plate-layer plate-layer-3"><g id="orbital-group"></g></g>
        <g id="plate-nib" opacity="0">
          <circle id="plate-nib-dot" cx="320" cy="300" r="2.5" fill="currentColor"/>
          <circle id="plate-nib-ring" cx="320" cy="300" r="8" stroke="currentColor" stroke-width="0.65" opacity="0.5"/>
        </g>
        <g id="plate-cursor-vector" opacity="0.42">
          <line id="vector-line" x1="320" y1="300" x2="320" y2="300" stroke="currentColor" stroke-width="0.65" stroke-dasharray="2 3"/>
          <circle id="vector-tip" cx="320" cy="300" r="2.2" stroke="currentColor" stroke-width="0.8" fill="none"/>
        </g>
      </svg>
      <div id="plate-caption" class="plate-caption"></div>
    `;
    document.body.prepend(plateWrap);
  }

  const plateSvg = document.getElementById('hero-plate');

  // --- 3a. Progressive Full-Page Plate Builders ---
  // Each plate registers a controller with { container, primaryPath, totalLen, auxEls, drawDur, mapProgress, onReset }
  const plates = [];
  const PHI = (1 + Math.sqrt(5)) / 2;
  const SPIRAL_A = -(PHI * PHI) / (PHI * PHI + 1);
  const SPIRAL_B = PHI * SPIRAL_A;

  function rotatePoint(x, y, k, scale, ox, oy) {
    const rad = (k * Math.PI) / 2;
    const cos = Math.cos(rad);
    const sin = Math.sin(rad);
    return [ox + (x * cos - y * sin) * scale, oy + (x * sin + y * cos) * scale];
  }

  // PLATE 01: Full-Page Conformal Golden Ratio Spiral
  function buildSpiralPlate() {
    const g = document.getElementById('spiral-zoom-group');
    if (!g) return;
    g.innerHTML = '';

    const MIN_K = -7, MAX_K = 9, K_COUNT = MAX_K - MIN_K + 1;
    const L0 = 20, ox = 320, oy = 300;
    const boxes = [];
    let d = '';

    for (let k = MIN_K; k <= MAX_K; k++) {
      const s = L0 * Math.pow(PHI, k);
      const cell = svgEl('g', {
        transform: `translate(${ox}, ${oy}) rotate(${k * 90}) scale(${s.toFixed(6)})`,
        opacity: '0',
      });
      cell.appendChild(svgEl('rect', {
        x: SPIRAL_A.toFixed(5), y: SPIRAL_B.toFixed(5), width: '1', height: '1',
        stroke: 'currentColor', 'stroke-width': '0.55', 'vector-effect': 'non-scaling-stroke', opacity: '0.26',
      }));
      g.appendChild(cell);
      boxes.push(cell);

      const pStart = rotatePoint(SPIRAL_A, SPIRAL_B + 1, k, s, ox, oy);
      const pEnd = rotatePoint(SPIRAL_A + 1, SPIRAL_B, k, s, ox, oy);
      if (k === MIN_K) d += `M ${pStart[0].toFixed(2)} ${pStart[1].toFixed(2)} `;
      d += `A ${s.toFixed(2)} ${s.toFixed(2)} 0 0 1 ${pEnd[0].toFixed(2)} ${pEnd[1].toFixed(2)} `;
    }

    const path = svgEl('path', { d, stroke: 'currentColor', 'stroke-width': '1.2', 'stroke-linecap': 'round', opacity: '0.84' });
    g.appendChild(path);
    const totalLen = path.getTotalLength();
    path.style.strokeDasharray = `${totalLen}`;
    path.style.strokeDashoffset = `${totalLen}`;

    const expDenom = Math.pow(PHI, K_COUNT) - 1;
    plates[0] = {
      container: g,
      primaryPath: path,
      totalLen,
      auxEls: boxes,
      drawDur: 13.5,
      mapProgress: (t) => (Math.pow(PHI, K_COUNT * t) - 1) / expDenom,
    };
  }

  // PLATE 02: Full-Page Expanding Epicycloid & Mechanical Gear
  function buildGearPlate() {
    const g = document.getElementById('gear-group');
    if (!g) return;
    g.innerHTML = '';

    const cx = 320, cy = 300, aux = [];
    const teeth = 24, rOuter = 176, rInner = 156;
    let gd = '';
    for (let i = 0; i < teeth; i++) {
      const a0 = (i / teeth) * Math.PI * 2;
      const a1 = ((i + 0.22) / teeth) * Math.PI * 2;
      const a2 = ((i + 0.5) / teeth) * Math.PI * 2;
      const a3 = ((i + 0.72) / teeth) * Math.PI * 2;
      const p0 = [cx + Math.cos(a0) * rInner, cy + Math.sin(a0) * rInner];
      const p1 = [cx + Math.cos(a1) * rOuter, cy + Math.sin(a1) * rOuter];
      const p2 = [cx + Math.cos(a2) * rOuter, cy + Math.sin(a2) * rOuter];
      const p3 = [cx + Math.cos(a3) * rInner, cy + Math.sin(a3) * rInner];
      gd += (i === 0 ? 'M ' : 'L ') + `${p0[0].toFixed(1)} ${p0[1].toFixed(1)} `;
      gd += `L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)} L ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} L ${p3[0].toFixed(1)} ${p3[1].toFixed(1)} `;
    }
    const gearPath = svgEl('path', { d: gd + 'Z', stroke: 'currentColor', 'stroke-width': '0.9', class: 'plate-spin-gear', opacity: '0' });
    g.appendChild(gearPath);
    aux.push(gearPath);

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const spoke = svgEl('line', {
        x1: (cx + Math.cos(a) * 44).toFixed(1), y1: (cy + Math.sin(a) * 44).toFixed(1),
        x2: (cx + Math.cos(a) * 560).toFixed(1), y2: (cy + Math.sin(a) * 560).toFixed(1),
        stroke: 'currentColor', 'stroke-width': '0.45', 'stroke-dasharray': '2 6', opacity: '0',
      });
      g.appendChild(spoke);
      aux.push(spoke);
    }

    // Sweeping growing hypotrochoid/epicycloid rosette expanding well outside the plate
    let epi = '';
    const steps = 640;
    const turns = 7;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * Math.PI * 2 * turns;
      const grow = 0.25 + (i / steps) * 1.45;
      const x = cx + grow * (170 * Math.cos(t) + 115 * Math.cos((7 / 5) * t));
      const y = cy + grow * (170 * Math.sin(t) - 115 * Math.sin((7 / 5) * t));
      epi += (i === 0 ? 'M ' : 'L ') + `${x.toFixed(1)} ${y.toFixed(1)} `;
    }
    const path = svgEl('path', { d: epi, stroke: 'currentColor', 'stroke-width': '1.05', 'stroke-linecap': 'round', opacity: '0.84' });
    g.appendChild(path);

    const totalLen = path.getTotalLength();
    path.style.strokeDasharray = `${totalLen}`;
    path.style.strokeDashoffset = `${totalLen}`;

    plates[1] = {
      container: g,
      primaryPath: path,
      totalLen,
      auxEls: aux,
      drawDur: 13.0,
      mapProgress: (t) => t,
    };
  }

  // PLATE 03: Sequential Galois Field GF(2^4) Web & Expansion Lattice
  function buildGaloisPlate() {
    const g = document.getElementById('galois-group');
    if (!g) return;
    g.innerHTML = '';

    const cx = 320, cy = 300, nodes = [], aux = [];
    const rings = [96, 185, 340, 560];
    for (let rIdx = 0; rIdx < rings.length; rIdx++) {
      const r = rings[rIdx];
      for (let i = 0; i < 8; i++) {
        const angle = (i / 8) * Math.PI * 2 + (rIdx % 2 === 1 ? Math.PI / 8 : 0);
        nodes.push({ x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r });
      }
    }

    // Build one continuous Eulerian/Hamiltonian-style lattice path across all field edges
    let d = '';
    const order = [];
    for (let i = 0; i < nodes.length; i++) {
      const targets = [(i + 1) % nodes.length, (i ^ 5) % nodes.length, (i + 9) % nodes.length];
      targets.forEach((j) => {
        order.push(nodes[i], nodes[j]);
      });
    }
    order.forEach((pt, idx) => {
      d += (idx === 0 ? 'M ' : 'L ') + `${pt.x.toFixed(1)} ${pt.y.toFixed(1)} `;
    });

    nodes.forEach((n) => {
      const ring = svgEl('circle', {
        cx: n.x.toFixed(1), cy: n.y.toFixed(1), r: '5.5',
        stroke: 'currentColor', 'stroke-width': '0.6', opacity: '0',
      });
      g.appendChild(ring);
      aux.push(ring);
    });

    const path = svgEl('path', { d, stroke: 'currentColor', 'stroke-width': '0.72', 'stroke-linejoin': 'round', opacity: '0.62' });
    g.appendChild(path);

    const totalLen = path.getTotalLength();
    path.style.strokeDasharray = `${totalLen}`;
    path.style.strokeDashoffset = `${totalLen}`;

    plates[2] = {
      container: g,
      primaryPath: path,
      totalLen,
      auxEls: aux,
      drawDur: 13.5,
      mapProgress: (t) => t,
    };
  }

  // PLATE 04: Harmonic Lissajous Attractor (shifts phase each generation)
  let harmonicGen = 0;
  function buildOrbitalPlate() {
    const g = document.getElementById('orbital-group');
    if (!g) return;
    g.innerHTML = '';

    const cx = 320, cy = 300, aux = [];
    [90, 180, 310, 480].forEach((r, idx) => {
      const ell = svgEl('ellipse', {
        cx, cy, rx: r, ry: (r * 0.44).toFixed(1),
        stroke: 'currentColor', 'stroke-width': '0.55',
        transform: `rotate(${idx * 28 - 22} ${cx} ${cy})`,
        opacity: '0',
      });
      g.appendChild(ell);
      aux.push(ell);
    });

    const delta = 0.45 + harmonicGen * 0.35;
    let d = '';
    const steps = 720;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const t = u * Math.PI * 2 * 4;
      const amp = 45 + u * 440;
      const x = cx + amp * Math.sin(3 * t + delta);
      const y = cy + amp * 0.72 * Math.sin(4 * t);
      d += (i === 0 ? 'M ' : 'L ') + `${x.toFixed(1)} ${y.toFixed(1)} `;
    }

    const path = svgEl('path', { d, stroke: 'currentColor', 'stroke-width': '1.0', 'stroke-linecap': 'round', opacity: '0.82' });
    g.appendChild(path);

    const totalLen = path.getTotalLength();
    path.style.strokeDasharray = `${totalLen}`;
    path.style.strokeDashoffset = `${totalLen}`;

    plates[3] = {
      container: g,
      primaryPath: path,
      totalLen,
      auxEls: aux,
      drawDur: 13.5,
      mapProgress: (t) => t,
      onLoopRestart: () => {
        harmonicGen++;
        buildOrbitalPlate();
      },
    };
  }

  buildSpiralPlate();
  buildGearPlate();
  buildGaloisPlate();
  buildOrbitalPlate();

  // Select default plate mode by current page
  const page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  let defaultMode = 0;
  if (page.includes('projects')) defaultMode = 1;
  else if (page.includes('whoami') || page.includes('blog')) defaultMode = 2;
  else if (page.includes('contact') || page.includes('socials') || page.includes('support') || page.includes('donate') || page.includes('404')) defaultMode = 3;

  let activeMode = defaultMode;
  const plateCaptionEl = document.getElementById('plate-caption');
  let plateClock = 0;

  function resetPlateDraw() {
    plateClock = 0;
  }

  function setPlateMode(mode) {
    activeMode = ((mode % 4) + 4) % 4;
    resetPlateDraw();
    if (plateWrap) {
      plateWrap.setAttribute('data-mode', String(activeMode));
      plateWrap.classList.remove('plate-pulse');
      void plateWrap.offsetWidth;
      plateWrap.classList.add('plate-pulse');
    }
    document.querySelectorAll('.plate-layer').forEach((layer, idx) => {
      layer.classList.toggle('is-active', idx === activeMode);
    });
    if (plateCaptionEl) {
      plateCaptionEl.textContent = PLATE_LABELS[activeMode];
    }
  }
  setPlateMode(defaultMode);

  if (plateWrap) {
    plateWrap.addEventListener('click', () => setPlateMode(activeMode + 1));
  }

  // --- 4. Unified Progressive Animation Loop + Plate Parallax & Edge Telemetry ---
  const plateNib = document.getElementById('plate-nib');
  const plateNibDot = document.getElementById('plate-nib-dot');
  const plateNibRing = document.getElementById('plate-nib-ring');
  const coordEl = document.getElementById('telemetry-coords');
  const angleEl = document.getElementById('telemetry-angle');
  const vectorLine = document.getElementById('vector-line');
  const vectorTip = document.getElementById('vector-tip');

  let kineticPaused = false;
  let lastTimestamp = performance.now();
  const HOLD_DUR = 1.2;
  const FADE_DUR = 1.4;

  if (plateSvg && !prefersReducedMotion) {
    let targetX = 0, targetY = 0, currentX = 0, currentY = 0, scrollRot = 0;

    window.addEventListener('mousemove', (e) => {
      const nx = (e.clientX / window.innerWidth - 0.5) * 2;
      const ny = (e.clientY / window.innerHeight - 0.5) * 2;
      targetX = nx * 16;
      targetY = ny * 16;

      if (coordEl) {
        const px = String(Math.round(e.clientX)).padStart(4, '0');
        const py = String(Math.round(e.clientY)).padStart(4, '0');
        coordEl.textContent = `X:${px}  Y:${py}`;
      }

      if (plateWrap) {
        const rect = plateWrap.getBoundingClientRect();
        const originX = 320, originY = 300;
        const cx = rect.left + (originX / 600) * rect.width;
        const cy = rect.top + (originY / 600) * rect.height;
        const rad = Math.atan2(e.clientY - cy, e.clientX - cx);
        const deg = ((rad * 180) / Math.PI + 360) % 360;

        if (angleEl) angleEl.textContent = `θ:${deg.toFixed(1).padStart(5, '0')}°`;

        if (vectorLine && vectorTip) {
          const tipX = originX + Math.cos(rad) * 200;
          const tipY = originY + Math.sin(rad) * 200;
          vectorLine.setAttribute('x1', String(originX));
          vectorLine.setAttribute('y1', String(originY));
          vectorLine.setAttribute('x2', tipX.toFixed(1));
          vectorLine.setAttribute('y2', tipY.toFixed(1));
          vectorTip.setAttribute('cx', tipX.toFixed(1));
          vectorTip.setAttribute('cy', tipY.toFixed(1));
        }
      }
    }, { passive: true });

    window.addEventListener('scroll', () => {
      scrollRot = window.scrollY * 0.04;
    }, { passive: true });

    function animateLoop(now) {
      const dt = Math.min((now - lastTimestamp) / 1000, 0.1);
      lastTimestamp = now;

      const activePlate = plates[activeMode];
      if (activePlate && activePlate.totalLen > 0 && !kineticPaused) {
        const totalCycle = activePlate.drawDur + HOLD_DUR + FADE_DUR;
        const prevClock = plateClock;
        plateClock = (plateClock + dt) % totalCycle;

        if (plateClock < prevClock && activePlate.onLoopRestart) {
          activePlate.onLoopRestart();
        }

        const p = plates[activeMode];
        if (plateClock <= p.drawDur) {
          const tNorm = plateClock / p.drawDur;
          const frac = Math.min(1, Math.max(0, p.mapProgress(tNorm)));
          const drawn = frac * p.totalLen;

          p.container.style.opacity = '1';
          p.primaryPath.style.strokeDashoffset = `${(p.totalLen - drawn).toFixed(2)}`;

          const auxCount = p.auxEls.length;
          for (let i = 0; i < auxCount; i++) {
            const alpha = Math.max(0, Math.min(1, (tNorm * auxCount - i) * 1.3));
            p.auxEls[i].setAttribute('opacity', (alpha * 0.55).toFixed(3));
          }

          if (plateNib && plateNibDot && plateNibRing) {
            const pt = p.primaryPath.getPointAtLength(drawn);
            plateNib.style.opacity = '0.9';
            plateNibDot.setAttribute('cx', pt.x.toFixed(2));
            plateNibDot.setAttribute('cy', pt.y.toFixed(2));
            plateNibRing.setAttribute('cx', pt.x.toFixed(2));
            plateNibRing.setAttribute('cy', pt.y.toFixed(2));
          }
        } else if (plateClock <= p.drawDur + HOLD_DUR) {
          p.primaryPath.style.strokeDashoffset = '0';
          p.container.style.opacity = '1';
          if (plateNib) plateNib.style.opacity = '0';
        } else {
          const fadeT = (plateClock - p.drawDur - HOLD_DUR) / FADE_DUR;
          p.container.style.opacity = Math.max(0, 1 - fadeT).toFixed(3);
          if (plateNib) plateNib.style.opacity = '0';
        }
      }

      currentX += (targetX - currentX) * 0.06;
      currentY += (targetY - currentY) * 0.06;
      plateSvg.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) rotate(${scrollRot.toFixed(2)}deg)`;
      requestAnimationFrame(animateLoop);
    }
    requestAnimationFrame(animateLoop);
  } else {
    plates.forEach((p) => {
      if (!p) return;
      p.primaryPath.style.strokeDashoffset = '0';
      p.auxEls.forEach((el) => el.setAttribute('opacity', '0.55'));
    });
  }

  // --- 5. Command Palette (⌘K / Ctrl+K / /) ---
  const paletteModal = document.createElement('div');
  paletteModal.id = 'cmd-palette';
  paletteModal.className = 'cmd-palette';
  paletteModal.setAttribute('hidden', '');
  paletteModal.innerHTML = `
    <div class="cmd-backdrop"></div>
    <div class="cmd-dialog" role="dialog" aria-label="Command Palette">
      <div class="cmd-input-wrap">
        <span class="cmd-prompt">&gt;</span>
        <input type="text" id="cmd-input" class="cmd-input" placeholder="jump to page or run command..." autocomplete="off" />
        <span class="cmd-esc">ESC</span>
      </div>
      <div id="cmd-list" class="cmd-list"></div>
    </div>
  `;
  document.body.appendChild(paletteModal);

  const COMMANDS = [
    { label: 'cd ~/home',          hint: 'index.html',    action: () => (location.href = 'index.html') },
    { label: 'whoami',             hint: 'whoami.html',   action: () => (location.href = 'whoami.html') },
    { label: 'ls ./projects',      hint: 'projects.html', action: () => (location.href = 'projects.html') },
    { label: 'cat ./blog',         hint: 'blogs.html',    action: () => (location.href = 'blogs.html') },
    { label: 'ping contact',       hint: 'contact.html',  action: () => (location.href = 'contact.html') },
    { label: 'links --socials',    hint: 'socials.html',  action: () => (location.href = 'socials.html') },
    { label: 'support',            hint: 'support.html',  action: () => (location.href = 'support.html') },
    {
      label: 'theme --toggle',
      hint: 'dark / light',
      action: () => {
        const btn = document.querySelector('.theme-toggle button');
        if (btn) btn.click();
      },
    },
    { label: 'plate --spiral',     hint: 'Plate 01', action: () => setPlateMode(0) },
    { label: 'plate --epicycloid', hint: 'Plate 02', action: () => setPlateMode(1) },
    { label: 'plate --galois',     hint: 'Plate 03', action: () => setPlateMode(2) },
    { label: 'plate --harmonic',   hint: 'Plate 04', action: () => setPlateMode(3) },
    { label: 'plate --redraw',     hint: 'restart active draw', action: () => resetPlateDraw() },
    { label: 'plate --freeze',     hint: 'pause / resume loop', action: () => { kineticPaused = !kineticPaused; } },
  ];

  const cmdInput = document.getElementById('cmd-input');
  const cmdList = document.getElementById('cmd-list');
  let selectedIdx = 0;

  function renderCommands(query = '') {
    const q = query.trim().toLowerCase();
    const filtered = COMMANDS.filter(
      (c) => c.label.toLowerCase().includes(q) || c.hint.toLowerCase().includes(q)
    );
    selectedIdx = Math.min(selectedIdx, Math.max(0, filtered.length - 1));
    cmdList.innerHTML = '';

    filtered.forEach((cmd, idx) => {
      const item = document.createElement('button');
      item.type = 'button';
      item.className = 'cmd-item' + (idx === selectedIdx ? ' is-selected' : '');
      item.innerHTML = `<span class="cmd-label">${cmd.label}</span><span class="cmd-hint">${cmd.hint}</span>`;
      item.addEventListener('click', () => {
        closePalette();
        cmd.action();
      });
      cmdList.appendChild(item);
    });
    return filtered;
  }

  function openPalette() {
    paletteModal.removeAttribute('hidden');
    cmdInput.value = '';
    selectedIdx = 0;
    renderCommands();
    if (!isTouch) {
      setTimeout(() => cmdInput.focus(), 10);
    }
  }

  function closePalette() {
    paletteModal.setAttribute('hidden', '');
  }

  hudBottomRight.addEventListener('click', openPalette);
  paletteModal.querySelector('.cmd-backdrop').addEventListener('click', closePalette);

  cmdInput.addEventListener('input', () => {
    selectedIdx = 0;
    renderCommands(cmdInput.value);
  });

  cmdInput.addEventListener('keydown', (e) => {
    const items = renderCommands(cmdInput.value);
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      selectedIdx = (selectedIdx + 1) % Math.max(1, items.length);
      renderCommands(cmdInput.value);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      selectedIdx = (selectedIdx - 1 + Math.max(1, items.length)) % Math.max(1, items.length);
      renderCommands(cmdInput.value);
    } else if (e.key === 'Enter' && items[selectedIdx]) {
      e.preventDefault();
      closePalette();
      items[selectedIdx].action();
    } else if (e.key === 'Escape') {
      closePalette();
    }
  });

  document.addEventListener('keydown', (e) => {
    const tag = (document.activeElement && document.activeElement.tagName) || '';
    const isTyping = tag === 'INPUT' || tag === 'TEXTAREA';
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      paletteModal.hasAttribute('hidden') ? openPalette() : closePalette();
    } else if (e.key === '/' && !isTyping && paletteModal.hasAttribute('hidden')) {
      e.preventDefault();
      openPalette();
    } else if (e.key === 'Escape' && !paletteModal.hasAttribute('hidden')) {
      closePalette();
    }
  });
})();
