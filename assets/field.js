// One particle lattice, seven illustrative projections of GPU workloads.
// These are visual metaphors, not numerical results from the papers.
(() => {
  'use strict';
  const canvas = document.getElementById('field');
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const hero = document.querySelector('.hero');
  const caption = hero.querySelector('.scene');
  const scenes = [...caption.children];
  // Keep the two spin-wave scenes together for six seconds. The second
  // source needs an extra second for its wavefront to reach the first.
  const durations = [3, 3, 2, 4, 3, 3, 3];
  const cycleLength = durations.reduce((sum, duration) => sum + duration, 0);
  const transition = .8;
  const tau = Math.PI * 2;
  const sourceOffset = .185;
  const wavelength = .218;
  const frequency = 1.45;
  let width, height, spacing, scale, rows;
  let originX, originY, radius, current = -1;
  let frame, last = 0, start, time = 0, scroll = 0;
  let pointerX = 0, pointerY = 0, dx = 0, dy = 0;

  function position() {
    scroll = window.scrollY;
    const rect = hero.getBoundingClientRect();
    const focus = width <= 760 ? rect.bottom - 92 : rect.top + rect.height * .52;
    canvas.style.setProperty('--focus', focus + 'px');
    canvas.classList.toggle('quiet', !rect.height || rect.bottom <= 0);
  }

  // Cache the spatial phase of each spin-wave source.
  function source(x, y) {
    const r = Math.hypot(x, y);
    const angle = tau * r / wavelength;
    const amplitude = 1 / Math.sqrt(1 + r * 1.7);
    return [Math.cos(angle) * amplitude, Math.sin(angle) * amplitude, r];
  }

  // Project a source on the same tilted plane as the lattice below.
  function markSource(offset, weight, pulse) {
    if (!weight) return;
    const x = originX + offset * scale;
    const y = originY - offset * scale * .28 / 1.62;
    const r = width <= 760 ? 4 : 5;
    ctx.save();
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = weight;
    ctx.shadowBlur = 13;
    ctx.shadowColor = offset < 0 ? '#2eeaff' : '#bb83ff';
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#172756';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, tau);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.strokeStyle = ctx.shadowColor;
    ctx.globalAlpha = weight * (1 - pulse);
    ctx.beginPath();
    ctx.arc(x, y, r * (1.6 + 3 * pulse), 0, tau);
    ctx.stroke();
    ctx.restore();
  }

  // A faceted particle sampled in 3D. Its scattered points converge onto
  // the surface as the virtual projection angle changes.
  function crystal(i) {
    const y = 2 * ((i * .754877666) % 1) - 1;
    const r = Math.sqrt(1 - y * y);
    const x = r * Math.cos(i * 2.4), z = r * Math.sin(i * 2.4);
    const a = Math.abs(x), b = Math.abs(y), c = Math.abs(z);
    const cut = Math.max(a + b, b + c, c + a, 1.24 * a, 1.1 * b, 1.33 * c);
    return [x / cut, y / cut, z / cut];
  }

  function resize() {
    width = window.innerWidth;
    height = window.innerHeight;
    const mobile = width <= 760;
    const ratio = Math.min(window.devicePixelRatio, 1.6, 2400 / width);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    scale = mobile ? Math.min(410, width * .8) : Math.min(690, width * .5);
    spacing = Math.max(mobile ? 5 : 7, Math.sqrt(width * (height + 200) / 22000));
    const bounds = hero.getBoundingClientRect();
    originY = mobile ? (bounds.bottom + window.scrollY || 615) - 108 : Math.min(311, height * .44);
    originX = width * (mobile ? .5 : .762);
    radius = mobile ? 88 : Math.min(194, width * .164, height * .25);
    rows = [];
    for (let j = 0, y = -100; y < height + 100; j++, y += spacing * .82) {
      const row = [];
      for (let i = 0, x = -spacing; x < width + spacing * 2; i++, x += spacing) {
        const u = (x - originX) / scale;
        const v = (y - originY) / scale * 1.62 + u * .28;
        const [a, b] = source(u + sourceOffset, v);
        const [c, d, distanceB] = source(u - sourceOffset, v);
        // Periodic images of a localized source in a repeating unit cell.
        const k = tau / .258;
        const potential = 1 / Math.sqrt(2.15 - Math.cos(k * u) - Math.cos(k * v));
        const [cx, cy, cz] = crystal(j * 1009 + i);
        const distance = Math.hypot(x - originX, y - originY);
        const sample = distance < radius * 1.55 && (i + j) % 3 !== 0;
        const fringe = Math.cos(u * 39) * Math.cos(v * 22);
        // Group lanes into 8x8 blocks for the matrix computation.
        const tile = Math.floor(i / 8) - Math.floor(j / 8);
        row.push({ x, y, a, b, c, d, distanceB, cx, cy, cz, sample, fringe, distance, potential,
          block: Math.floor(i / 8), stream: Math.floor(j / 8),
          tile, column: i % 8, lane: j % 8, tipX: x, tipY: y });
      }
      rows.push(row);
    }
    position();
  }

  // Keep the fine mesh cool. A wider spectrum travels across its bright tips.
  function spectrum(colors, drift) {
    const span = scale * (width <= 760 ? .58 : .49);
    const mid = originX + drift * span;
    const gradient = ctx.createLinearGradient(mid - span, originY + span * .36,
      mid + span, originY - span * .36);
    colors.forEach((color, i) => gradient.addColorStop(i / (colors.length - 1), color));
    return gradient;
  }

  function smooth(t) {
    const x = Math.max(0, Math.min(1, t));
    return x * x * (3 - 2 * x);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    const drift = .18 * Math.sin(tau * time / 7) + .1 * dx;
    ctx.strokeStyle = spectrum(['#456bff', '#108cff', '#12cdd0', '#597bff', '#ac50fb', '#7340e2'], drift);
    ctx.fillStyle = spectrum(['#8771ff', '#39b6ff', '#1de4d5', '#96f5a8', '#ffda72', '#ff8571', '#e87deb'], drift);
    ctx.globalCompositeOperation = 'lighter';
    let index = 0, part = time;
    while (part >= durations[index]) {
      part -= durations[index];
      index++;
    }
    const blend = smooth((part - durations[index] + transition) / transition);
    const next = (index + 1) % scenes.length;
    if (index !== current) {
      scenes.forEach((label, i) => { label.hidden = i !== index; });
      caption.hidden = false;
      current = index;
    }
    const weights = Array(scenes.length).fill(0);
    weights[index] = 1 - blend;
    weights[next] = blend;
    const [diffraction, reconstruction, propagation, interference, periodic, inference, decode] = weights;
    const spin = propagation + interference;
    const cxdi = diffraction + reconstruction;
    const blocks = Math.ceil(width / (8 * spacing));
    const rotation = time * .52 + dx;
    const cr = Math.cos(rotation), sr = Math.sin(rotation);
    const tilt = .48 + .32 * Math.sin(.74 * time) + dy * .5;
    const ct = Math.cos(tilt), st = Math.sin(tilt);
    const fieldHeight = scale * (.067 + .017 * Math.sin(time * 1.65));
    const sweep = time * 2.35;
    const phase = tau * 4 * time / cycleLength + scroll * .001;
    // Both sources oscillate in phase. During 02b the second wave reaches
    // each sample after a delay proportional to its distance from source B.
    const cycles = time * frequency;
    const ca = Math.cos(tau * cycles), sa = Math.sin(tau * cycles);
    const front = index === 3 ? part * wavelength * frequency : 0;
    const tileSize = Math.min(spacing * .56, 4.5);
    const amplitude = scale * (.044 + dy * .006);
    const wave = spin + .09 * reconstruction + .12 * periodic;

    for (const row of rows) {
      // Each row group is a sequence. Its newest token lights up, then
      // settles as the next token appears to its right.
      const head = ((time * .34 + row[0].stream * .31) % 1) * (blocks + 2);
      ctx.beginPath();
      for (const p of row) {
        // Transverse components of the precessing moments.
        const second = front ? smooth((front - p.distanceB) / .1) : 0;
        const real = p.a + second * p.c;
        const imag = p.b + second * p.d;
        const mx = real * ca + imag * sa;
        const my = imag * ca - real * sa;
        const pulse = inference ? Math.pow(.5 + .5 * Math.cos(p.tile * 1.2 - sweep), 6) : 0;
        const lift = (p.potential - .65) * fieldHeight;
        const age = head - p.block;
        const token = age < 0 ? .12 : Math.max(.38, 1 - age * .38);
        const speckle = cxdi ? p.fringe * Math.cos(p.distance / 7 - phase) : 0;
        p.tipX = p.x + wave * mx * spacing * 1.2 + (inference + decode) * (3.5 - p.column) * spacing * .25;
        p.tipY = p.y + wave * my * amplitude - periodic * lift +
          inference * ((3.5 - p.lane) * spacing * .23 - pulse * 10) +
          decode * ((3.5 - p.lane) * spacing * .48 - token * 5);
        p.size = spin * (1.45 + mx * .75) + periodic * (.55 + p.potential) +
          inference * (1.1 + pulse * (tileSize - 1.1)) + cxdi * (.55 + 4.4 * speckle ** 2) +
          decode * token * spacing * .49;
        // Connect the field before moving particles into the point cloud.
        if (spin || periodic) ctx.lineTo(p.tipX, p.tipY);
        if (cxdi && p.sample) {
          const x = cr * p.cx + sr * p.cz;
          const z = cr * p.cz - sr * p.cx;
          const depth = ct * z + st * p.cy;
          const r = radius * (1 + depth * .18);
          p.tipX += reconstruction * (originX + r * x - p.x);
          p.tipY += reconstruction * (originY + r * (ct * p.cy - st * z) - p.y);
          p.size += reconstruction * (.78 + depth * 1.12);
        }
      }
      ctx.globalAlpha = .4 * spin + .57 * periodic;
      ctx.lineWidth = .9;
      if (ctx.globalAlpha) ctx.stroke();

      if (spin || periodic) {
        ctx.beginPath();
        for (const p of row) {
          if (p.sample && reconstruction > .06) continue;
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.tipX, p.tipY);
        }
        ctx.globalAlpha = .17 * spin + .1 * periodic;
        ctx.lineWidth = .7;
        ctx.stroke();
      }

      ctx.beginPath();
      for (const p of row) {
        ctx.rect(p.tipX, p.tipY, p.size, p.size);
      }
      ctx.globalAlpha = .86;
      ctx.fill();
    }
    markSource(-sourceOffset, spin, cycles % 1);
    markSource(sourceOffset, spin * smooth(front / .06), cycles % 1);
  }

  function animate(now) {
    frame = requestAnimationFrame(animate);
    if (now - last < 1000 / 30 - 1) return;
    const dt = Math.min((now - last) / 1000, .07);
    last = now;
    if (start === undefined) start = now;
    time = ((now - start) / 1000) % cycleLength;
    dx += (pointerX - dx) * dt * 3;
    dy += (pointerY - dy) * dt * 3;
    draw();
  }

  window.addEventListener('resize', resize);
  window.addEventListener('scroll', position, { passive: true });
  window.addEventListener('pointermove', e => {
    pointerX = e.clientX / width - .5;
    pointerY = e.clientY / height - .5;
  });
  new ResizeObserver(position).observe(hero);
  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    if (!document.hidden) frame = requestAnimationFrame(animate);
  });
  resize();
  draw();
  frame = requestAnimationFrame(animate);
})();
