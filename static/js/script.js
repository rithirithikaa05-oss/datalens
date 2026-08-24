/* ═══════════════════════════════════════════════════════════
   DataLens – script.js
   Handles: cursor, trail, bubbles, upload, API, UI population,
            charts, quality ring, magnetic buttons, ripple,
            scroll reveal, before/after animation
═══════════════════════════════════════════════════════════ */

'use strict';

/* ── Touch detection ── */
const isTouch = window.matchMedia('(hover: none)').matches;

/* ─────────────────────────────────────────
   1. CUSTOM CURSOR + LENS RING
───────────────────────────────────────── */
const cursorDot  = document.getElementById('cursorDot');
const cursorRing = document.getElementById('cursorRing');

let mouseX = -200, mouseY = -200;
let ringX  = -200, ringY  = -200;

if (!isTouch) {
  document.addEventListener('mousemove', e => {
    mouseX = e.clientX;
    mouseY = e.clientY;
  });

  function animateCursor() {
    cursorDot.style.left  = mouseX + 'px';
    cursorDot.style.top   = mouseY + 'px';

    // Smooth lag for ring
    ringX += (mouseX - ringX) * 0.12;
    ringY += (mouseY - ringY) * 0.12;
    cursorRing.style.left = ringX + 'px';
    cursorRing.style.top  = ringY + 'px';

    requestAnimationFrame(animateCursor);
  }
  animateCursor();

  // Cursor state on hover
  const interactiveEls = ['button', 'a', '.dz-browse', 'input', 'select'];
  document.addEventListener('mouseover', e => {
    const target = e.target;
    if (target.closest('button, .btn')) {
      document.body.className = 'cursor-button';
    } else if (target.closest('a, .dz-browse')) {
      document.body.className = 'cursor-link';
    } else if (target.closest('.data-table, .chart-card, .metric-card')) {
      document.body.className = 'cursor-data';
    } else {
      document.body.className = '';
    }
  });
}

/* ─────────────────────────────────────────
   2. MOUSE TRAIL (Canvas particles)
───────────────────────────────────────── */
const trailCanvas = document.getElementById('trailCanvas');
const ctx = trailCanvas.getContext('2d');
let particles = [];
const MAX_PARTICLES = 45;

function resizeTrail() {
  trailCanvas.width  = window.innerWidth;
  trailCanvas.height = window.innerHeight;
}
resizeTrail();
window.addEventListener('resize', resizeTrail);

if (!isTouch) {
  document.addEventListener('mousemove', e => {
    if (particles.length < MAX_PARTICLES) {
      particles.push({
        x: e.clientX,
        y: e.clientY,
        size: Math.random() * 4 + 2,
        alpha: 0.6 + Math.random() * 0.3,
        hue: Math.random() > 0.5 ? 185 : 260  // cyan or violet
      });
    }
  });
}

function drawTrail() {
  ctx.clearRect(0, 0, trailCanvas.width, trailCanvas.height);
  particles = particles.filter(p => p.alpha > 0.01);
  for (const p of particles) {
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fillStyle = `hsla(${p.hue}, 90%, 65%, ${p.alpha})`;
    ctx.fill();
    p.alpha  -= 0.025;
    p.size   *= 0.96;
  }
  requestAnimationFrame(drawTrail);
}
drawTrail();

/* ─────────────────────────────────────────
   3. AMBIENT FLOATING BUBBLES
───────────────────────────────────────── */
const bubblesContainer = document.getElementById('bubblesContainer');
const BUBBLE_CONFIGS = [
  { size: 340, x: 8,  y: 15,  color: 'rgba(99,102,241,0.12)',  dur: 22, delay: 0    },
  { size: 220, x: 80, y: 60,  color: 'rgba(6,182,212,0.10)',   dur: 18, delay: 3    },
  { size: 280, x: 55, y: 80,  color: 'rgba(124,58,237,0.10)',  dur: 25, delay: 6    },
  { size: 180, x: 20, y: 70,  color: 'rgba(6,182,212,0.08)',   dur: 16, delay: 2    },
  { size: 400, x: 70, y: 5,   color: 'rgba(99,102,241,0.08)',  dur: 30, delay: 8    },
  { size: 150, x: 35, y: 45,  color: 'rgba(244,63,94,0.06)',   dur: 20, delay: 5    },
  { size: 260, x: 90, y: 35,  color: 'rgba(124,58,237,0.09)',  dur: 28, delay: 11   },
  { size: 200, x: 45, y: 90,  color: 'rgba(6,182,212,0.07)',   dur: 19, delay: 1    },
];

