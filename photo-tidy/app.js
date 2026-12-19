/* ============================================================
   포토정리 — app.js
   100% 브라우저 로컬 사진 정리 (업로드 없음)
   ============================================================ */
(function () {
  'use strict';

  const PA = window.PhotoAnalysis;

  const CATS = [
    { id: 'food', name: '맛집·음식', emoji: '🍜', color: '#ff9f43', tint: 'rgba(255,159,67,.16)' },
    { id: 'travel', name: '풍경·여행', emoji: '🏞️', color: '#2f9bf2', tint: 'rgba(47,155,242,.15)' },
    { id: 'people', name: '인물·셀피', emoji: '🤳', color: '#ff6b9a', tint: 'rgba(255,107,154,.15)' },
    { id: 'pets', name: '반려동물', emoji: '🐶', color: '#9b7bff', tint: 'rgba(155,123,255,.15)' },
    { id: 'docs', name: '문서·메모', emoji: '📄', color: '#25b58a', tint: 'rgba(37,181,138,.14)' },
    { id: 'night', name: '야경·밤', emoji: '🌃', color: '#4a5bd6', tint: 'rgba(74,91,214,.16)' },
    { id: 'etc', name: '기타', emoji: '✨', color: '#8a94a6', tint: 'rgba(138,148,166,.15)' },
  ];
  const CAT_MAP = {};
  CATS.forEach((c) => (CAT_MAP[c.id] = c));

  const REASONS = {
    blur: { label: '흔들림', emoji: '💫', color: '#ff8a3d' },
    dup: { label: '중복·유사', emoji: '👯', color: '#7c5cff' },
    dark: { label: '어두움', emoji: '🌑', color: '#3e4c9a' },
  };

  /* ---------- 유틸 ---------- */
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));
  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const pad2 = (n) => String(n).padStart(2, '0');
  const catById = (id) => CAT_MAP[id] || CAT_MAP.etc;

  function escapeHtml(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtBytes(b) {
    b = Number(b) || 0;
    if (b >= 1073741824) return (b / 1073741824).toFixed(2) + ' GB';
    if (b >= 1048576) return (b / 1048576).toFixed(1) + ' MB';
    if (b >= 1024) return Math.round(b / 1024) + ' KB';
    return Math.max(0, Math.round(b)) + ' B';
  }
  function fmtDateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }
  function fmtDateKo(key) {
    const [y, m, d] = key.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const wd = ['일', '월', '화', '수', '목', '금', '토'][dt.getDay()];
    return { main: m + '월 ' + d + '일', sub: y + '년 · ' + wd + '요일', full: y + '년 ' + m + '월 ' + d + '일 (' + wd + ')' };
  }
  function sanitizeName(name) {
    return String(name || 'photo.jpg').replace(/[\\/:*?"<>|]/g, '_').slice(0, 120) || 'photo.jpg';
  }
  function isImageFile(f) {
    if (!f) return false;
    if (f.type && f.type.indexOf('image/') === 0) return true;
    return /\.(jpe?g|png|webp|gif|bmp|avif|heic|heif)$/i.test(f.name || '');
  }

  /* ---------- 상태 ---------- */
  const state = {
    photos: [],
    nextId: 1,
    tab: 'folders',
    analyzing: false,
    queue: [],
    generation: 0,
    ai: { status: 'loading', progress: 0, model: null, error: null },
    aiSettled: null,
    dirty: { all: true, delete: true, dates: true },
    delShownBytes: 0,
    folderStats: {},
    fsSupported: typeof window.showDirectoryPicker === 'function',
  };
  const folderEls = {};
  let els = {};
  let flushScheduled = false;

  /* ---------- DOM 참조 ---------- */
  function grabEls() {
    els = {
      aiStatus: $('#aiStatus'), aiStatusText: $('#aiStatusText'), aiProgressBar: $('#aiProgressBar'),
      hero: $('#hero'), pickBtn: $('#pickBtn'), sampleBtn: $('#sampleBtn'), fileInput: $('#fileInput'), dropzone: $('#dropzone'),
      addMoreBtn: $('#addMoreBtn'),
      workspace: $('#workspace'), sumCount: $('#sumCount'), sumSize: $('#sumSize'), sumAi: $('#sumAi'), sumScan: $('#sumScan'),
      exportBtn: $('#exportBtn'), resetBtn: $('#resetBtn'),
      tabs: $$('.tab'),
      panelFolders: $('#panel-folders'), panelAll: $('#panel-all'), panelDelete: $('#panel-delete'), panelDates: $('#panel-dates'),
      stage: $('#stage'), stageTitle: $('#stageTitle'), stageSub: $('#stageSub'), stageCount: $('#stageCount'), stageBar: $('#stageBar'),
      inbox: $('#inbox'), stageDoneActions: $('#stageDoneActions'), goDeleteBtn: $('#goDeleteBtn'), goExportBtn: $('#goExportBtn'),
      foldersGrid: $('#foldersGrid'),
      allSub: $('#allSub'), allGrid: $('#allGrid'),
      delHero: $('#delHero'), delHeroSize: $('#delHeroSize'), delHeroCount: $('#delHeroCount'), delHeroTotal: $('#delHeroTotal'), delBar: $('#delBar'),
      delAllKeepBtn: $('#delAllKeepBtn'), delAllDeleteBtn: $('#delAllDeleteBtn'), delGrid: $('#delGrid'), delEmpty: $('#delEmpty'),
      tabAllCount: $('#tabAllCount'), tabDelCount: $('#tabDelCount'),
      datesWrap: $('#datesWrap'),
      exportModal: $('#exportModal'), exportPreview: $('#exportPreview'), optIncludeDelete: $('#optIncludeDelete'), optFolders: $('#optFolders'),
      exportProgress: $('#exportProgress'), exportBar: $('#exportBar'), exportStatus: $('#exportStatus'),
      zipBtn: $('#zipBtn'), fsBtn: $('#fsBtn'), fsNote: $('#fsNote'),
      folderModal: $('#folderModal'), folderModalTitle: $('#folderModalTitle'), folderModalSub: $('#folderModalSub'), folderModalGrid: $('#folderModalGrid'),
      lightbox: $('#lightbox'), lightboxImg: $('#lightboxImg'), lightboxMeta: $('#lightboxMeta'), lightboxClose: $('#lightboxClose'),
      toast: $('#toast'),
    };
  }

  /* ---------- 토스트 ---------- */
  let toastTimer = null;
  function showToast(msg) {
    if (!els.toast) return;
    els.toast.textContent = msg;
    els.toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => els.toast.classList.remove('show'), 2800);
  }

  /* ---------- 로컬 AI ---------- */
  function setAiUI(status, pct, text) {
    els.aiStatus.dataset.state = status;
    els.aiStatusText.textContent = text;
    els.aiProgressBar.style.width = Math.max(0, Math.min(100, pct)) + '%';
    if (els.sumAi) {
      els.sumAi.classList.remove('ai-ready', 'ai-fallback');
      if (status === 'ready') { els.sumAi.textContent = '🤖 로컬 AI 준비 완료'; els.sumAi.classList.add('ai-ready'); }
      else if (status === 'fallback') { els.sumAi.textContent = '🧠 규칙 기반 모드 (AI 오프라인)'; els.sumAi.classList.add('ai-fallback'); }
      else { els.sumAi.textContent = '🤖 로컬 AI 준비 중…'; }
    }
  }

  async function initAI() {
    state.ai.status = 'loading';
    let p = 0;
    const timer = setInterval(() => {
      p = Math.min(96, p + (97 - p) * 0.055 + 0.5);
      state.ai.progress = Math.round(p);
      setAiUI('loading', p, '로컬 AI 모델 준비 중… ' + Math.round(p) + '%');
    }, 180);
    try {
      if (!window.tf || !window.mobilenet) throw new Error('TensorFlow.js를 불러오지 못했어요');
      try { await window.tf.ready(); } catch (e) {}
      const modelUrl = new URL('models/mobilenet/model.json', document.baseURI).href;
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('모델 로딩 시간 초과')), 120000));
      const model = await Promise.race([
        window.mobilenet.load({ version: 2, alpha: 1.0, modelUrl, inputRange: [0, 1] }),
        timeout,
      ]);
      clearInterval(timer);
      state.ai.model = model;
      state.ai.status = 'ready';
      state.ai.progress = 100;
      setAiUI('ready', 100, '로컬 AI 준비 완료 · MobileNet v2 (기기 내 실행)');
    } catch (err) {
      clearInterval(timer);
      state.ai.status = 'fallback';
      state.ai.progress = 100;
      state.ai.error = String((err && err.message) || err);
      setAiUI('fallback', 100, '로컬 AI 오프라인 · EXIF·색상·밝기 규칙 기반으로 동작');
      showToast('로컬 AI 모델을 불러오지 못해 규칙 기반 분석으로 자동 전환했어요');
    }
    return state.ai.status;
  }

  async function classifyPhoto(photo) {
    if (state.ai.status !== 'ready' || !state.ai.model) return null;
    try {
      const preds = await state.ai.model.classify(photo.thumbCanvas, 5);
      return preds.map((pr) => ({ className: pr.className, probability: pr.probability }));
    } catch (e) {
      return null;
    }
  }

  /* ---------- 폴더 카드 ---------- */
  function buildFolderCards() {
    els.foldersGrid.innerHTML = '';
    const del = document.createElement('button');
    del.type = 'button';
    del.className = 'folder-card delete-card';
    del.dataset.folder = 'delete';
    del.innerHTML =
      '<span class="dc-icon">🗑️</span>' +
      '<div class="dc-mid">' +
        '<div class="dc-title">삭제 추천 <span class="fc-count" data-count>0</span></div>' +
        '<div class="dc-sub">흔들림 · 중복·유사 · 어두움을 모아요</div>' +
      '</div>' +
      '<div class="dc-stack fc-stack" data-stack></div>' +
      '<div class="dc-stat"><span class="dc-stat-label">확보 가능 용량</span><span class="dc-stat-value" data-size>0 KB</span></div>';
    del.addEventListener('click', () => switchTab('delete'));
    els.foldersGrid.appendChild(del);
    els.deleteCard = del;

    for (const cat of CATS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'folder-card';
      b.dataset.folder = cat.id;
      b.style.setProperty('--c', cat.color);
      b.style.setProperty('--tint', cat.tint);
      b.innerHTML =
        '<div class="fc-head"><span class="fc-emoji">' + cat.emoji + '</span><span class="fc-count" data-count>0</span></div>' +
        '<div class="fc-stack" data-stack></div>' +
        '<div class="fc-name">' + cat.name + '</div>' +
        '<div class="fc-sub" data-size>0 KB</div>';
      b.addEventListener('click', () => openFolderModal(cat.id));
      els.foldersGrid.appendChild(b);
      folderEls[cat.id] = b;
    }
  }

  function bumpFolderCard(el) {
    if (!el) return;
    el.classList.remove('bump');
    void el.offsetWidth;
    el.classList.add('bump');
  }

  function addStackThumb(card, photo) {
    if (!card) return;
    const stack = card.querySelector('[data-stack]');
    if (!stack) return;
    const img = document.createElement('img');
    img.className = 'stack-thumb';
    img.src = photo.thumbUrl;
    img.alt = '';
    stack.appendChild(img);
    while (stack.children.length > 3) stack.removeChild(stack.firstChild);
  }

  function refreshFolderCards() {
    const stats = {};
    for (const c of CATS) stats[c.id] = { count: 0, bytes: 0 };
    let delCount = 0;
    for (const p of state.photos) {
      if (!p.result) continue;
      if (p.result.flags.length) { delCount++; continue; }
      const s = stats[p.result.category];
      if (s) { s.count++; s.bytes += p.size; }
    }
    state.folderStats = stats;
    for (const c of CATS) {
      const el = folderEls[c.id];
      if (!el) continue;
      el.querySelector('[data-count]').textContent = stats[c.id].count;
      el.querySelector('[data-size]').textContent = fmtBytes(stats[c.id].bytes);
    }
    if (els.deleteCard) els.deleteCard.querySelector('[data-count]').textContent = delCount;
  }

  /* ---------- 셀렉터 ---------- */
  function getFlagged() {
    return state.photos.filter((p) => p.result && p.result.flags.length);
  }
  function getProcessed() {
    return state.photos.filter((p) => p.result);
  }

  /* ---------- 숫자 트윈 ---------- */
  function tweenNumber(from, to, cb, ms) {
    ms = ms || 560;
    const t0 = performance.now();
    function frame(t) {
      const k = Math.min(1, (t - t0) / ms);
      const e = 1 - Math.pow(1 - k, 3);
      cb(from + (to - from) * e);
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- 삭제 추천 통계 ---------- */
  function refreshDeleteStats(animate) {
    const flagged = getFlagged();
    const planned = flagged.filter((p) => p.decision !== 'keep');
    const bytes = planned.reduce((s, p) => s + p.size, 0);
    const prev = state.delShownBytes;
    state.delShownBytes = bytes;
    const apply = (v) => {
      const s = fmtBytes(v);
      els.delHeroSize.textContent = s;
      if (els.deleteCard) {
        const e = els.deleteCard.querySelector('[data-size]');
        if (e) e.textContent = s;
      }
    };
    if (animate && prev !== bytes) {
      tweenNumber(prev, bytes, apply, 620);
      els.delHeroSize.classList.remove('bump');
      void els.delHeroSize.offsetWidth;
      els.delHeroSize.classList.add('bump');
      if (els.deleteCard) {
        els.deleteCard.classList.remove('hit');
        void els.deleteCard.offsetWidth;
        els.deleteCard.classList.add('hit');
      }
    } else {
      apply(bytes);
    }
    els.delHeroCount.textContent = planned.length + '장';
    els.delHeroTotal.textContent = '추천 ' + flagged.length + '장 중 ' + planned.length + '장 삭제 예정';
    els.delBar.style.width = flagged.length ? Math.round((planned.length / flagged.length) * 100) + '%' : '0%';
    els.tabDelCount.textContent = planned.length ? String(planned.length) : '';
  }

  /* ---------- 떠오르는 금액 칩 ---------- */
  function spawnFloatChip(text, x, y, kind) {
    const chip = document.createElement('div');
    chip.className = 'float-chip ' + (kind || 'gain');
    chip.textContent = text;
    chip.style.left = x + 'px';
    chip.style.top = y + 'px';
    document.body.appendChild(chip);
    setTimeout(() => chip.remove(), 1100);
  }

  /* ---------- 요약 ---------- */
  function updateSummary() {
    const total = state.photos.length;
    const done = state.photos.filter((p) => p.result).length;
    els.sumCount.textContent = total;
    els.sumSize.textContent = fmtBytes(state.photos.reduce((s, p) => s + p.size, 0));
    els.tabAllCount.textContent = done ? String(done) : '';
    if (state.analyzing) {
      els.sumScan.textContent = '⏳ 분석 중 ' + done + '/' + total;
    } else if (total) {
      els.sumScan.textContent = '✅ 분석 완료 ' + done + '장';
    } else {
      els.sumScan.textContent = '⏳ 분석 중';
    }
  }

  function updateStageUI() {
    const total = state.photos.length;
    const done = state.photos.filter((p) => p.result).length;
    els.stageCount.textContent = done + ' / ' + total;
    els.stageBar.style.width = total ? Math.round((done / total) * 100) + '%' : '0%';
  }

  function setStageState(mode) {
    if (mode === 'scanning') {
      els.stage.classList.remove('done');
      els.stageTitle.textContent = '사진을 분석하고 있어요';
      els.stageSub.textContent = state.ai.status === 'ready'
        ? '로컬 AI가 한 장씩 살펴보는 중…'
        : state.ai.status === 'loading' ? '로컬 AI 모델을 내려받는 중이에요… (기기 안에서 처리)' : '규칙 기반으로 한 장씩 살펴보는 중…';
      els.stageDoneActions.hidden = true;
    } else if (mode === 'done') {
      const done = state.photos.filter((p) => p.result).length;
      const flagged = getFlagged().length;
      els.stage.classList.add('done');
      els.stageTitle.textContent = done ? '정리 완료! ✨' : '사진을 기다리고 있어요';
      els.stageSub.textContent = done
        ? done + '장을 살폈어요' + (flagged ? ' · 삭제 추천 ' + flagged + '장 발견' : '') + ' · 폴더를 눌러 모아진 사진을 확인해 보세요.'
        : '사진을 선택하거나 샘플로 체험해 보세요.';
      els.stageDoneActions.hidden = done === 0;
      els.goDeleteBtn.classList.toggle('hidden', flagged === 0);
      els.goDeleteBtn.textContent = '🗑️ 삭제 추천 확인하기' + (flagged ? ' (' + flagged + ')' : '');
    }
  }

  /* ---------- 탭 ---------- */
  function switchTab(tab) {
    state.tab = tab;
    els.tabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === tab));
    const map = { folders: els.panelFolders, all: els.panelAll, delete: els.panelDelete, dates: els.panelDates };
    for (const k in map) map[k].classList.toggle('hidden', k !== tab);
    if (tab === 'all') { state.dirty.all = false; renderAllTab(); }
    if (tab === 'delete') { state.dirty.delete = false; renderDeleteTab(); }
    if (tab === 'dates') { state.dirty.dates = false; renderDatesTab(); }
  }

  function scheduleFlush() {
    if (flushScheduled) return;
    flushScheduled = true;
    requestAnimationFrame(() => {
      flushScheduled = false;
      if (state.tab === 'all' && state.dirty.all) { state.dirty.all = false; renderAllTab(); }
      if (state.tab === 'delete' && state.dirty.delete) { state.dirty.delete = false; renderDeleteTab(); }
      if (state.tab === 'dates' && state.dirty.dates) { state.dirty.dates = false; renderDatesTab(); }
    });
  }
  function invalidateAll() {
    state.dirty.all = state.dirty.delete = state.dirty.dates = true;
    scheduleFlush();
  }
  function invalidate() {
    for (let i = 0; i < arguments.length; i++) state.dirty[arguments[i]] = true;
    scheduleFlush();
  }

  /* ---------- 사진 카드 ---------- */
  function reasonBadgesHtml(flags) {
    return flags.map((f) => {
      const r = REASONS[f.type] || { label: f.label, emoji: '•' };
      return '<span class="badge ' + f.type + '">' + r.emoji + ' ' + r.label + '</span>';
    }).join('');
  }

  function buildPhotoCard(photo) {
    const r = photo.result;
    const cat = catById(r.category);
    const isPlannedDel = r.flags.length > 0 && photo.decision !== 'keep';
    const card = document.createElement('div');
    card.className = 'photo-card';
    card.innerHTML =
      '<img src="' + photo.thumbUrl + '" alt="' + escapeHtml(photo.name) + '" loading="lazy">' +
      '<span class="pc-cat">' + cat.emoji + ' ' + cat.name + '</span>' +
      (isPlannedDel ? '<span class="pc-del">삭제 예정</span>' : '') +
      '<div class="pc-badges">' + reasonBadgesHtml(r.flags) + '</div>' +
      '<span class="pc-size">' + fmtBytes(photo.size) + '</span>';
    card.addEventListener('click', () => openLightbox(photo));
    return card;
  }

  function renderAllTab() {
    const list = getProcessed();
    const bytes = list.reduce((s, p) => s + p.size, 0);
    els.allSub.textContent = list.length + '장 · ' + fmtBytes(bytes) + (state.analyzing ? ' · 분석 진행 중…' : '');
    els.allGrid.innerHTML = '';
    for (const p of list) els.allGrid.appendChild(buildPhotoCard(p));
  }

  function applyToggleLabel(btn, decision) {
    if (!btn) return;
    const keep = decision === 'keep';
    btn.innerHTML = keep ? '🌿 남기기' : '🗑️ 삭제 예정';
    btn.setAttribute('aria-pressed', keep ? 'false' : 'true');
  }

  function buildDeleteCard(photo) {
    const card = document.createElement('div');
    card.className = 'del-card' + (photo.decision === 'keep' ? ' kept' : '') + (photo._fresh ? ' enter' : '');
    photo._fresh = false;
    card.dataset.id = photo.id;
    card.innerHTML =
      '<div class="dc-thumb">' +
        '<img src="' + photo.thumbUrl + '" alt="' + escapeHtml(photo.name) + '" loading="lazy">' +
        '<div class="dc-thumb-badges">' + reasonBadgesHtml(photo.result.flags) + '</div>' +
        '<span class="dc-thumb-size">' + fmtBytes(photo.size) + '</span>' +
      '</div>' +
      '<div class="dc-body">' +
        '<div class="dc-name">' + escapeHtml(photo.name) + '</div>' +
        '<button class="del-toggle" type="button"></button>' +
      '</div>';
    const btn = card.querySelector('.del-toggle');
    applyToggleLabel(btn, photo.decision);
    btn.addEventListener('click', (e) => {
      e.stopPropagation();
      setDecision(photo, photo.decision === 'keep' ? 'delete' : 'keep');
    });
    card.querySelector('.dc-thumb').addEventListener('click', () => openLightbox(photo));
    return card;
  }

  function renderDeleteTab() {
    const flagged = getFlagged().slice().sort((a, b) => b.size - a.size);
    els.delGrid.innerHTML = '';
    for (const p of flagged) els.delGrid.appendChild(buildDeleteCard(p));
    els.delGrid.classList.toggle('hidden', flagged.length === 0);
    els.delEmpty.classList.toggle('hidden', flagged.length > 0);
    refreshDeleteStats(false);
  }

  function setDecision(photo, decision) {
    if (photo.decision === decision) return;
    photo.decision = decision;
    const card = els.delGrid.querySelector('.del-card[data-id="' + photo.id + '"]');
    if (card) {
      card.classList.toggle('kept', decision === 'keep');
      applyToggleLabel(card.querySelector('.del-toggle'), decision);
      card.classList.remove('toggled');
      void card.offsetWidth;
      card.classList.add('toggled');
    }
    refreshDeleteStats(true);
    const base = card || els.delHero;
    const rect = base.getBoundingClientRect();
    spawnFloatChip(
      (decision === 'keep' ? '−' : '+') + fmtBytes(photo.size),
      rect.left + rect.width / 2,
      Math.max(50, rect.top + 12),
      decision === 'keep' ? 'keep' : 'gain'
    );
    invalidate('all', 'dates');
  }

  function bulkDecision(decision) {
    for (const p of getFlagged()) p.decision = decision;
    $$('.del-card', els.delGrid).forEach((card) => {
      const p = state.photos.find((x) => x.id === Number(card.dataset.id));
      if (!p) return;
      card.classList.toggle('kept', p.decision === 'keep');
      applyToggleLabel(card.querySelector('.del-toggle'), p.decision);
    });
    refreshDeleteStats(true);
    invalidate('all', 'dates');
  }

  function renderDatesTab() {
    const list = getProcessed();
    const groups = new Map();
    for (const p of list) {
      const k = fmtDateKey(p.date || new Date());
      if (!groups.has(k)) groups.set(k, []);
      groups.get(k).push(p);
    }
    const keys = Array.from(groups.keys()).sort().reverse();
    els.datesWrap.innerHTML = '';
    if (!keys.length) {
      els.datesWrap.innerHTML = '<div class="empty-state glass-card"><div class="empty-emoji">🗓️</div><h3>아직 정리된 사진이 없어요</h3><p>사진을 불러오면 날짜별로 묶어서 보여 드려요.</p></div>';
      return;
    }
    for (const k of keys) {
      const arr = groups.get(k).sort((a, b) => (b.date - a.date) || (a.id - b.id));
      const dk = fmtDateKo(k);
      const bytes = arr.reduce((s, p) => s + p.size, 0);
      const g = document.createElement('section');
      g.className = 'date-group glass-card';
      g.innerHTML =
        '<div class="dg-head"><div class="dg-date">' + dk.main + '<small>' + dk.sub + '</small></div>' +
        '<div class="dg-meta">' + arr.length + '장 · ' + fmtBytes(bytes) + '</div></div>' +
        '<div class="photo-grid"></div>';
      const grid = g.querySelector('.photo-grid');
      for (const p of arr) grid.appendChild(buildPhotoCard(p));
      els.datesWrap.appendChild(g);
    }
  }

  /* ---------- 인박스(스캔 트레이) ---------- */
  function appendInboxItem(photo) {
    const item = document.createElement('div');
    item.className = 'inbox-item';
    item.dataset.id = photo.id;
    item.innerHTML = '<img src="' + photo.thumbUrl + '" alt=""><span class="scan-line"></span><div class="verdict-badges"></div>';
    els.inbox.appendChild(item);
  }

  function renderInboxVerdict(itemEl, photo) {
    if (!itemEl) return;
    const vb = itemEl.querySelector('.verdict-badges');
    if (!vb) return;
    vb.innerHTML = '';
    if (photo.result.flags.length) {
      vb.innerHTML = reasonBadgesHtml(photo.result.flags);
    } else {
      const cat = catById(photo.result.category);
      const chip = document.createElement('span');
      chip.className = 'cat-chip-mini';
      chip.textContent = cat.emoji + ' ' + cat.name;
      const old = itemEl.querySelector('.cat-chip-mini');
      if (old) old.remove();
      itemEl.appendChild(chip);
    }
  }

  /* ---------- 날아가는 애니메이션 ---------- */
  function flyPhoto(photo, targetEl, opts) {
    opts = opts || {};
    const srcEl = opts.sourceEl;
    if (!srcEl || !targetEl) return;
    const from = srcEl.getBoundingClientRect();
    const to = targetEl.getBoundingClientRect();
    if (!from.width || !from.height || !to.width || !to.height) return;

    const size = Math.max(48, Math.min(84, from.width || 74));
    const flyer = document.createElement('div');
    flyer.className = 'flyer' + (opts.variant ? ' ' + opts.variant : '');
    flyer.style.left = from.left + 'px';
    flyer.style.top = from.top + 'px';
    flyer.style.width = size + 'px';
    flyer.style.height = size + 'px';
    const img = document.createElement('img');
    img.src = photo.thumbUrl;
    img.alt = '';
    flyer.appendChild(img);
    if (opts.chipHtml) {
      const chip = document.createElement('span');
      chip.className = 'flyer-badge';
      chip.textContent = opts.chipHtml;
      flyer.appendChild(chip);
    }
    document.body.appendChild(flyer);

    const fromCx = from.left + from.width / 2;
    const fromCy = from.top + from.height / 2;
    const toCx = to.left + to.width / 2;
    const toCy = to.top + Math.min(to.height * 0.42, 110);
    const dx = toCx - fromCx;
    const dy = toCy - fromCy;
    const arc = Math.min(120, Math.max(40, Math.abs(dx) * 0.16 + 40));
    const midX = dx * 0.5;
    const midY = dy * 0.35 - arc;
    const dir = dx >= 0 ? 1 : -1;
    const endScale = Math.max(0.26, Math.min(0.56, (Math.min(to.width, to.height) * 0.2) / size));
    const dur = opts.duration || 640;
    const cleanup = () => { if (flyer.parentNode) flyer.remove(); };

    try {
      const anim = flyer.animate([
        { transform: 'translate(0px, 0px) rotate(0deg) scale(1)', opacity: 1, offset: 0 },
        { transform: 'translate(' + midX + 'px, ' + midY + 'px) rotate(' + (-14 * dir) + 'deg) scale(1.14)', opacity: 1, offset: 0.55 },
        { transform: 'translate(' + dx + 'px, ' + dy + 'px) rotate(' + (10 * dir) + 'deg) scale(' + endScale + ')', opacity: 0.15, offset: 1 },
      ], { duration: dur, easing: 'cubic-bezier(.25,.85,.3,1)', fill: 'forwards' });
      if (anim.finished) anim.finished.then(cleanup).catch(cleanup);
      else setTimeout(cleanup, dur);
    } catch (e) {
      setTimeout(cleanup, dur);
    }
  }

  /* ---------- 분석 파이프라인 ---------- */
  async function addFiles(fileList) {
    const files = Array.from(fileList || []).filter(isImageFile);
    if (!files.length) { showToast('사진 파일을 찾지 못했어요'); return; }
    enterWorkspace();
    switchTab('folders');
    let added = 0;
    for (const file of files) {
      const gen = state.generation;
      const photo = {
        id: state.nextId++,
        file: file,
        name: file.name || ('사진_' + state.nextId + '.jpg'),
        size: file.size || 0,
        date: new Date(file.lastModified || Date.now()),
        result: null,
        decision: 'delete',
        thumbUrl: null,
        thumbCanvas: null,
        _fresh: false,
      };
      try {
        const bmp = await PA.fileToBitmap(file);
        const thumb = PA.makeThumb(bmp);
        photo.thumbUrl = thumb.url;
        photo.thumbCanvas = thumb.canvas;
        photo.width = thumb.width;
        photo.height = thumb.height;
        if (bmp && bmp.close) { try { bmp.close(); } catch (e) {} }
        if (gen !== state.generation) return;
        // EXIF 촬영일 (비동기, 있으면 날짜 갱신)
        PA.readDate(file).then((d) => {
          if (d && photo.date && Math.abs(d.getTime() - photo.date.getTime()) > 1000) {
            photo.date = d;
            invalidate('dates');
          }
        });
        state.photos.push(photo);
        appended(photo);
        added++;
      } catch (e) {
        showToast('‘' + (file.name || '사진') + '’은(는) 열 수 없는 형식이에요');
      }
    }
    if (!added) {
      if (!state.photos.length) exitWorkspace();
      return;
    }
    updateSummary();
    updateStageUI();
    refreshFolderCards();
    invalidateAll();
    runQueue();

    function appended(photo) {
      appendInboxItem(photo);
      state.queue.push(photo.id);
    }
  }

  async function runQueue() {
    if (state.analyzing) return;
    state.analyzing = true;
    const gen = state.generation;
    setStageState('scanning');
    updateSummary();
    try {
      while (state.queue.length) {
        if (gen !== state.generation) break;
        const id = state.queue.shift();
        const photo = state.photos.find((p) => p.id === id);
        if (!photo) continue;
        await processPhoto(photo, gen);
      }
    } finally {
      if (gen === state.generation) {
        state.analyzing = false;
        setStageState('done');
        updateSummary();
        updateStageUI();
        invalidateAll();
      }
    }
  }

  async function processPhoto(photo, gen) {
    const itemEl = els.inbox.querySelector('.inbox-item[data-id="' + photo.id + '"]');
    if (itemEl) itemEl.classList.add('scanning');
    const total = state.photos.length;
    const remaining = state.queue.length + 1;
    els.stageCount.textContent = Math.max(1, total - remaining + 1) + ' / ' + total + ' 분석 중';

    const pace = Math.min(1, 15 / Math.max(total, 15));
    const scanMs = Math.max(80, 340 * pace);
    const verdictMs = Math.max(50, 190 * pace);
    const flyMs = Math.max(260, 640 * Math.sqrt(pace));

    if (state.ai.status === 'loading' && state.aiSettled) {
      els.stageSub.textContent = '로컬 AI 모델을 내려받는 중이에요… (기기 안에서 처리)';
      await state.aiSettled;
      if (gen !== state.generation) return;
      els.stageSub.textContent = '로컬 AI가 한 장씩 살펴보는 중…';
    }

    const scanStart = Date.now();
    await sleep(scanMs);
    if (gen !== state.generation) return;

    // 1) 지표 계산 (기기 안)
    const metrics = PA.computeMetrics(photo.thumbCanvas);
    const prev = state.photos.filter((p) => p.result && p.id !== photo.id)
      .map((p) => ({ id: p.id, metrics: p.result.metrics }));
    const flagRes = PA.detectFlags(metrics, prev);
    // 2) 로컬 AI 분류
    const preds = await classifyPhoto(photo);
    if (gen !== state.generation) return;
    const cat = PA.decideCategory(metrics, preds);
    const aiTop = preds && preds.length
      ? { label: String(preds[0].className).split(',')[0], prob: +preds[0].probability.toFixed(3) }
      : null;

    photo.result = {
      metrics: metrics,
      category: cat.category,
      confidence: cat.confidence,
      scores: cat.score,
      flags: flagRes.flags,
      dupOf: flagRes.dupOf,
      dupInfo: flagRes.dupInfo || null,
      aiTop: aiTop,
      usedAi: !!preds,
    };
    photo._fresh = true;

    const isDelete = flagRes.flags.length > 0;
    const targetEl = isDelete ? els.deleteCard : folderEls[cat.category];

    // 3) 판정 배지 표시 (스캔 라인 유지)
    renderInboxVerdict(itemEl, photo);
    const minShow = scanStart + scanMs + verdictMs - Date.now();
    if (minShow > 0) await sleep(minShow);
    if (gen !== state.generation) return;

    // 4) 폴더로 날아가는 애니메이션
    const chipHtml = isDelete ? '🗑 ' + flagRes.flags.map((f) => f.label).join('·') : '';
    flyPhoto(photo, targetEl, {
      sourceEl: itemEl,
      duration: flyMs,
      variant: isDelete ? 'delete-flyer' : '',
      chipHtml: chipHtml,
    });
    if (itemEl) itemEl.classList.add('flying');
    await sleep(flyMs);
    if (gen !== state.generation) return;
    if (itemEl) itemEl.remove();

    // 5) 폴더 카드 갱신
    if (isDelete) {
      photo.decision = 'delete';
      addStackThumb(els.deleteCard, photo);
    } else {
      bumpFolderCard(targetEl);
      addStackThumb(targetEl, photo);
    }
    refreshFolderCards();
    const cardForCount = isDelete ? els.deleteCard : targetEl;
    if (cardForCount) {
      const cnt = cardForCount.querySelector('[data-count]');
      if (cnt) { cnt.classList.remove('pop'); void cnt.offsetWidth; cnt.classList.add('pop'); }
    }
    refreshDeleteStats(true);

    if (isDelete) {
      const rect = els.deleteCard.getBoundingClientRect();
      spawnFloatChip('+' + fmtBytes(photo.size), rect.left + rect.width / 2, Math.max(56, rect.top + 16), 'gain');
    }

    updateSummary();
    updateStageUI();
    invalidateAll();
    void cardForCount;
  }

  /* ---------- 워크스페이스 전환 ---------- */
  function enterWorkspace() {
    els.hero.classList.add('hidden');
    els.workspace.classList.remove('hidden');
    els.addMoreBtn.classList.remove('hidden');
  }
  function exitWorkspace() {
    els.workerResetCleanup();
    els.hero.classList.remove('hidden');
    els.workspace.classList.add('hidden');
    els.addMoreBtn.classList.add('hidden');
  }

  function resetApp() {
    if (!confirm('정리 중인 사진과 결과를 모두 지우고 처음 화면으로 돌아갈까요?\n(원본 파일은 그대로 남아 있어요)')) return;
    state.generation++;
    state.photos = [];
    state.queue = [];
    state.nextId = 1;
    state.analyzing = false;
    state.delShownBytes = 0;
    els.inbox.innerHTML = '';
    buildFolderCards();
    refreshFolderCards();
    refreshDeleteStats(false);
    els.stage.classList.remove('done');
    els.stageTitle.textContent = '사진을 분석할 준비 중…';
    els.stageSub.textContent = '로컬 AI가 한 장씩 살펴보는 중…';
    els.stageCount.textContent = '0 / 0';
    els.stageBar.style.width = '0%';
    els.stageDoneActions.hidden = true;
    els.allGrid.innerHTML = '';
    els.delGrid.innerHTML = '';
    els.datesWrap.innerHTML = '';
    switchTab('folders');
    updateSummary();
    exitWorkspace();
  }

  /* ---------- 모달 ---------- */
  function openModal(id) { document.getElementById(id).classList.remove('hidden'); }
  function closeModal(id) { document.getElementById(id).classList.add('hidden'); }

  function openFolderModal(catId) {
    const cat = catById(catId);
    const list = state.photos.filter((p) => p.result && !p.result.flags.length && p.result.category === catId);
    els.folderModalTitle.textContent = cat.emoji + ' ' + cat.name;
    els.folderModalSub.textContent = list.length
      ? list.length + '장 · ' + fmtBytes(list.reduce((s, p) => s + p.size, 0)) + ' — 사진을 누르면 크게 볼 수 있어요.'
      : '아직 이 폴더에 담긴 사진이 없어요.';
    els.folderModalGrid.innerHTML = '';
    list.forEach((p) => els.folderModalGrid.appendChild(buildPhotoCard(p)));
    openModal('folderModal');
  }

  function openLightbox(photo) {
    const r = photo.result;
    if (!r) return;
    const cat = catById(r.category);
    els.lightboxImg.src = photo.thumbUrl;
    els.lightboxImg.alt = photo.name;
    const flags = reasonBadgesHtml(r.flags);
    const aiTxt = r.aiTop
      ? 'AI 인식: ' + escapeHtml(r.aiTop.label) + ' (' + Math.round(r.aiTop.prob * 100) + '%)'
      : 'AI 오프라인 · 규칙 기반 분류';
    const dupTxt = r.dupOf ? ' · 비슷한 사진이 먼저 있어요' : '';
    els.lightboxMeta.innerHTML =
      '<b>' + escapeHtml(photo.name) + '</b><br>' +
      fmtDateKo(fmtDateKey(photo.date)).full + ' · ' + fmtBytes(photo.size) + ' · ' + cat.emoji + ' ' + cat.name + '<br>' +
      aiTxt + dupTxt +
      (r.flags.length ? '<div class="lm-badges">삭제 추천 사유 ' + flags + '</div>' : '');
    els.lightbox.classList.remove('hidden');
  }

  /* ---------- 내보내기 ---------- */
  function computeExportPlan() {
    const includeDelete = els.optIncludeDelete.checked;
    const byFolder = els.optFolders.checked;
    const items = [];
    const folders = {};
    const usedPaths = new Set();
    for (const p of state.photos) {
      if (!p.result) continue;
      const isPlannedDelete = p.result.flags.length > 0 && p.decision !== 'keep';
      let folder;
      if (isPlannedDelete) {
        if (!includeDelete) continue;
        folder = byFolder ? '삭제 추천' : '정리된 사진';
      } else {
        folder = byFolder ? catById(p.result.category).name : '정리된 사진';
      }
      let name = sanitizeName(p.name);
      let path = folder + '/' + name;
      if (usedPaths.has(path)) {
        const dot = name.lastIndexOf('.');
        const base = dot > 0 ? name.slice(0, dot) : name;
        const ext = dot > 0 ? name.slice(dot) : '';
        let n = 2;
        while (usedPaths.has(folder + '/' + base + '_' + n + ext)) n++;
        name = base + '_' + n + ext;
        path = folder + '/' + name;
      }
      usedPaths.add(path);
      items.push({ photo: p, folder: folder, exportName: name });
      if (!folders[folder]) folders[folder] = { count: 0, bytes: 0 };
      folders[folder].count++;
      folders[folder].bytes += p.size;
    }
    return { items: items, folders: folders, includeDelete: includeDelete, byFolder: byFolder };
  }

  function folderEmoji(name) {
    for (const c of CATS) if (c.name === name) return c.emoji;
    if (name === '삭제 추천') return '🗑️';
    return '📁';
  }

  function updateExportPreview() {
    const plan = computeExportPlan();
    els.exportPreview.innerHTML = '';
    const names = Object.keys(plan.folders).sort((a, b) => {
      if (a === '삭제 추천') return 1;
      if (b === '삭제 추천') return -1;
      return 0;
    });
    if (!names.length) {
      els.exportPreview.innerHTML = '<div class="ep-item" style="grid-column:1/-1">내보낼 사진이 없어요</div>';
      return;
    }
    for (const name of names) {
      const f = plan.folders[name];
      const div = document.createElement('div');
      div.className = 'ep-item' + (name === '삭제 추천' ? ' del' : '');
      div.innerHTML = '<span class="ep-emoji">' + folderEmoji(name) + '</span><span>' + escapeHtml(name) + '</span><span class="ep-count">' + f.count + '장</span>';
      els.exportPreview.appendChild(div);
    }
    const total = plan.items.length;
    const bytes = plan.items.reduce((s, it) => s + it.photo.size, 0);
    const sum = document.createElement('div');
    sum.className = 'ep-item';
    sum.style.gridColumn = '1/-1';
    sum.innerHTML = '<span class="ep-emoji">📦</span><span>합계</span><span class="ep-count">' + total + '장 · ' + fmtBytes(bytes) + '</span>';
    els.exportPreview.appendChild(sum);
  }

  function buildSummaryText(plan) {
    const lines = [];
    lines.push('포토정리 — 로컬 AI 사진 정리 요약');
    lines.push('생성: ' + new Date().toLocaleString('ko-KR'));
    lines.push('총 ' + plan.items.length + '장 · ' + fmtBytes(plan.items.reduce((s, it) => s + it.photo.size, 0)));
    lines.push('');
    for (const name in plan.folders) {
      lines.push('- ' + name + ': ' + plan.folders[name].count + '장 (' + fmtBytes(plan.folders[name].bytes) + ')');
    }
    lines.push('');
    lines.push('※ 사진은 브라우저(기기) 안에서만 분석·분류되었으며 외부 서버로 전송되지 않았습니다.');
    return lines.join('\n');
  }

  function setExportStatus(text, cls) {
    els.exportStatus.textContent = text;
    els.exportStatus.className = 'export-status' + (cls ? ' ' + cls : '');
  }

  function openExportModal() {
    if (!getProcessed().length) { showToast('먼저 사진을 불러와 주세요'); return; }
    updateExportPreview();
    setExportStatus('');
    els.exportProgress.hidden = true;
    els.exportBar.style.width = '0%';
    els.fsBtn.hidden = !state.fsSupported;
    els.fsNote.textContent = state.fsSupported
      ? 'PC 크롬·엣지에서는 브라우저가 허용한 폴더에 정리된 폴더 구조를 그대로 저장할 수 있어요. (사진은 기기 밖으로 나가지 않아요)'
      : '이 브라우저·기기에서는 폴더 직접 저장이 지원되지 않아요. ZIP 내려받기를 이용해 주세요. (모바일은 ZIP이 간편해요)';
    openModal('exportModal');
  }

  async function exportZip() {
    if (!window.JSZip) {
      setExportStatus('ZIP 라이브러리를 불러오지 못했어요. 인터넷 연결을 확인한 뒤 새로고침해 주세요.', 'err');
      return;
    }
    const plan = computeExportPlan();
    if (!plan.items.length) {
      setExportStatus('내보낼 사진이 없어요. “삭제 예정 사진도 함께 받기”를 켜거나 사진을 추가해 주세요.', 'err');
      return;
    }
    els.zipBtn.disabled = true;
    els.exportProgress.hidden = false;
    els.exportBar.style.width = '0%';
    setExportStatus('ZIP 만드는 중…');
    try {
      const zip = new window.JSZip();
      for (const it of plan.items) {
        zip.file(it.folder + '/' + it.exportName, it.photo.file, { binary: true });
      }
      zip.file('정리요약.txt', buildSummaryText(plan));
      const blob = await zip.generateAsync({ type: 'blob', compression: 'STORE' }, (meta) => {
        els.exportBar.style.width = meta.percent.toFixed(0) + '%';
        setExportStatus('ZIP 만드는 중… ' + meta.percent.toFixed(0) + '%');
      });
      const now = new Date();
      const dname = '포토정리_' + now.getFullYear() + pad2(now.getMonth() + 1) + pad2(now.getDate()) + '_' + pad2(now.getHours()) + pad2(now.getMinutes()) + '.zip';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = dname;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
      els.exportBar.style.width = '100%';
      setExportStatus('✓ ' + plan.items.length + '장을 ' + dname + '(으)로 내려받았어요 (' + fmtBytes(blob.size) + ')', 'ok');
    } catch (e) {
      setExportStatus('ZIP을 만드는 중 문제가 생겼어요: ' + ((e && e.message) || e), 'err');
    } finally {
      els.zipBtn.disabled = false;
    }
  }

  async function exportToDir() {
    if (!state.fsSupported) return;
    const plan = computeExportPlan();
    if (!plan.items.length) { setExportStatus('저장할 사진이 없어요.', 'err'); return; }
    let dir;
    try {
      dir = await window.showDirectoryPicker({ mode: 'readwrite', id: 'photo-tidy' });
    } catch (e) {
      if (e && e.name === 'AbortError') { setExportStatus('폴더 선택을 취소했어요.'); return; }
      setExportStatus('폴더를 열지 못했어요: ' + ((e && e.message) || e), 'err');
      return;
    }
    els.fsBtn.disabled = true;
    els.exportProgress.hidden = false;
    els.exportBar.style.width = '0%';
    try {
      const handles = {};
      let done = 0;
      for (const it of plan.items) {
        let dh = handles[it.folder];
        if (!dh) dh = handles[it.folder] = await dir.getDirectoryHandle(it.folder, { create: true });
        const fh = await dh.getFileHandle(it.exportName, { create: true });
        const w = await fh.createWritable();
        await w.write(it.photo.file);
        await w.close();
        done++;
        els.exportBar.style.width = Math.round((done / plan.items.length) * 100) + '%';
        setExportStatus('저장 중… ' + done + ' / ' + plan.items.length);
      }
      try {
        const tf = await dir.getFileHandle('정리요약.txt', { create: true });
        const tw = await tf.createWritable();
        await tw.write(new Blob([buildSummaryText(plan)], { type: 'text/plain;charset=utf-8' }));
        await tw.close();
      } catch (e) {}
      els.exportBar.style.width = '100%';
      setExportStatus('✓ “' + dir.name + '” 폴더에 ' + done + '장을 정리해서 저장했어요', 'ok');
    } catch (e) {
      setExportStatus('저장 중 문제가 생겼어요: ' + ((e && e.message) || e), 'err');
    } finally {
      els.fsBtn.disabled = false;
    }
  }

  /* ---------- 샘플 ---------- */
  let sampleBusy = false;
  async function loadSamples() {
    if (sampleBusy) return;
    if (!window.SamplePhotos) { showToast('샘플 생성기를 불러오지 못했어요'); return; }
    sampleBusy = true;
    const old = els.sampleBtn.innerHTML;
    els.sampleBtn.innerHTML = '🎨 샘플 사진 만드는 중…';
    els.sampleBtn.disabled = true;
    try {
      const files = await window.SamplePhotos.generate();
      await addFiles(files);
    } catch (e) {
      showToast('샘플 사진을 만드는 중 문제가 생겼어요');
    } finally {
      els.sampleBtn.innerHTML = old;
      els.sampleBtn.disabled = false;
      sampleBusy = false;
    }
  }

  /* ---------- 이벤트 ---------- */
  function wireEvents() {
    els.pickBtn.addEventListener('click', () => els.fileInput.click());
    els.addMoreBtn.addEventListener('click', () => els.fileInput.click());
    els.fileInput.addEventListener('change', () => {
      const files = els.fileInput.files;
      if (files && files.length) addFiles(files);
      els.fileInput.value = '';
    });
    els.sampleBtn.addEventListener('click', loadSamples);
    els.resetBtn.addEventListener('click', resetApp);
    els.exportBtn.addEventListener('click', openExportModal);
    els.goExportBtn.addEventListener('click', openExportModal);
    els.goDeleteBtn.addEventListener('click', () => switchTab('delete'));
    els.tabs.forEach((b) => b.addEventListener('click', () => switchTab(b.dataset.tab)));
    els.delAllKeepBtn.addEventListener('click', () => bulkDecision('keep'));
    els.delAllDeleteBtn.addEventListener('click', () => bulkDecision('delete'));
    els.zipBtn.addEventListener('click', exportZip);
    els.fsBtn.addEventListener('click', exportToDir);
    els.optIncludeDelete.addEventListener('change', () => { updateExportPreview(); setExportStatus(''); });
    els.optFolders.addEventListener('change', () => { updateExportPreview(); setExportStatus(''); });

    // 모달 닫기
    $$('.modal-backdrop').forEach((bd) => {
      bd.addEventListener('click', (e) => { if (e.target === bd) bd.classList.add('hidden'); });
    });
    $$('[data-close]').forEach((b) => b.addEventListener('click', () => closeModal(b.dataset.close)));
    els.lightboxClose.addEventListener('click', () => els.lightbox.classList.add('hidden'));
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        ['lightbox', 'folderModal', 'exportModal'].some((id) => {
          const el = document.getElementById(id);
          if (el && !el.classList.contains('hidden')) { el.classList.add('hidden'); return true; }
          return false;
        });
      }
    });

    // 드래그 & 드롭
    let dragDepth = 0;
    const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).indexOf('Files') !== -1;
    window.addEventListener('dragenter', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth++;
      document.body.classList.add('dragging');
    });
    window.addEventListener('dragover', (e) => { if (hasFiles(e)) e.preventDefault(); });
    window.addEventListener('dragleave', (e) => {
      if (!hasFiles(e)) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (!dragDepth) document.body.classList.remove('dragging');
    });
    window.addEventListener('drop', (e) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragDepth = 0;
      document.body.classList.remove('dragging');
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) addFiles(e.dataTransfer.files);
    });
  }

  /* ---------- 서비스워커 ---------- */
  function registerSW() {
    if (!('serviceWorker' in navigator)) return;
    if (!/^https?:$/.test(location.protocol)) return;
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  /* ---------- 시작 ---------- */
  function boot() {
    grabEls();
    // resetApp에서 참조하는 정리 훅
    els.workerResetCleanup = function () {};
    buildFolderCards();
    wireEvents();
    updateSummary();
    setStageState('idle');
    registerSW();
    setAiUI('loading', 0, '로컬 AI 모델 준비 중… 0%');
    state.aiSettled = initAI();
    // 디버그/검증용 훅 (화면에는 보이지 않음)
    window.__photoTidy = {
      state: state,
      CATS: CATS,
      getFlagged: getFlagged,
      getProcessed: getProcessed,
      switchTab: switchTab,
      loadSamples: loadSamples,
    };
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