const bubbleEls = [];
BUBBLE_CONFIGS.forEach(cfg => {
  const el = document.createElement('div');
  el.className = 'bubble';
  el.style.cssText = `
    width: ${cfg.size}px;
    height: ${cfg.size}px;
    left: ${cfg.x}%;
    top: ${cfg.y}%;
    background: radial-gradient(circle, ${cfg.color}, transparent 70%);
    --dur: ${cfg.dur}s;
    --delay: ${cfg.delay}s;
  `;
  bubblesContainer.appendChild(el);
  bubbleEls.push({ el, baseX: cfg.x, baseY: cfg.y, factor: Math.random() * 0.015 + 0.005 });
});

// Subtle parallax on mouse move
if (!isTouch) {
  let mx = 0.5, my = 0.5;
  document.addEventListener('mousemove', e => {
    mx = e.clientX / window.innerWidth;
    my = e.clientY / window.innerHeight;
  });

  function moveBubbles() {
    for (const b of bubbleEls) {
      const dx = (mx - 0.5) * b.factor * 100;
      const dy = (my - 0.5) * b.factor * 100;
      b.el.style.transform = `translate(${dx}px, ${dy}px)`;
    }
    requestAnimationFrame(moveBubbles);
  }
  moveBubbles();
}

/* ─────────────────────────────────────────
   4. MAGNETIC BUTTONS
───────────────────────────────────────── */
function initMagneticButtons() {
  document.querySelectorAll('.magnetic').forEach(btn => {
    btn.addEventListener('mousemove', e => {
      const rect = btn.getBoundingClientRect();
      const dx = e.clientX - (rect.left + rect.width  / 2);
      const dy = e.clientY - (rect.top  + rect.height / 2);
      btn.style.transform = `translate(${dx * 0.25}px, ${dy * 0.25}px)`;
    });
    btn.addEventListener('mouseleave', () => {
      btn.style.transform = '';
    });
  });
}

/* ─────────────────────────────────────────
   5. RIPPLE EFFECT
───────────────────────────────────────── */
document.addEventListener('click', e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const rect = btn.getBoundingClientRect();
  const ripple = document.createElement('span');
  const size   = Math.max(rect.width, rect.height) * 2;
  ripple.className = 'ripple';
  ripple.style.cssText = `
    width: ${size}px;
    height: ${size}px;
    left: ${e.clientX - rect.left - size / 2}px;
    top:  ${e.clientY - rect.top  - size / 2}px;
  `;
  btn.appendChild(ripple);
  ripple.addEventListener('animationend', () => ripple.remove());
});

/* ─────────────────────────────────────────
   6. SCROLL REVEAL
───────────────────────────────────────── */
function initScrollReveal() {
  const revealEls = document.querySelectorAll('.reveal:not(.hidden)');
  if (!revealEls.length) return;

  const io = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -40px 0px' });

  revealEls.forEach(el => io.observe(el));
}

/* ─────────────────────────────────────────
   7. LOADING / SCAN ANIMATION
───────────────────────────────────────── */
const SCAN_STEPS = [
  { delay: 0    },
  { delay: 800  },
  { delay: 1700 },
  { delay: 2500 },
];

function startScanAnimation() {
  const steps = document.querySelectorAll('.scan-step');
  steps.forEach(s => { s.classList.remove('active', 'done'); });

  SCAN_STEPS.forEach((cfg, i) => {
    setTimeout(() => {
      if (i > 0) steps[i - 1].classList.replace('active', 'done');
      steps[i].classList.add('active');
    }, cfg.delay);
  });
}

function showLoading() {
  hide('uploadSection');
  show('loadingSection');
  startScanAnimation();
}

function hideLoading() {
  const steps = document.querySelectorAll('.scan-step');
  steps.forEach(s => s.classList.add('done'));
  setTimeout(() => { hide('loadingSection'); }, 400);
}

/* ─────────────────────────────────────────
   8. UTILITY HELPERS
───────────────────────────────────────── */
const $ = id => document.getElementById(id);

function show(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('hidden');
  // Allow a tick before adding visible for reveal transition
  requestAnimationFrame(() => el.classList.add('visible'));
}

function hide(id) {
  const el = $(id);
  if (!el) return;
  el.classList.add('hidden');
  el.classList.remove('visible');
}

function showSection(id) {
  const el = $(id);
  if (!el) return;
  el.classList.remove('hidden');
  // Trigger scroll reveal for .reveal sections
  setTimeout(() => {
    el.classList.add('visible');
    initScrollReveal();
  }, 60);
}

function fmtNum(n) {
  if (n === null || n === undefined) return '—';
  return n.toLocaleString();
}

function animateCounter(el, from, to, suffix = '', duration = 900) {
  const start = performance.now();
  const update = now => {
    const p = Math.min((now - start) / duration, 1);
    const ease = 1 - Math.pow(1 - p, 3);
    el.textContent = Math.round(from + (to - from) * ease).toLocaleString() + suffix;
    if (p < 1) requestAnimationFrame(update);
  };
  requestAnimationFrame(update);
}

/* ─────────────────────────────────────────
   9. QUALITY SCORE RING
───────────────────────────────────────── */
const RING_CIRCUMFERENCE = 2 * Math.PI * 40; // 251.33

function animateQualityRing(score) {
  const fill      = $('qualityRingFill');
  const scoreEl   = $('qualityScore');
  const statusEl  = $('qualityStatus');
  if (!fill) return;

  const target = RING_CIRCUMFERENCE * (1 - score / 100);
  fill.style.strokeDashoffset = target;

  // Animate number
  animateCounter(scoreEl, 0, Math.round(score), '%', 1500);

  // Status label + color
  let status, color;
  if (score >= 90)      { status = '✦ Excellent'; color = '#10b981'; }
  else if (score >= 75) { status = '◈ Good';      color = '#06b6d4'; }
  else if (score >= 50) { status = '◉ Needs Work'; color = '#f59e0b'; }
  else                  { status = '⚠ Poor';       color = '#f43f5e'; }

  setTimeout(() => {
    statusEl.textContent = status;
    statusEl.style.color = color;
  }, 400);
}

/* ─────────────────────────────────────────
   10. POPULATE METRICS
───────────────────────────────────────── */
function populateMetrics(summary) {
  animateCounter($('totalRows'),    0, summary.rows, '');
  animateCounter($('totalCols'),    0, summary.columns, '');
  animateCounter($('totalMissing'), 0, summary.missing_values, '');
  animateCounter($('totalDups'),    0, summary.duplicates, '');

  $('subRows').textContent    = summary.columns + ' columns';
  $('subCols').textContent    = summary.rows + ' rows';
  $('subMissing').textContent = summary.missing_values > 0
    ? ((summary.missing_values / (summary.rows * summary.columns) * 100).toFixed(1) + '% of cells')
    : 'No missing values';
  $('subDups').textContent    = summary.duplicates > 0 ? 'Found in dataset' : 'No duplicates';

  animateQualityRing(summary.quality_score);
}

/* ─────────────────────────────────────────
   11. POPULATE INSIGHTS
───────────────────────────────────────── */
function classifyInsight(text) {
  const t = text.toLowerCase();
  if (t.includes('duplicate'))           return 'warning';
  if (t.includes('strong') && t.includes('correlation')) return 'info';
  if (t.includes('missing') || t.includes('%')) {
    const pct = parseFloat(t.match(/[\d.]+%/)?.[0] || '0');
    return pct > 20 ? 'critical' : 'warning';
  }
  if (t.includes('highest') || t.includes('no notable')) return 'positive';
  if (t.includes('most commonly') || t.includes('correlation')) return 'info';
  return 'info';
}

const BADGE_LABELS = { positive: '✓ Insight', warning: '⚠ Warning', critical: '✕ Critical', info: '● Info' };

function populateInsights(insights) {
  const grid = $('insightsGrid');
  grid.innerHTML = '';
  insights.forEach((text, i) => {
    const type  = classifyInsight(text);
    const card  = document.createElement('div');
    card.className = `insight-card ${type}`;
    card.style.setProperty('--ic-delay', `${i * 80}ms`);
    card.innerHTML = `
      <div class="ic-type-badge">${BADGE_LABELS[type] || '● Info'}</div>
      <div class="ic-text">${escapeHtml(text)}</div>
    `;
    grid.appendChild(card);
  });
}

/* ─────────────────────────────────────────
   12. POPULATE DATA PREVIEW TABLE
───────────────────────────────────────── */
function populatePreview(preview, columns) {
  const table = $('previewTable');
  table.innerHTML = '';
  if (!preview.length) return;

  const thead = document.createElement('thead');
  const hr    = document.createElement('tr');
  columns.forEach(col => {
    const th = document.createElement('th');
    th.textContent = col.name;
    th.title       = `Type: ${col.type}`;
    hr.appendChild(th);
  });
  thead.appendChild(hr);
  table.appendChild(thead);

  const tbody = document.createElement('tbody');
  preview.forEach(row => {
    const tr = document.createElement('tr');
    columns.forEach(col => {
      const td  = document.createElement('td');
      const val = row[col.name];
      if (val === null || val === undefined || val === '') {
        td.textContent = 'null';
        td.classList.add('null-cell');
      } else {
        td.textContent = String(val);
      }
      tr.appendChild(td);
    });
    tbody.appendChild(tr);
  });
  table.appendChild(tbody);
}

/* ─────────────────────────────────────────
   13. RENDER CHARTS (Dark Plotly theme)
───────────────────────────────────────── */
const DARK_LAYOUT = {
  height: 380,
  autosize: true,
  paper_bgcolor: 'transparent',
  plot_bgcolor:  'rgba(255,255,255,0.02)',
  font:  { color: '#94a3b8', family: 'Plus Jakarta Sans, sans-serif', size: 11 },
  title: { font: { color: '#f0f4ff', size: 14, family: 'Plus Jakarta Sans, sans-serif' } },
  xaxis: { gridcolor: 'rgba(255,255,255,0.06)', zerolinecolor: 'rgba(255,255,255,0.08)', tickfont: { color: '#94a3b8' } },
  yaxis: { gridcolor: 'rgba(255,255,255,0.06)', zerolinecolor: 'rgba(255,255,255,0.08)', tickfont: { color: '#94a3b8' } },
  margin: { t: 60, r: 40, b: 60, l: 60 },
  hoverlabel: { bgcolor: '#0d1530', bordercolor: '#06b6d4', font: { color: '#f0f4ff', family: 'Plus Jakarta Sans' } },
};

const PLOT_CONFIG = { displayModeBar: false, responsive: true };

function renderCharts(charts) {
  const grid = $('chartsGrid');
  grid.innerHTML = '';

  function makeCard() {
    const card  = document.createElement('div');
    card.className = 'chart-card';
    const inner = document.createElement('div');
    inner.className = 'chart-inner';
    card.appendChild(inner);
    grid.appendChild(card);
    
    // Automatically trigger Plotly resize on container size change (handles tabs, layout grids, transitions)
    const resizeObserver = new ResizeObserver(() => {
      Plotly.Plots.resize(inner);
    });
    resizeObserver.observe(inner);
    
    return inner;
  }

  // Histogram
  if (charts.default_hist) {
    const el = makeCard();
    Plotly.newPlot(el, [{
      x: charts.default_hist.data,
      type: 'histogram',
      name: charts.default_hist.column,
      marker: { color: '#06b6d4', opacity: 0.85, line: { color: '#0891b2', width: 1 } },
    }], {
      ...DARK_LAYOUT,
      title: { text: `Distribution – ${charts.default_hist.column}`, ...DARK_LAYOUT.title },
      xaxis: { ...DARK_LAYOUT.xaxis, title: { text: charts.default_hist.column, font: { size: 12, color: '#f0f4ff' } } },
      yaxis: { ...DARK_LAYOUT.yaxis, title: { text: 'Frequency', font: { size: 12, color: '#f0f4ff' } } },
      bargap: 0.05,
      margin: { t: 60, r: 30, b: 60, l: 60 }
    }, PLOT_CONFIG);
  }

  // Bar chart
  if (charts.default_bar) {
    const el = makeCard();
    Plotly.newPlot(el, [{
      x: charts.default_bar.values,
      y: charts.default_bar.labels,
      type: 'bar',
      orientation: 'h',
      name: charts.default_bar.column,
      marker: {
        color: charts.default_bar.values.map((_, i) =>
          `hsl(${260 + i * 15}, 80%, ${60 - i * 2}%)`
        ),
        opacity: 0.88,
      },
    }], {
      ...DARK_LAYOUT,
      title: { text: `Top Categories – ${charts.default_bar.column}`, ...DARK_LAYOUT.title },
      xaxis: { ...DARK_LAYOUT.xaxis, title: { text: 'Count', font: { size: 12, color: '#f0f4ff' } } },
      yaxis: { ...DARK_LAYOUT.yaxis, tickmode: 'array', tickvals: charts.default_bar.labels },
      margin: { t: 60, r: 40, b: 60, l: 100 }
    }, PLOT_CONFIG);
  }

  // Correlation heatmap
  if (charts.correlations) {
    const el = makeCard();
    Plotly.newPlot(el, [{
      z:    charts.correlations.z,
      x:    charts.correlations.x,
      y:    charts.correlations.y,
      type: 'heatmap',
      colorscale: [
        [0.0, '#a78bfa'], // Violet/Purple (strong negative correlation)
        [0.5, '#334155'], // Slate Gray (no correlation)
        [1.0, '#06b6d4']  // Electric Cyan (strong positive correlation)
      ],
      zmin: -1.0,
      zmax: 1.0,
      showscale: true,
      hoverongaps: false,
      xgap: 2,
      ygap: 2
    }], {
      ...DARK_LAYOUT,
      title: { text: 'Correlation Matrix', ...DARK_LAYOUT.title },
      margin: { t: 60, r: 60, b: 80, l: 80 },
    }, PLOT_CONFIG);
  }
}

/* ─────────────────────────────────────────
   14. BEFORE / AFTER SECTION
───────────────────────────────────────── */
function populateBeforeAfter(data) {
  const { original_summary: orig, cleaned_summary: clean, changes } = data;
  const grid = $('baGrid');
  grid.innerHTML = '';

  const items = [
    { label: 'Rows',          before: orig.rows,            after: clean.rows,            suffix: '' },
    { label: 'Duplicates',    before: orig.duplicates,       after: clean.duplicates,       suffix: '' },
    { label: 'Missing Values',before: orig.missing_values,   after: clean.missing_values,   suffix: '' },
    { label: 'Quality Score', before: orig.quality_score,    after: clean.quality_score,    suffix: '%' },
  ];

  items.forEach(item => {
    const div = document.createElement('div');
    div.className = 'ba-item';

    const beforeEl = document.createElement('span');
    beforeEl.className = 'ba-before';
    beforeEl.textContent = fmtNum(item.before) + item.suffix;

    const afterEl  = document.createElement('span');
    afterEl.className = 'ba-after';
    afterEl.textContent = '0' + item.suffix;

    div.innerHTML = `<div class="ba-label">${escapeHtml(item.label)}</div>
      <div class="ba-values"></div>`;
    div.querySelector('.ba-values').appendChild(beforeEl);
    div.querySelector('.ba-values').insertAdjacentHTML('beforeend', '<span class="ba-arrow">→</span>');
    div.querySelector('.ba-values').appendChild(afterEl);
    grid.appendChild(div);

    // Animate after value
    setTimeout(() => animateCounter(afterEl, item.before, item.after, item.suffix, 1200), 300);
  });

  // Changes chips
  const chipDefs = [
    { key: 'duplicate_rows_removed', label: '🗑 Duplicates removed', val: changes.duplicate_rows_removed },
    { key: 'filled_values',          label: '✦ Missing filled',      val: changes.filled_values },
    { key: 'trimmed_values',         label: '✂ Values trimmed',      val: changes.trimmed_values },
    { key: 'renamed_columns',        label: '✎ Columns renamed',     val: changes.renamed_columns },
  ];
  const chipGrid = $('changesGrid');
  chipGrid.innerHTML = '';
  chipDefs.filter(c => c.val > 0).forEach(c => {
    const chip = document.createElement('div');
    chip.className = 'change-chip';
    chip.textContent = `${c.label}: ${c.val.toLocaleString()}`;
    chipGrid.appendChild(chip);
  });
}

/* ─────────────────────────────────────────
   15. UPLOAD & FILE HANDLING
───────────────────────────────────────── */
const fileInput     = $('fileInput');
const dropzone      = $('dropzone');
const browseBtn     = $('browseBtn');
const analyzeBtn    = $('analyzeBtn');
const cleanBtn      = $('cleanBtn');
const downloadBtn   = $('downloadBtn');

let currentFile    = null;
let cleanedCsvData = null;

function formatBytes(bytes) {
  if (bytes < 1024)       return bytes + ' B';
  if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(2) + ' MB';
}

function setFile(file) {
  if (!file || !file.name.endsWith('.csv')) {
    alert('Please upload a valid CSV file.');
    return;
  }
  currentFile = file;
  $('fileName').textContent = file.name;
  $('fileMeta').textContent = formatBytes(file.size);
  $('fileInfo').classList.remove('hidden');
  $('uploadActions').classList.remove('hidden');
  initMagneticButtons();
}

// Browse click
browseBtn.addEventListener('click', e => { e.stopPropagation(); fileInput.click(); });
fileInput.addEventListener('change', () => { if (fileInput.files[0]) setFile(fileInput.files[0]); });

// Keyboard access for dropzone
dropzone.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') fileInput.click(); });

// Drag & Drop
dropzone.addEventListener('dragover', e => { e.preventDefault(); dropzone.classList.add('drag-over'); });
dropzone.addEventListener('dragleave', e => { if (!dropzone.contains(e.relatedTarget)) dropzone.classList.remove('drag-over'); });
dropzone.addEventListener('drop', e => {
  e.preventDefault();
  dropzone.classList.remove('drag-over');
  const file = e.dataTransfer.files[0];
  if (file) { fileInput.files = e.dataTransfer.files; setFile(file); }
});

/* ─────────────────────────────────────────
   16. ANALYZE API CALL
───────────────────────────────────────── */
analyzeBtn.addEventListener('click', async () => {
  if (!currentFile) { alert('Please select a CSV file first.'); return; }

  showLoading();
  cleanedCsvData = null;
  hide('downloadBtn');
  hide('beforeAfterSection');

  const form = new FormData();
  form.append('file', currentFile);

  try {
    const res  = await fetch('/api/analyze', { method: 'POST', body: form });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Analysis failed');
    }
    const data = await res.json();

    hideLoading();

    // Show and populate all sections sequentially
    setTimeout(() => {
      showSection('dashboardSection');
      populateMetrics(data.summary);
    }, 300);

    setTimeout(() => {
      showSection('actionsBar');
      initMagneticButtons();
    }, 500);

    setTimeout(() => {
      if (data.insights?.length) {
        showSection('insightsSection');
        populateInsights(data.insights);
      }
    }, 700);

    setTimeout(() => {
      if (data.preview?.length) {
        showSection('previewSection');
        populatePreview(data.preview, data.columns);
      }
    }, 900);

    setTimeout(() => {
      if (data.charts) {
        showSection('chartsSection');
        renderCharts(data.charts);
      }
    }, 1100);

  } catch (err) {
    hideLoading();
    show('uploadSection');
    alert('Error: ' + err.message);
  }
});

/* ─────────────────────────────────────────
   17. CLEAN API CALL
───────────────────────────────────────── */
cleanBtn.addEventListener('click', async () => {
  if (!currentFile) return;
  cleanBtn.disabled = true;
  cleanBtn.querySelector('.btn-text').textContent = 'Cleaning…';

  const form = new FormData();
  form.append('file', currentFile);

  try {
    const res  = await fetch('/api/clean', { method: 'POST', body: form });
    if (!res.ok) {
      const err = await res.json();
      throw new Error(err.error || 'Cleaning failed');
    }
    const data = await res.json();
    cleanedCsvData = data.csv_data;

    populateBeforeAfter(data);
    showSection('beforeAfterSection');

    // Update quality ring with new score
    if (data.cleaned_summary) {
      animateQualityRing(data.cleaned_summary.quality_score);
      animateCounter($('totalDups'), data.original_summary.duplicates, data.cleaned_summary.duplicates, '');
      animateCounter($('totalMissing'), data.original_summary.missing_values, data.cleaned_summary.missing_values, '');
    }

    // Show download button
    $('downloadBtn').classList.remove('hidden');
    initMagneticButtons();

  } catch (err) {
    alert('Clean error: ' + err.message);
  } finally {
    cleanBtn.disabled = false;
    cleanBtn.querySelector('.btn-text').textContent = 'Clean Data';
  }
});

/* ─────────────────────────────────────────
   18. DOWNLOAD CLEANED CSV
───────────────────────────────────────── */
downloadBtn.addEventListener('click', () => {
  if (!cleanedCsvData) return;
  const blob = new Blob([cleanedCsvData], { type: 'text/csv' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'datalens_cleaned_' + (currentFile?.name || 'data.csv');
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
});

/* ─────────────────────────────────────────
   19. UTIL: XSS SAFETY
───────────────────────────────────────── */
function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/* ─────────────────────────────────────────
   20. INIT
───────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  initScrollReveal();
  initMagneticButtons();
});
