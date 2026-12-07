(function () {
  'use strict';

  const MM_PER_INCH = 25.4;
  const PT_PER_MM = 72 / 25.4;
  const STORAGE_TPL_KEY = 'epson_photo_layout_templates_v1';
  const STORAGE_THEME_KEY = 'epson_photo_layout_theme_v1';
  const STORAGE_SKIP_PRINT_KEY = 'epson_photo_layout_skip_print_v1';
  const MAX_HISTORY = 40;

  const PAPER_SIZES = [
    { id: 'A4', name: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
    { id: 'A3', name: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420 },
    { id: 'A5', name: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
    { id: '4R', name: '10×15 cm / 4R (102 × 152 mm)', widthMm: 102, heightMm: 152 },
    { id: '5R', name: '13×18 cm / 5R (127 × 178 mm)', widthMm: 127, heightMm: 178 },
    { id: 'LETTER', name: 'Letter (216 × 279 mm)', widthMm: 216, heightMm: 279 }
  ];

  const PHOTO_PRESETS = [
    { id: 'p-photocard', name: '💜 Photocard Kpop / Idol (55×85 mm)', desc: 'Xếp được 9 tấm/A4 — bo góc 3 mm chuẩn card album', slotWidthMm: 55, slotHeightMm: 85, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', cornerRadiusMm: 3, showFaceGuide: false },
    { id: 'p-instax-mini', name: '🌸 Instax Mini (54×86 mm)', desc: 'Viền Polaroid hồng/trắng siêu xinh', slotWidthMm: 54, slotHeightMm: 86, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-instax-sq', name: '✨ Instax Vuông (62×62 mm)', desc: 'Khung vuông Polaroid lưu kỷ niệm', slotWidthMm: 62, slotHeightMm: 62, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#fff6e9', showFaceGuide: false },
    { id: 'p-60x90', name: 'Ảnh 60×90 mm (Ảnh ví)', desc: 'Khung 6×9 cm phổ biến', slotWidthMm: 60, slotHeightMm: 90, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-70x100', name: 'Ảnh 70×100 mm (8 ảnh/A4)', desc: 'Khung 7×10 cm tối ưu xếp đủ 8 ảnh/tờ A4', slotWidthMm: 70, slotHeightMm: 100, paperId: 'A4', orientation: 'portrait', marginMm: 3, gapMm: 2, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-3x4', name: 'Ảnh thẻ 3×4 cm', desc: '30×40 mm chuẩn hồ sơ + khung căn mặt', slotWidthMm: 30, slotHeightMm: 40, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 3, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-4x6', name: 'Ảnh thẻ 4×6 cm', desc: '40×60 mm chuẩn hộ chiếu + khung căn mặt', slotWidthMm: 40, slotHeightMm: 60, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 3, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-2x3', name: 'Ảnh thẻ 2×3 cm', desc: '20×30 mm nhỏ gọn + khung căn mặt', slotWidthMm: 20, slotHeightMm: 30, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 2.5, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-9x13', name: 'Ảnh 9×13 cm (3R)', desc: '90×130 mm lưu album', slotWidthMm: 90, slotHeightMm: 130, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 4, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-10x15', name: 'Ảnh 10×15 cm (4R)', desc: '100×150 mm — 2 ảnh/A4', slotWidthMm: 100, slotHeightMm: 150, paperId: 'A4', orientation: 'landscape', marginMm: 5, gapMm: 4, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-13x18', name: 'Ảnh 13×18 cm (5R)', desc: '130×180 mm khung để bàn', slotWidthMm: 130, slotHeightMm: 180, paperId: 'A4', orientation: 'portrait', marginMm: 8, gapMm: 4, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false }
  ];

  const FILTER_PRESETS = {
    none: { brightness: 100, contrast: 100, saturation: 100, sepia: 0 },
    korean: { brightness: 107, contrast: 98, saturation: 108, sepia: 0 },
    warm: { brightness: 104, contrast: 103, saturation: 112, sepia: 18 },
    bw: { brightness: 103, contrast: 114, saturation: 0, sepia: 0 }
  };

  const THEME_COLORS = {
    blush: '#ec6b87',
    lavender: '#8b6ce8',
    matcha: '#6b9071',
    rosedark: '#17131b'
  };

  const DEFAULT_EDIT = {
    fitMode: 'fill',
    zoom: 1,
    offsetX: 0,
    offsetY: 0,
    rotation: 0,
    flipH: false,
    flipV: false,
    brightness: 100,
    contrast: 100,
    saturation: 100,
    sepia: 0,
    filterPreset: 'none',
    caption: ''
  };

  const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
  const initialTheme = THEME_COLORS[savedTheme] ? savedTheme : 'blush';

  const state = {
    theme: initialTheme,
    config: {
      paperId: 'A4',
      orientation: 'portrait',
      slotWidthMm: 60,
      slotHeightMm: 90,
      marginMm: 5,
      gapMm: 3,
      autoRotate: true,
      cutMarks: 'corners',
      frameStyle: 'none', // 'none' | 'white' | 'polaroid'
      frameColor: '#ffffff',
      frameMm: 3,
      cornerRadiusMm: 0,
      showFaceGuide: false,
      borderless: false,
      dpi: 300
    },
    templates: loadTemplates(),
    photos: [], // { id, name, url, width, height }
    pages: [{ id: uid('page'), slots: {} }],
    activePageIndex: 0,
    selectedSlotIndex: null,
    swapSourceSlotIndex: null,
    pickerTargetSlotIndex: null,
    viewScale: 1,
    batchStyle: 'auto', // 'auto' | 'beauty' | 'vintage' | 'vivid' | 'original'
    autoFillOnDrop: true,
    autoOrientPhoto: true,
    autoBrightOnDrop: true,
    historyPast: [],
    historyFuture: []
  };

  const BATCH_STYLE_LABELS = {
    auto: '✨ Tự đẹp chuẩn in (Cân sáng vùng tối + Khử ám vàng)',
    beauty: '🌸 Trắng hồng Hàn Quốc (Sáng da + Trong trẻo)',
    vintage: '🎞️ Nàng thơ Vintage (Tông film ấm nhẹ)',
    vivid: '💎 Sắc nét Photocard (Màu tươi + Tăng nét in)',
    original: '📷 Ảnh gốc (Giữ nguyên màu gốc)'
  };

  let deferredPwaPrompt = null;

  function uid(prefix) {
    return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function loadTemplates() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_TPL_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveTemplatesToStorage() {
    localStorage.setItem(STORAGE_TPL_KEY, JSON.stringify(state.templates));
  }

  function getPhotoById(id) {
    return state.photos.find((p) => p.id === id) || null;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.style.display = 'block';
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => {
      el.style.display = 'none';
    }, 2800);
  }

  // ===== Undo / Redo History =====
  function captureSnapshot() {
    return JSON.stringify({
      config: state.config,
      pages: state.pages,
      activePageIndex: state.activePageIndex
    });
  }

  function pushHistory() {
    state.historyPast.push(captureSnapshot());
    if (state.historyPast.length > MAX_HISTORY) state.historyPast.shift();
    state.historyFuture = [];
    updateHistoryButtons();
  }

  function undo() {
    if (!state.historyPast.length) return;
    state.historyFuture.push(captureSnapshot());
    const snap = JSON.parse(state.historyPast.pop());
    state.config = snap.config;
    state.pages = snap.pages;
    state.activePageIndex = Math.min(snap.activePageIndex, state.pages.length - 1);
    state.selectedSlotIndex = null;
    state.swapSourceSlotIndex = null;
    showToast('Đã hoàn tác');
    renderAll();
  }

  function redo() {
    if (!state.historyFuture.length) return;
    state.historyPast.push(captureSnapshot());
    const snap = JSON.parse(state.historyFuture.pop());
    state.config = snap.config;
    state.pages = snap.pages;
    state.activePageIndex = Math.min(snap.activePageIndex, state.pages.length - 1);
    state.selectedSlotIndex = null;
    state.swapSourceSlotIndex = null;
    showToast('Đã làm lại');
    renderAll();
  }

  function updateHistoryButtons() {
    document.getElementById('btnUndo').disabled = state.historyPast.length === 0;
    document.getElementById('btnRedo').disabled = state.historyFuture.length === 0;
  }

  // ===== Frame / Polaroid Insets in mm =====
  function getFrameInsetsMm(cfg, slotWmm, slotHmm) {
    if (cfg.frameStyle === 'none') {
      return { top: 0, right: 0, bottom: 0, left: 0 };
    }
    const base = Math.max(1, Math.min(Number(cfg.frameMm) || 3, Math.min(slotWmm, slotHmm) * 0.25));
    if (cfg.frameStyle === 'polaroid') {
      const bottom = Math.min(slotHmm * 0.28, Math.max(base * 3.4, 9));
      return { top: base, right: base, bottom, left: base };
    }
    return { top: base, right: base, bottom: base, left: base };
  }

  // ===== Layout Engine =====
  function getPaperDimensions(paperId, orientation) {
    const found = PAPER_SIZES.find((p) => p.id === paperId) || PAPER_SIZES[0];
    if (orientation === 'landscape') {
      return { widthMm: Math.max(found.widthMm, found.heightMm), heightMm: Math.min(found.widthMm, found.heightMm) };
    }
    return { widthMm: Math.min(found.widthMm, found.heightMm), heightMm: Math.max(found.widthMm, found.heightMm) };
  }

  function calcGrid(usableW, usableH, slotW, slotH, gapMm) {
    if (slotW <= 0 || slotH <= 0 || usableW < slotW || usableH < slotH) {
      return { cols: 0, rows: 0, count: 0, slotW, slotH };
    }
    const cols = Math.floor((usableW + gapMm + 0.001) / (slotW + gapMm));
    const rows = Math.floor((usableH + gapMm + 0.001) / (slotH + gapMm));
    return { cols: Math.max(0, cols), rows: Math.max(0, rows), count: Math.max(0, cols * rows), slotW, slotH };
  }

  function computeLayout(cfg) {
    const { widthMm: paperW, heightMm: paperH } = getPaperDimensions(cfg.paperId, cfg.orientation);
    const margin = cfg.borderless ? 0 : Math.max(0, Number(cfg.marginMm) || 0);
    const gap = Math.max(0, Number(cfg.gapMm) || 0);
    const rawW = Math.max(5, Number(cfg.slotWidthMm) || 60);
    const rawH = Math.max(5, Number(cfg.slotHeightMm) || 90);
    const usableW = Math.max(0, paperW - margin * 2);
    const usableH = Math.max(0, paperH - margin * 2);

    const normal = calcGrid(usableW, usableH, rawW, rawH, gap);
    let chosen = { ...normal, rotated: false };
    if (cfg.autoRotate && rawW !== rawH) {
      const rot = calcGrid(usableW, usableH, rawH, rawW, gap);
      if (rot.count > normal.count) chosen = { ...rot, rotated: true };
    }

    const totalW = chosen.cols > 0 ? chosen.cols * chosen.slotW + (chosen.cols - 1) * gap : 0;
    const totalH = chosen.rows > 0 ? chosen.rows * chosen.slotH + (chosen.rows - 1) * gap : 0;
    const startX = (paperW - totalW) / 2;
    const startY = (paperH - totalH) / 2;

    const slots = [];
    let idx = 0;
    for (let r = 0; r < chosen.rows; r++) {
      for (let c = 0; c < chosen.cols; c++) {
        slots.push({
          index: idx++,
          xMm: startX + c * (chosen.slotW + gap),
          yMm: startY + r * (chosen.slotH + gap),
          widthMm: chosen.slotW,
          heightMm: chosen.slotH
        });
      }
    }

    return {
      paperWidthMm: paperW,
      paperHeightMm: paperH,
      cols: chosen.cols,
      rows: chosen.rows,
      count: chosen.count,
      rotated: chosen.rotated,
      slotWidthMm: chosen.slotW,
      slotHeightMm: chosen.slotH,
      slots
    };
  }

  function computeEffectiveDpi(imgW, imgH, imgBoxWmm, imgBoxHmm, edit) {
    if (!imgW || !imgH || imgBoxWmm <= 0 || imgBoxHmm <= 0) return null;
    const rot90 = (edit.rotation || 0) % 180 !== 0;
    const srcW = rot90 ? imgH : imgW;
    const srcH = rot90 ? imgW : imgH;
    const zoom = Math.max(0.2, edit.zoom || 1);
    let usedW = srcW;
    let usedH = srcH;
    if ((edit.fitMode || 'fill') === 'fill') {
      const srcAsp = srcW / srcH;
      const slotAsp = imgBoxWmm / imgBoxHmm;
      if (srcAsp > slotAsp) usedW = srcH * slotAsp;
      else usedH = srcW / slotAsp;
    }
    usedW /= zoom;
    usedH /= zoom;
    return Math.round(Math.min(usedW / (imgBoxWmm / MM_PER_INCH), usedH / (imgBoxHmm / MM_PER_INCH)));
  }

  // ===== High-DPI Canvas Renderer, Pure-JS PDF, JPG/PNG & Direct Print =====
  function traceRoundedRect(ctx, x, y, w, h, r) {
    const rad = Math.max(0, Math.min(r, w / 2, h / 2));
    ctx.beginPath();
    if (rad <= 0) {
      ctx.rect(x, y, w, h);
    } else {
      ctx.moveTo(x + rad, y);
      ctx.arcTo(x + w, y, x + w, y + h, rad);
      ctx.arcTo(x + w, y + h, x, y + h, rad);
      ctx.arcTo(x, y + h, x, y, rad);
      ctx.arcTo(x, y, x + w, y, rad);
      ctx.closePath();
    }
  }

  function loadImageObj(src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    });
  }

  async function renderPageToCanvas(pageData, cfg) {
    const dpi = cfg.dpi || 300;
    const layout = computeLayout(cfg);
    const pxPerMm = dpi / MM_PER_INCH;

    const canvas = document.createElement('canvas');
    canvas.width = Math.round(layout.paperWidthMm * pxPerMm);
    canvas.height = Math.round(layout.paperHeightMm * pxPerMm);
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const uniqueIds = new Set();
    for (const s of layout.slots) {
      const sd = pageData.slots[s.index];
      if (sd && sd.photoId) uniqueIds.add(sd.photoId);
    }

    const loaded = {};
    const activeStyle = state.autoBrightOnDrop ? state.batchStyle : 'original';
    await Promise.all(
      Array.from(uniqueIds).map(async (id) => {
        const photo = getPhotoById(id);
        if (photo) {
          try {
            const rawImg = await loadImageObj(photo.url);
            if (activeStyle && activeStyle !== 'original') {
              loaded[id] = renderEnhancedOffscreen(rawImg, activeStyle, photo.stats, true);
            } else {
              loaded[id] = rawImg;
            }
          } catch {}
        }
      })
    );

    for (const slot of layout.slots) {
      const sd = pageData.slots[slot.index];
      const x = slot.xMm * pxPerMm;
      const y = slot.yMm * pxPerMm;
      const w = slot.widthMm * pxPerMm;
      const h = slot.heightMm * pxPerMm;

      const insets = getFrameInsetsMm(cfg, slot.widthMm, slot.heightMm);
      const ix = (slot.xMm + insets.left) * pxPerMm;
      const iy = (slot.yMm + insets.top) * pxPerMm;
      const iw = Math.max(1, (slot.widthMm - insets.left - insets.right) * pxPerMm);
      const ih = Math.max(1, (slot.heightMm - insets.top - insets.bottom) * pxPerMm);

      if (sd && sd.photoId && loaded[sd.photoId]) {
        const img = loaded[sd.photoId];
        const edit = { ...DEFAULT_EDIT, ...(sd.edit || {}) };
        const cornerPx = (Number(cfg.cornerRadiusMm) || 0) * pxPerMm;

        // Clip outer slot with rounded corners if enabled
        ctx.save();
        traceRoundedRect(ctx, x, y, w, h, cornerPx);
        ctx.clip();

        // Pastel / White / Dark frame backdrop
        if (cfg.frameStyle !== 'none') {
          ctx.save();
          ctx.fillStyle = cfg.frameColor || '#ffffff';
          ctx.fillRect(x, y, w, h);
          ctx.restore();
        }

        ctx.save();
        const innerCornerPx = cfg.frameStyle === 'none' ? cornerPx : Math.max(0, cornerPx * 0.5);
        traceRoundedRect(ctx, ix, iy, iw, ih, innerCornerPx);
        ctx.clip();
        ctx.filter = `brightness(${edit.brightness}%) contrast(${edit.contrast}%) saturate(${edit.saturation}%) sepia(${edit.sepia || 0}%)`;

        const cx = ix + iw / 2 + (edit.offsetX || 0) * iw;
        const cy = iy + ih / 2 + (edit.offsetY || 0) * ih;
        ctx.translate(cx, cy);
        if (edit.rotation) ctx.rotate((edit.rotation * Math.PI) / 180);
        ctx.scale(edit.flipH ? -1 : 1, edit.flipV ? -1 : 1);

        const rot90 = (edit.rotation || 0) % 180 !== 0;
        const tW = rot90 ? ih : iw;
        const tH = rot90 ? iw : ih;
        const imgAsp = (img.naturalWidth || img.width) / (img.naturalHeight || img.height);
        const boxAsp = tW / tH;
        let dW, dH;
        if (edit.fitMode === 'fit') {
          if (imgAsp > boxAsp) { dW = tW; dH = tW / imgAsp; }
          else { dH = tH; dW = tH * imgAsp; }
        } else {
          if (imgAsp > boxAsp) { dH = tH; dW = tH * imgAsp; }
          else { dW = tW; dH = tW / imgAsp; }
        }
        dW *= edit.zoom || 1;
        dH *= edit.zoom || 1;
        ctx.drawImage(img, -dW / 2, -dH / 2, dW, dH);
        ctx.restore();

        // Polaroid caption in bottom border
        if (cfg.frameStyle === 'polaroid' && edit.caption && edit.caption.trim()) {
          ctx.save();
          const capHeightPx = insets.bottom * pxPerMm;
          const fontSizePx = Math.max(12, Math.min(capHeightPx * 0.52, w * 0.1));
          ctx.fillStyle = cfg.frameColor === '#1f242d' ? '#f8fafc' : '#4a323c';
          ctx.font = `600 ${fontSizePx}px "Dancing Script", "Segoe UI", cursive`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(edit.caption.trim(), x + w / 2, y + h - capHeightPx / 2, w - 8 * pxPerMm);
          ctx.restore();
        }

        // Subtle outer border for white/pastel frames
        if (cfg.frameStyle !== 'none') {
          ctx.save();
          ctx.strokeStyle = cfg.frameColor === '#1f242d' ? '#334155' : '#e8d8df';
          ctx.lineWidth = Math.max(1, 0.15 * pxPerMm);
          traceRoundedRect(ctx, x, y, w, h, cornerPx);
          ctx.stroke();
          ctx.restore();
        }

        ctx.restore(); // end outer rounded corner clip
      }

      if (cfg.cutMarks && cfg.cutMarks !== 'none') {
        drawCutMarks(ctx, x, y, w, h, pxPerMm, cfg.cutMarks);
      }
    }
    return { canvas, layout };
  }

  function drawCutMarks(ctx, x, y, w, h, pxPerMm, style) {
    ctx.save();
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = Math.max(1, 0.18 * pxPerMm);
    if (style === 'dashed') {
      ctx.setLineDash([1.5 * pxPerMm, 1.5 * pxPerMm]);
      ctx.strokeRect(x, y, w, h);
    } else if (style === 'corners') {
      const len = 2.5 * pxPerMm;
      const off = 0.6 * pxPerMm;
      ctx.beginPath();
      ctx.moveTo(x - off - len, y); ctx.lineTo(x - off, y);
      ctx.moveTo(x, y - off - len); ctx.lineTo(x, y - off);
      ctx.moveTo(x + w + off, y); ctx.lineTo(x + w + off + len, y);
      ctx.moveTo(x + w, y - off - len); ctx.lineTo(x + w, y - off);
      ctx.moveTo(x - off - len, y + h); ctx.lineTo(x - off, y + h);
      ctx.moveTo(x, y + h + off); ctx.lineTo(x, y + h + off + len);
      ctx.moveTo(x + w + off, y + h); ctx.lineTo(x + w + off + len, y + h);
      ctx.moveTo(x + w, y + h + off); ctx.lineTo(x + w, y + h + off + len);
      ctx.stroke();
    }
    ctx.restore();
  }

  function buildPdfFromJpegs(jpegPages, widthMm, heightMm) {
    const wPt = (widthMm * PT_PER_MM).toFixed(2);
    const hPt = (heightMm * PT_PER_MM).toFixed(2);
    const enc = new TextEncoder();
    const chunks = [];
    let byteLen = 0;
    const offsets = [0];

    function pushStr(str) {
      const b = enc.encode(str);
      chunks.push(b);
      byteLen += b.length;
    }
    function pushBytes(u8) {
      chunks.push(u8);
      byteLen += u8.length;
    }

    pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

    const firstPageObj = 3;
    const pageObjIds = jpegPages.map((_, i) => firstPageObj + i * 3);

    offsets.push(byteLen);
    pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

    offsets.push(byteLen);
    pushStr(`2 0 obj\n<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${jpegPages.length} >>\nendobj\n`);

    jpegPages.forEach((pg, i) => {
      const pageId = firstPageObj + i * 3;
      const imgId = pageId + 1;
      const contentId = pageId + 2;

      offsets.push(byteLen);
      pushStr(
        `${pageId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${wPt} ${hPt}] ` +
        `/Resources << /XObject << /Im0 ${imgId} 0 R >> >> /Contents ${contentId} 0 R >>\nendobj\n`
      );

      offsets.push(byteLen);
      pushStr(
        `${imgId} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.pxW} /Height ${pg.pxH} ` +
        `/ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.bytes.length} >>\nstream\n`
      );
      pushBytes(pg.bytes);
      pushStr('\nendstream\nendobj\n');

      const contentStr = `q\n${wPt} 0 0 ${hPt} 0 0 cm\n/Im0 Do\nQ\n`;
      offsets.push(byteLen);
      pushStr(`${contentId} 0 obj\n<< /Length ${contentStr.length} >>\nstream\n${contentStr}endstream\nendobj\n`);
    });

    const xrefPos = byteLen;
    pushStr(`xref\n0 ${offsets.length}\n`);
    pushStr('0000000000 65535 f \n');
    for (let i = 1; i < offsets.length; i++) {
      pushStr(`${String(offsets[i]).padStart(10, '0')} 00000 n \n`);
    }
    pushStr(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

    return new Blob(chunks, { type: 'application/pdf' });
  }

  function dataUrlToUint8Array(dataUrl) {
    const bin = atob(dataUrl.split(',')[1]);
    const arr = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
    return arr;
  }

  function setBusy(busy) {
    ['btnPrint', 'btnExportPdf', 'btnExportPng', 'btnExportJpg'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = busy;
    });
  }

  async function handleExportPdf() {
    setBusy(true);
    try {
      const layout = computeLayout(state.config);
      const jpegPages = [];
      for (const pg of state.pages) {
        const { canvas } = await renderPageToCanvas(pg, state.config);
        const bytes = dataUrlToUint8Array(canvas.toDataURL('image/jpeg', 0.96));
        jpegPages.push({ bytes, pxW: canvas.width, pxH: canvas.height });
      }
      const blob = buildPdfFromJpegs(jpegPages, layout.paperWidthMm, layout.paperHeightMm);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PhotoLayout_${state.config.paperId}_${state.config.slotWidthMm}x${state.config.slotHeightMm}mm_${state.config.dpi}dpi.pdf`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Đã xuất PDF chuẩn ${state.config.dpi} DPI`);
    } finally {
      setBusy(false);
    }
  }

  async function handleExportImage(format) {
    setBusy(true);
    try {
      const pg = state.pages[state.activePageIndex];
      const { canvas } = await renderPageToCanvas(pg, state.config);
      const isJpg = format === 'jpg';
      const a = document.createElement('a');
      a.href = isJpg ? canvas.toDataURL('image/jpeg', 0.95) : canvas.toDataURL('image/png');
      a.download = `PhotoLayout_Trang${state.activePageIndex + 1}_${state.config.paperId}_${state.config.slotWidthMm}x${state.config.slotHeightMm}mm_${state.config.dpi}dpi.${format}`;
      a.click();
      showToast(`Đã xuất ${format.toUpperCase()} trang ${state.activePageIndex + 1} (${state.config.dpi} DPI)`);
    } finally {
      setBusy(false);
    }
  }

  async function handlePrint() {
    setBusy(true);
    try {
      const layout = computeLayout(state.config);
      const urls = [];
      for (const pg of state.pages) {
        const { canvas } = await renderPageToCanvas(pg, state.config);
        urls.push(canvas.toDataURL('image/jpeg', 0.98));
      }
      const iframe = document.createElement('iframe');
      iframe.style.cssText = 'position:fixed;right:0;bottom:0;width:0;height:0;border:0;';
      document.body.appendChild(iframe);
      const doc = iframe.contentWindow.document;
      doc.open();
      doc.write(`<!doctype html><html><head><title>In ảnh - ${state.config.paperId}</title>
        <style>
          @page { size: ${layout.paperWidthMm}mm ${layout.paperHeightMm}mm; margin: 0; }
          * { margin: 0; padding: 0; box-sizing: border-box; }
          html, body { width: ${layout.paperWidthMm}mm; background: #fff; }
          .p { width: ${layout.paperWidthMm}mm; height: ${layout.paperHeightMm}mm; page-break-after: always; break-after: page; overflow: hidden; }
          .p:last-child { page-break-after: auto; break-after: auto; }
          .p img { width: ${layout.paperWidthMm}mm; height: ${layout.paperHeightMm}mm; display: block; }
        </style></head><body>
        ${urls.map((u) => `<div class="p"><img src="${u}" /></div>`).join('')}
        </body></html>`);
      doc.close();
      await Promise.all(
        Array.from(doc.images).map((img) =>
          img.complete ? Promise.resolve() : new Promise((r) => { img.onload = r; img.onerror = r; })
        )
      );
      iframe.contentWindow.focus();
      iframe.contentWindow.print();
      setTimeout(() => iframe.remove(), 60000);
    } finally {
      setBusy(false);
    }
  }

  // ===== Smart Image Enhancement Engine (Shadow Lift, Auto WB, Rosy/Vintage/Vivid, Print Sharpen) =====
  function analyzePhotoStats(img) {
    try {
      const c = document.createElement('canvas');
      c.width = 64;
      c.height = 64;
      const ctx = c.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(img, 0, 0, 64, 64);
      const data = ctx.getImageData(0, 0, 64, 64).data;
      let sumL = 0, sumR = 0, sumG = 0, sumB = 0;
      const pixels = data.length / 4;
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i], g = data[i + 1], b = data[i + 2];
        sumR += r; sumG += g; sumB += b;
        sumL += 0.299 * r + 0.587 * g + 0.114 * b;
      }
      return {
        meanLuma: sumL / pixels,
        avgR: Math.max(1, sumR / pixels),
        avgG: Math.max(1, sumG / pixels),
        avgB: Math.max(1, sumB / pixels)
      };
    } catch {
      return { meanLuma: 128, avgR: 128, avgG: 128, avgB: 128 };
    }
  }

  function buildStyleLUTs(mode, stats) {
    const s = stats || { meanLuma: 128, avgR: 128, avgG: 128, avgB: 128 };
    const lutR = new Uint8ClampedArray(256);
    const lutG = new Uint8ClampedArray(256);
    const lutB = new Uint8ClampedArray(256);

    // Shadow lift amount adapts to how dark the photo actually is
    let shadowLift = 0.08;
    if (s.meanLuma < 85) shadowLift = 0.42;
    else if (s.meanLuma < 115) shadowLift = 0.30;
    else if (s.meanLuma < 145) shadowLift = 0.18;
    else if (s.meanLuma < 170) shadowLift = 0.10;
    else shadowLift = 0.03;

    // Gentle Auto White Balance (clamped & blended 45% to keep natural mood)
    const avgGray = (s.avgR + s.avgG + s.avgB) / 3;
    const clampGain = (g) => Math.max(0.90, Math.min(1.12, g));
    const wbR = 1 + (clampGain(avgGray / s.avgR) - 1) * 0.45;
    const wbG = 1 + (clampGain(avgGray / s.avgG) - 1) * 0.45;
    const wbB = 1 + (clampGain(avgGray / s.avgB) - 1) * 0.45;

    for (let i = 0; i < 256; i++) {
      let x = i / 255;

      // 1. Smart Shadow Lift with Highlight Protection (tapers to 0 at x -> 1)
      if (mode === 'auto' || mode === 'beauty' || mode === 'vivid') {
        const liftCurve = Math.pow(1 - x, 1.75) * x * 2.2;
        x = Math.min(1, x + shadowLift * liftCurve);
      }

      // 2. Mode-specific tone curve
      let r = x, g = x, b = x;
      if (mode === 'auto') {
        // Gentle print clarity & slight warmth compensation via Auto WB
        r = ((r - 0.5) * 1.03 + 0.5) * wbR;
        g = ((g - 0.5) * 1.03 + 0.5) * wbG;
        b = ((b - 0.5) * 1.03 + 0.5) * wbB;
      } else if (mode === 'beauty') {
        // Airy Korean rosy bright skin (soft contrast, luminous midtones, gentle peach-rose)
        const midBoost = Math.sin(x * Math.PI) * 0.065;
        const base = Math.min(1, (x + midBoost - 0.5) * 0.96 + 0.5);
        r = base * wbR * 1.035;
        g = base * wbG * 1.005;
        b = base * wbB * 1.015;
      } else if (mode === 'vintage') {
        // Soft lifted film blacks + warm golden tint
        const soft = 0.045 + x * 0.92;
        r = soft * 1.055;
        g = soft * 1.01;
        b = soft * 0.915;
      } else if (mode === 'vivid') {
        // Punchy Photocard clarity
        const crisp = (x - 0.5) * 1.09 + 0.5;
        r = crisp * wbR;
        g = crisp * wbG;
        b = crisp * wbB;
      }

      lutR[i] = Math.round(Math.max(0, Math.min(1, r)) * 255);
      lutG[i] = Math.round(Math.max(0, Math.min(1, g)) * 255);
      lutB[i] = Math.round(Math.max(0, Math.min(1, b)) * 255);
    }
    return { lutR, lutG, lutB };
  }

  function applyFastSharpen(imgData, amount) {
    if (!amount || amount <= 0) return;
    const w = imgData.width, h = imgData.height;
    const src = new Uint8ClampedArray(imgData.data);
    const dst = imgData.data;
    const a = amount;
    const center = 1 + 4 * a;

    for (let y = 1; y < h - 1; y++) {
      let row = y * w * 4;
      for (let x = 1; x < w - 1; x++) {
        const i = row + x * 4;
        const up = i - w * 4;
        const dn = i + w * 4;
        const lf = i - 4;
        const rt = i + 4;
        dst[i] = src[i] * center - (src[up] + src[dn] + src[lf] + src[rt]) * a;
        dst[i + 1] = src[i + 1] * center - (src[up + 1] + src[dn + 1] + src[lf + 1] + src[rt + 1]) * a;
        dst[i + 2] = src[i + 2] * center - (src[up + 2] + src[dn + 2] + src[lf + 2] + src[rt + 2]) * a;
      }
    }
  }

  function renderEnhancedOffscreen(img, mode, stats, isPrintExport) {
    // Cap preview size at 900px for instant responsiveness; keep full res (up to 2400px) for 300/600 DPI print
    const maxDim = isPrintExport ? 2400 : 900;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
    const w = Math.max(1, Math.round((img.naturalWidth || img.width) * scale));
    const h = Math.max(1, Math.round((img.naturalHeight || img.height) * scale));

    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);

    if (mode === 'original') return c;

    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const { lutR, lutG, lutB } = buildStyleLUTs(mode, stats);
    const satBoost = mode === 'vivid' ? 1.15 : mode === 'beauty' ? 1.05 : mode === 'auto' ? 1.04 : 0.96;

    for (let i = 0; i < d.length; i += 4) {
      let r = lutR[d[i]];
      let g = lutG[d[i + 1]];
      let b = lutB[d[i + 2]];
      if (satBoost !== 1) {
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * satBoost;
        g = l + (g - l) * satBoost;
        b = l + (b - l) * satBoost;
      }
      d[i] = r;
      d[i + 1] = g;
      d[i + 2] = b;
    }

    // Print sharpen pass (compensates for Zalo compression & inkjet paper dot gain)
    if (isPrintExport && (mode === 'auto' || mode === 'vivid')) {
      applyFastSharpen(imgData, mode === 'vivid' ? 0.36 : 0.20);
    }

    ctx.putImageData(imgData, 0, 0);
    return c;
  }

  function getPreviewUrlForPhoto(photo) {
    if (!photo) return '';
    const mode = state.autoBrightOnDrop ? state.batchStyle : 'original';
    if (!mode || mode === 'original') return photo.url;
    if (!photo.enhancedCache) photo.enhancedCache = {};
    if (photo.enhancedCache[mode]) return photo.enhancedCache[mode];
    if (photo._rawImg) {
      try {
        const c = renderEnhancedOffscreen(photo._rawImg, mode, photo.stats, false);
        photo.enhancedCache[mode] = c.toDataURL('image/jpeg', 0.90);
        return photo.enhancedCache[mode];
      } catch {
        return photo.url;
      }
    }
    return photo.url;
  }

  function buildSmartSlotEdit(photo, layout, existingEdit) {
    const base = { ...DEFAULT_EDIT, ...(existingEdit || {}) };
    if (photo && state.autoOrientPhoto && layout && layout.slotWidthMm !== layout.slotHeightMm) {
      const photoLandscape = photo.width > photo.height;
      const slotLandscape = layout.slotWidthMm > layout.slotHeightMm;
      base.rotation = photoLandscape !== slotLandscape ? 90 : 0;
    }

    // Smart Portrait Framing: preserve head/face on tall portrait photos (e.g. 9:16 -> 6x9 / 7x10)
    if (photo && !existingEdit && base.fitMode === 'fill' && photo.height > photo.width) {
      const rot90 = (base.rotation || 0) % 180 !== 0;
      const slotLong = Math.max(layout.slotWidthMm, layout.slotHeightMm);
      const slotShort = Math.min(layout.slotWidthMm, layout.slotHeightMm);
      const photoRatio = photo.height / photo.width;
      const slotRatio = slotLong / slotShort;
      if (photoRatio > slotRatio * 1.06) {
        const excess = (photoRatio / slotRatio - 1) / 2;
        const safeShift = Number(Math.min(0.14, excess * 0.55).toFixed(3));
        if (rot90) {
          base.offsetX = -safeShift;
          base.offsetY = 0;
        } else {
          base.offsetX = 0;
          base.offsetY = safeShift;
        }
      }
    }
    return base;
  }

  function autoPlacePhotosIntoEmptySlots(newPhotos) {
    if (!newPhotos || !newPhotos.length) return;
    const layout = computeLayout(state.config);
    const perPage = Math.max(1, layout.count);
    let pIdx = state.activePageIndex;
    let sIdx = 0;

    // Find first empty slot starting from active page
    while (pIdx < state.pages.length) {
      let found = false;
      for (let i = 0; i < perPage; i++) {
        if (!state.pages[pIdx].slots[i]) {
          sIdx = i;
          found = true;
          break;
        }
      }
      if (found) break;
      pIdx++;
      sIdx = 0;
    }

    for (const photo of newPhotos) {
      while (pIdx >= state.pages.length) {
        state.pages.push({ id: uid('page'), slots: {} });
      }
      while (state.pages[pIdx].slots[sIdx]) {
        sIdx++;
        if (sIdx >= perPage) {
          sIdx = 0;
          pIdx++;
          while (pIdx >= state.pages.length) {
            state.pages.push({ id: uid('page'), slots: {} });
          }
        }
      }
      state.pages[pIdx].slots[sIdx] = {
        photoId: photo.id,
        edit: buildSmartSlotEdit(photo, layout)
      };
      sIdx++;
      if (sIdx >= perPage) {
        sIdx = 0;
        pIdx++;
      }
    }
  }

  function reflowAllPlacedPhotos() {
    const layout = computeLayout(state.config);
    const perPage = Math.max(1, layout.count);
    // Gather all currently placed items in page/slot order
    const placed = [];
    state.pages.forEach((pg) => {
      const keys = Object.keys(pg.slots)
        .map(Number)
        .sort((a, b) => a - b);
      keys.forEach((k) => {
        if (pg.slots[k] && pg.slots[k].photoId) {
          placed.push(pg.slots[k]);
        }
      });
    });
    if (!placed.length) return;

    const neededPages = Math.max(1, Math.ceil(placed.length / perPage));
    const nextPages = [];
    for (let p = 0; p < neededPages; p++) {
      const slots = {};
      for (let s = 0; s < perPage; s++) {
        const idx = p * perPage + s;
        if (idx < placed.length) {
          const item = placed[idx];
          const photo = getPhotoById(item.photoId);
          slots[s] = {
            photoId: item.photoId,
            edit: buildSmartSlotEdit(photo, layout, item.edit)
          };
        }
      }
      nextPages.push({ id: uid('page'), slots });
    }
    state.pages = nextPages;
    state.activePageIndex = Math.min(state.activePageIndex, nextPages.length - 1);
    state.selectedSlotIndex = null;
  }

  // ===== File Upload & Tap-to-Fill =====
  function readImageFile(file) {
    return new Promise((resolve) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        const stats = analyzePhotoStats(img);
        resolve({
          id: uid('photo'),
          name: file.name,
          url,
          width: img.naturalWidth,
          height: img.naturalHeight,
          stats,
          _rawImg: img,
          enhancedCache: {}
        });
      };
      img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
      img.src = url;
    });
  }

  async function addFiles(fileList, options = {}) {
    const imgs = Array.from(fileList || []).filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return [];
    const loaded = (await Promise.all(imgs.map(readImageFile))).filter(Boolean);
    state.photos.push(...loaded);

    const shouldAutoFill = options.autoFill !== undefined ? options.autoFill : state.autoFillOnDrop;
    if (shouldAutoFill) {
      pushHistory();
      autoPlacePhotosIntoEmptySlots(loaded);
      const layout = computeLayout(state.config);
      showToast(
        `Đã tự dàn ${loaded.length} ảnh (${state.config.slotWidthMm}×${state.config.slotHeightMm} mm • ${layout.count} ảnh/A4)${state.autoBrightOnDrop ? ' & cân sáng' : ''}`
      );
      renderAll();
    } else {
      showToast(`Đã thêm ${loaded.length} ảnh vào khay`);
      renderPhotoTray();
    }
    return loaded;
  }

  function openSlotPicker(slotIndex) {
    state.pickerTargetSlotIndex = slotIndex;
    if (state.photos.length === 0) {
      document.getElementById('inpSingleSlotFile').click();
      return;
    }
    document.getElementById('slotPickerTitle').textContent = `Chọn ảnh cho ô #${slotIndex + 1}`;
    const grid = document.getElementById('pickerTrayGrid');
    grid.innerHTML = '';
    state.photos.forEach((p) => {
      const btn = document.createElement('button');
      btn.className = 'picker-thumb';
      btn.innerHTML = `<img src="${p.url}" alt="${escapeHtml(p.name)}" />`;
      btn.onclick = () => {
        pushHistory();
        state.pages[state.activePageIndex].slots[slotIndex] = { photoId: p.id, edit: { ...DEFAULT_EDIT } };
        state.selectedSlotIndex = slotIndex;
        document.getElementById('slotPickerModal').style.display = 'none';
        renderWorkspace();
        renderEditor();
      };
      grid.appendChild(btn);
    });
    document.getElementById('slotPickerModal').style.display = 'flex';
  }

  // ===== UI Rendering =====
  function renderTheme() {
    document.documentElement.setAttribute('data-theme', state.theme);
    localStorage.setItem(STORAGE_THEME_KEY, state.theme);
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta && THEME_COLORS[state.theme]) {
      meta.setAttribute('content', THEME_COLORS[state.theme]);
    }
    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.classList.toggle('active', dot.dataset.themeChoice === state.theme);
    });
  }

  function syncLeftInputs() {
    const cfg = state.config;
    document.getElementById('selPaper').value = cfg.paperId;
    document.getElementById('btnOrientPortrait').classList.toggle('active', cfg.orientation === 'portrait');
    document.getElementById('btnOrientLandscape').classList.toggle('active', cfg.orientation === 'landscape');
    document.getElementById('inpSlotW').value = cfg.slotWidthMm;
    document.getElementById('inpSlotH').value = cfg.slotHeightMm;
    document.getElementById('chkAutoRotate').checked = cfg.autoRotate;
    document.getElementById('chkBorderless').checked = cfg.borderless;
    const inpMargin = document.getElementById('inpMargin');
    inpMargin.disabled = cfg.borderless;
    inpMargin.value = cfg.borderless ? 0 : cfg.marginMm;
    document.getElementById('inpGap').value = cfg.gapMm;
    document.getElementById('chkFaceGuide').checked = !!cfg.showFaceGuide;
    document.getElementById('selDpi').value = String(cfg.dpi);

    document.querySelectorAll('#cutMarksGroup button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.cut === cfg.cutMarks);
    });
    document.querySelectorAll('#frameStyleGroup button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.frame === cfg.frameStyle);
    });
    document.getElementById('frameOptionsBox').style.display = cfg.frameStyle === 'none' ? 'none' : 'flex';
    document.querySelectorAll('#frameColorGroup .swatch').forEach((sw) => {
      sw.classList.toggle('active', sw.dataset.color === (cfg.frameColor || '#ffffff'));
    });
    document.getElementById('inpFrameMm').value = cfg.frameMm;
    document.getElementById('rngCornerMm').value = cfg.cornerRadiusMm || 0;
    document.getElementById('valCornerMm').textContent = `${cfg.cornerRadiusMm || 0} mm`;

    // Sync Quick A4 Size Pills
    document.getElementById('btnQuick6x9').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 60 && cfg.slotHeightMm === 90
    );
    document.getElementById('btnQuick7x10').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 70 && cfg.slotHeightMm === 100
    );
    document.getElementById('btnQuickPhotocard').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 55 && cfg.slotHeightMm === 85
    );

    // Sync 5 Auto-Beauty Style Pills
    document.querySelectorAll('#autoStyleGroup .style-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.style === state.batchStyle);
    });
  }

  function renderPresets() {
    const container = document.getElementById('presetList');
    container.innerHTML = '';
    PHOTO_PRESETS.forEach((p) => {
      const active =
        state.config.slotWidthMm === p.slotWidthMm &&
        state.config.slotHeightMm === p.slotHeightMm &&
        state.config.paperId === p.paperId;
      const btn = document.createElement('button');
      btn.className = `preset-card ${active ? 'active' : ''}`;
      btn.innerHTML = `<div class="preset-name">${p.name}</div><div class="preset-desc">${p.desc}</div>`;
      btn.onclick = () => {
        pushHistory();
        Object.assign(state.config, {
          paperId: p.paperId,
          orientation: p.orientation,
          slotWidthMm: p.slotWidthMm,
          slotHeightMm: p.slotHeightMm,
          marginMm: p.marginMm,
          gapMm: p.gapMm,
          autoRotate: p.autoRotate,
          cutMarks: p.cutMarks,
          frameStyle: p.frameStyle || 'none',
          frameColor: p.frameColor || '#ffffff',
          cornerRadiusMm: p.cornerRadiusMm || 0,
          showFaceGuide: !!p.showFaceGuide,
          borderless: false
        });
        renderAll();
      };
      container.appendChild(btn);
    });
  }

  function renderTemplates() {
    document.getElementById('tplCount').textContent = state.templates.length;
    document.getElementById('btnExportTpl').disabled = state.templates.length === 0;
    const list = document.getElementById('templateList');
    list.innerHTML = '';
    if (state.templates.length === 0) {
      list.innerHTML = `<div class="empty-box">Chưa có mẫu nào được lưu. Chỉnh thông số ở tab <strong>Bố cục</strong> rồi đặt tên để lưu lại dùng cho lần sau.</div>`;
      return;
    }
    state.templates.forEach((tpl) => {
      const row = document.createElement('div');
      row.className = 'template-item';
      const main = document.createElement('button');
      main.className = 'template-main';
      main.innerHTML = `<div class="preset-name">${escapeHtml(tpl.name)}</div>
        <div class="preset-desc">${tpl.config.paperId} • ${tpl.config.slotWidthMm}×${tpl.config.slotHeightMm} mm • Lề ${tpl.config.borderless ? 0 : tpl.config.marginMm} mm</div>`;
      main.onclick = () => {
        pushHistory();
        state.config = { ...state.config, ...tpl.config };
        showToast(`Đã áp dụng mẫu "${tpl.name}"`);
        renderAll();
      };
      const del = document.createElement('button');
      del.className = 'icon-btn danger';
      del.textContent = '✕';
      del.title = 'Xóa mẫu';
      del.onclick = () => {
        state.templates = state.templates.filter((t) => t.id !== tpl.id);
        saveTemplatesToStorage();
        renderTemplates();
      };
      row.append(main, del);
      list.appendChild(row);
    });
  }

  function renderPageTabs() {
    const container = document.getElementById('pageTabs');
    container.innerHTML = '';
    state.pages.forEach((pg, idx) => {
      const tab = document.createElement('div');
      tab.className = `page-tab ${idx === state.activePageIndex ? 'active' : ''}`;
      tab.innerHTML = `<span>Trang ${idx + 1}</span>`;
      tab.onclick = () => {
        state.activePageIndex = idx;
        state.selectedSlotIndex = null;
        state.swapSourceSlotIndex = null;
        renderWorkspace();
        renderEditor();
      };
      if (state.pages.length > 1) {
        const close = document.createElement('button');
        close.className = 'page-tab-close';
        close.textContent = '✕';
        close.title = 'Xóa trang';
        close.onclick = (e) => {
          e.stopPropagation();
          pushHistory();
          state.pages.splice(idx, 1);
          state.activePageIndex = Math.max(0, state.activePageIndex >= idx ? state.activePageIndex - 1 : state.activePageIndex);
          state.selectedSlotIndex = null;
          state.swapSourceSlotIndex = null;
          renderAll();
        };
        tab.appendChild(close);
      }
      container.appendChild(tab);
    });
    const addBtn = document.createElement('button');
    addBtn.className = 'btn-add-page';
    addBtn.textContent = '+ Thêm trang';
    addBtn.onclick = () => {
      pushHistory();
      state.pages.push({ id: uid('page'), slots: {} });
      state.activePageIndex = state.pages.length - 1;
      state.selectedSlotIndex = null;
      state.swapSourceSlotIndex = null;
      renderAll();
    };
    container.appendChild(addBtn);
  }

  function createFaceGuideSvg() {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 133');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('face-guide-overlay');
    svg.innerHTML = `
      <ellipse cx="50" cy="48" rx="22" ry="28" fill="none" stroke="rgba(59,130,246,0.65)" stroke-width="1.2" stroke-dasharray="3 2"/>
      <path d="M14 133 C16 98, 32 88, 50 88 C68 88, 84 98, 86 133" fill="none" stroke="rgba(59,130,246,0.55)" stroke-width="1.2" stroke-dasharray="3 2"/>
      <line x1="20" y1="45" x2="80" y2="45" stroke="rgba(59,130,246,0.45)" stroke-width="0.9" stroke-dasharray="2 2"/>
      <line x1="50" y1="10" x2="50" y2="123" stroke="rgba(59,130,246,0.35)" stroke-width="0.8" stroke-dasharray="2 3"/>
    `;
    return svg;
  }

  function renderWorkspace() {
    const layout = computeLayout(state.config);
    document.getElementById('summaryCount').textContent = `${layout.count} ảnh`;
    document.getElementById('summaryDetail').innerHTML =
      `Lưới ${layout.cols} cột × ${layout.rows} hàng • Khung thực tế <strong>${layout.slotWidthMm}×${layout.slotHeightMm} mm</strong>` +
      (layout.rotated ? `<span class="badge-info">Đã xoay tối ưu</span>` : '');
    document.getElementById('dimBadge').textContent = `${layout.paperWidthMm} × ${layout.paperHeightMm} mm`;
    document.getElementById('zoomLabel').textContent = `${Math.round(state.viewScale * 100)}%`;

    // Swap banner visibility
    const swapBanner = document.getElementById('swapBanner');
    if (state.swapSourceSlotIndex !== null) {
      swapBanner.style.display = 'flex';
      document.getElementById('swapSourceNum').textContent = state.swapSourceSlotIndex + 1;
    } else {
      swapBanner.style.display = 'none';
    }

    renderPageTabs();
    updateHistoryButtons();

    const maxSheetW = Math.min(520, Math.max(260, window.innerWidth - 36));
    const maxSheetH = window.innerWidth <= 1024 ? Math.max(320, window.innerHeight - 210) : 540;
    const basePxPerMm = Math.min(maxSheetH / layout.paperHeightMm, maxSheetW / layout.paperWidthMm);
    const pxPerMm = basePxPerMm * state.viewScale;
    const sheet = document.getElementById('paperSheet');
    sheet.style.width = `${layout.paperWidthMm * pxPerMm}px`;
    sheet.style.height = `${layout.paperHeightMm * pxPerMm}px`;
    sheet.innerHTML = '';

    if (layout.slots.length === 0) {
      sheet.innerHTML = `<div class="paper-empty-warning">Kích thước khung ảnh lớn hơn khổ giấy hiện tại. Hãy giảm kích thước khung hoặc lề giấy.</div>`;
      return;
    }

    const activePage = state.pages[state.activePageIndex];

    layout.slots.forEach((slot) => {
      const sd = activePage.slots[slot.index];
      const photo = sd ? getPhotoById(sd.photoId) : null;
      const edit = { ...DEFAULT_EDIT, ...(sd?.edit || {}) };
      const isSelected = state.selectedSlotIndex === slot.index;
      const isSwapSource = state.swapSourceSlotIndex === slot.index;

      const el = document.createElement('div');
      el.className = `paper-slot ${isSelected ? 'selected' : ''} ${isSwapSource ? 'swap-source' : ''} ${photo ? 'has-photo' : 'empty'} cut-${state.config.cutMarks}`;
      el.style.left = `${slot.xMm * pxPerMm}px`;
      el.style.top = `${slot.yMm * pxPerMm}px`;
      const wPx = slot.widthMm * pxPerMm;
      const hPx = slot.heightMm * pxPerMm;
      el.style.width = `${wPx}px`;
      el.style.height = `${hPx}px`;

      if (state.config.cutMarks === 'corners') {
        ['tl', 'tr', 'bl', 'br'].forEach((c) => {
          const m = document.createElement('span');
          m.className = `corner-mark ${c}`;
          el.appendChild(m);
        });
      }

      const insets = getFrameInsetsMm(state.config, slot.widthMm, slot.heightMm);
      const cornerPx = (Number(state.config.cornerRadiusMm) || 0) * pxPerMm;
      if (cornerPx > 0) {
        el.style.borderRadius = `${cornerPx}px`;
      }

      if (photo) {
        const frameBox = document.createElement('div');
        frameBox.className = 'slot-frame-box';
        if (cornerPx > 0) {
          frameBox.style.borderRadius = `${cornerPx}px`;
        }
        const frameBg = state.config.frameColor || '#ffffff';
        if (state.config.frameStyle !== 'none') {
          frameBox.style.background = frameBg;
          frameBox.style.padding = `${insets.top * pxPerMm}px ${insets.right * pxPerMm}px ${insets.bottom * pxPerMm}px ${insets.left * pxPerMm}px`;
          frameBox.style.boxShadow = frameBg === '#1f242d' ? 'inset 0 0 0 1px #334155' : 'inset 0 0 0 1px #e8d8df';
        }

        const clip = document.createElement('div');
        clip.className = 'slot-image-clip';
        if (cornerPx > 0) {
          clip.style.borderRadius = state.config.frameStyle === 'none' ? `${cornerPx}px` : `${Math.max(0, cornerPx * 0.5)}px`;
        }
        const img = document.createElement('img');
        img.className = 'slot-img';
        img.src = getPreviewUrlForPhoto(photo);
        img.draggable = false;
        img.style.objectFit = edit.fitMode === 'fit' ? 'contain' : 'cover';
        img.style.filter = `brightness(${edit.brightness}%) contrast(${edit.contrast}%) saturate(${edit.saturation}%) sepia(${edit.sepia || 0}%)`;
        img.style.transform = `translate(${edit.offsetX * 100}%, ${edit.offsetY * 100}%) rotate(${edit.rotation}deg) scale(${(edit.flipH ? -1 : 1) * edit.zoom}, ${(edit.flipV ? -1 : 1) * edit.zoom})`;
        clip.appendChild(img);

        if (state.config.showFaceGuide) {
          clip.appendChild(createFaceGuideSvg());
        }

        const imgBoxWmm = slot.widthMm - insets.left - insets.right;
        const imgBoxHmm = slot.heightMm - insets.top - insets.bottom;
        const effDpi = computeEffectiveDpi(photo.width, photo.height, imgBoxWmm, imgBoxHmm, edit);
        if (effDpi !== null && effDpi < 180) {
          const warn = document.createElement('div');
          warn.className = 'dpi-warning';
          warn.textContent = `⚠ ${effDpi} DPI`;
          warn.title = `Độ phân giải hiệu dụng thấp (~${effDpi} DPI), ảnh có thể hơi mờ khi in.`;
          clip.appendChild(warn);
        }

        frameBox.appendChild(clip);

        // Polaroid caption preview
        if (state.config.frameStyle === 'polaroid' && edit.caption && edit.caption.trim()) {
          const cap = document.createElement('div');
          cap.className = 'slot-caption-bar';
          const capH = insets.bottom * pxPerMm;
          cap.style.height = `${capH}px`;
          cap.style.color = frameBg === '#1f242d' ? '#f8fafc' : '#4a323c';
          cap.style.fontSize = `${Math.max(9, Math.min(capH * 0.54, wPx * 0.11))}px`;
          cap.textContent = edit.caption.trim();
          frameBox.appendChild(cap);
        }

        if (isSelected && state.swapSourceSlotIndex === null) {
          const qa = document.createElement('div');
          qa.className = 'slot-quick-actions';
          qa.onpointerdown = (e) => e.stopPropagation();

          const bSwap = document.createElement('button');
          bSwap.textContent = '⇄';
          bSwap.title = 'Đổi chỗ với ô khác';
          bSwap.onclick = () => {
            state.swapSourceSlotIndex = slot.index;
            renderWorkspace();
          };

          const bRot = document.createElement('button');
          bRot.textContent = '↻';
          bRot.title = 'Xoay 90°';
          bRot.onclick = () => {
            pushHistory();
            updateSlotEdit(slot.index, { rotation: (edit.rotation + 90) % 360 });
          };

          const bDup = document.createElement('button');
          bDup.textContent = '⧉';
          bDup.title = 'Nhân bản ảnh này ra tất cả ô trên trang';
          bDup.onclick = () => {
            pushHistory();
            const count = layout.count;
            for (let i = 0; i < count; i++) {
              activePage.slots[i] = { photoId: sd.photoId, edit: { ...edit } };
            }
            showToast(`Đã nhân bản ra đủ ${count} ô trên trang`);
            renderWorkspace();
          };

          const bDel = document.createElement('button');
          bDel.className = 'danger';
          bDel.textContent = '✕';
          bDel.title = 'Xóa ảnh khỏi ô này';
          bDel.onclick = () => {
            pushHistory();
            delete activePage.slots[slot.index];
            renderWorkspace();
            renderEditor();
          };

          qa.append(bSwap, bRot, bDup, bDel);
          frameBox.appendChild(qa);
        }

        el.appendChild(frameBox);
      } else {
        const ph = document.createElement('div');
        ph.className = 'slot-placeholder';
        ph.innerHTML = `<span>+</span>${wPx > 55 ? `<span>${slot.widthMm}×${slot.heightMm}</span>` : ''}`;
        el.appendChild(ph);
      }

      // Drag & drop events
      el.ondragover = (e) => {
        e.preventDefault();
        el.classList.add('drag-over');
      };
      el.ondragleave = () => el.classList.remove('drag-over');
      el.ondrop = async (e) => {
        e.preventDefault();
        e.stopPropagation();
        el.classList.remove('drag-over');
        const pid = e.dataTransfer.getData('text/photo-id');
        if (pid) {
          pushHistory();
          const phObj = getPhotoById(pid);
          activePage.slots[slot.index] = { photoId: pid, edit: buildSmartSlotEdit(phObj, layout) };
          state.selectedSlotIndex = slot.index;
          renderWorkspace();
          renderEditor();
          return;
        }
        const loaded = await addFiles(e.dataTransfer.files, { autoFill: false });
        if (loaded.length) {
          pushHistory();
          const perPage = Math.max(1, layout.count);
          let pIdx = state.activePageIndex;
          let sIdx = slot.index;
          for (const item of loaded) {
            while (pIdx >= state.pages.length) state.pages.push({ id: uid('page'), slots: {} });
            state.pages[pIdx].slots[sIdx] = { photoId: item.id, edit: buildSmartSlotEdit(item, layout) };
            sIdx++;
            if (sIdx >= perPage) { sIdx = 0; pIdx++; }
          }
          state.selectedSlotIndex = slot.index;
          showToast(`Đã dàn ${loaded.length} ảnh${state.autoBrightOnDrop ? ' & tự cân sáng' : ''}`);
          renderAll();
        }
      };

      // Unified Pointer Events (works smoothly for BOTH mouse & mobile touch!)
      el.onpointerdown = (e) => {
        e.stopPropagation();
        if (e.pointerType === 'mouse' && e.button !== 0) return;

        // If in Swap mode, swap with this slot!
        if (state.swapSourceSlotIndex !== null) {
          const srcIdx = state.swapSourceSlotIndex;
          if (srcIdx !== slot.index) {
            pushHistory();
            const tmp = activePage.slots[srcIdx];
            if (activePage.slots[slot.index]) activePage.slots[srcIdx] = activePage.slots[slot.index];
            else delete activePage.slots[srcIdx];
            if (tmp) activePage.slots[slot.index] = tmp;
            else delete activePage.slots[slot.index];
            showToast(`Đã đổi chỗ ô #${srcIdx + 1} ↔ ô #${slot.index + 1}`);
          }
          state.swapSourceSlotIndex = null;
          state.selectedSlotIndex = slot.index;
          renderWorkspace();
          renderEditor();
          return;
        }

        // If slot is empty -> Tap-to-fill!
        if (!photo) {
          openSlotPicker(slot.index);
          return;
        }

        const wasSelected = state.selectedSlotIndex === slot.index;
        state.selectedSlotIndex = slot.index;
        if (!wasSelected) {
          renderEditor();
        }

        const startX = e.clientX;
        const startY = e.clientY;
        const origX = edit.offsetX || 0;
        const origY = edit.offsetY || 0;
        let moved = false;

        try {
          el.setPointerCapture(e.pointerId);
        } catch {}

        const onMove = (me) => {
          const dx = (me.clientX - startX) / wPx;
          const dy = (me.clientY - startY) / hPx;
          if (!moved && (Math.abs(me.clientX - startX) > 4 || Math.abs(me.clientY - startY) > 4)) {
            moved = true;
            pushHistory();
          }
          if (moved) {
            const nextOffX = Math.max(-1, Math.min(1, origX + dx));
            const nextOffY = Math.max(-1, Math.min(1, origY + dy));
            activePage.slots[slot.index].edit = {
              ...edit,
              offsetX: nextOffX,
              offsetY: nextOffY
            };
            // Live transform update without re-rendering DOM during drag (ultra smooth on mobile!)
            const imgEl = el.querySelector('.slot-img');
            if (imgEl) {
              imgEl.style.transform = `translate(${nextOffX * 100}%, ${nextOffY * 100}%) rotate(${edit.rotation}deg) scale(${(edit.flipH ? -1 : 1) * edit.zoom}, ${(edit.flipV ? -1 : 1) * edit.zoom})`;
            }
          }
        };
        const onUp = () => {
          el.removeEventListener('pointermove', onMove);
          el.removeEventListener('pointerup', onUp);
          el.removeEventListener('pointercancel', onUp);
          renderWorkspace();
        };
        el.addEventListener('pointermove', onMove);
        el.addEventListener('pointerup', onUp);
        el.addEventListener('pointercancel', onUp);
      };

      el.onwheel = (e) => {
        if (!photo || state.selectedSlotIndex !== slot.index) return;
        e.preventDefault();
        const delta = e.deltaY < 0 ? 0.08 : -0.08;
        const nextZoom = Math.max(0.5, Math.min(3.5, Number(((edit.zoom || 1) + delta).toFixed(2))));
        updateSlotEdit(slot.index, { zoom: nextZoom });
      };

      sheet.appendChild(el);
    });
  }

  function renderPhotoTray() {
    document.getElementById('photoCount').textContent = state.photos.length;
    const has = state.photos.length > 0;
    document.getElementById('trayActions').style.display = has ? 'grid' : 'none';
    document.getElementById('uploadDropzone').style.display = has ? 'none' : 'flex';
    const grid = document.getElementById('photoTrayGrid');
    grid.style.display = has ? 'grid' : 'none';
    grid.innerHTML = '';

    state.photos.forEach((p) => {
      const item = document.createElement('div');
      item.className = 'tray-item';
      item.draggable = true;
      item.title = `${p.name} (${p.width}×${p.height}px) — Kéo thả vào ô hoặc bấm nhân bản`;
      item.ondragstart = (e) => e.dataTransfer.setData('text/photo-id', p.id);

      const img = document.createElement('img');
      img.src = p.url;
      img.alt = p.name;

      const ov = document.createElement('div');
      ov.className = 'tray-item-overlay';

      const bFill = document.createElement('button');
      bFill.textContent = '⧉';
      bFill.title = 'Lấp đầy toàn bộ trang bằng ảnh này';
      bFill.onclick = () => {
        pushHistory();
        const count = computeLayout(state.config).count;
        const pg = state.pages[state.activePageIndex];
        for (let i = 0; i < count; i++) {
          pg.slots[i] = { photoId: p.id, edit: { ...DEFAULT_EDIT } };
        }
        showToast(`Đã lấp đầy ${count} ô trên trang ${state.activePageIndex + 1}`);
        renderWorkspace();
      };

      const bDel = document.createElement('button');
      bDel.className = 'danger';
      bDel.textContent = '✕';
      bDel.title = 'Xóa khỏi khay';
      bDel.onclick = () => {
        pushHistory();
        URL.revokeObjectURL(p.url);
        state.photos = state.photos.filter((x) => x.id !== p.id);
        state.pages.forEach((pg) => {
          Object.keys(pg.slots).forEach((k) => {
            if (pg.slots[k]?.photoId === p.id) delete pg.slots[k];
          });
        });
        renderAll();
      };

      ov.append(bFill, bDel);
      item.append(img, ov);
      grid.appendChild(item);
    });
  }

  function renderEditor() {
    const title = document.getElementById('editorTitle');
    const empty = document.getElementById('editorEmpty');
    const ctrls = document.getElementById('editorControls');

    const idx = state.selectedSlotIndex;
    const activePage = state.pages[state.activePageIndex];
    const sd = idx !== null ? activePage.slots[idx] : null;
    const photo = sd ? getPhotoById(sd.photoId) : null;

    title.textContent = idx !== null ? `Chỉnh ảnh trong ô #${idx + 1}` : 'Chỉnh ảnh trong ô';

    if (!photo) {
      empty.style.display = 'block';
      ctrls.style.display = 'none';
      return;
    }

    empty.style.display = 'none';
    ctrls.style.display = 'flex';

    const edit = { ...DEFAULT_EDIT, ...(sd.edit || {}) };
    document.getElementById('metaFileName').textContent = photo.name;
    document.getElementById('metaFileDim').textContent = `${photo.width}×${photo.height}px`;
    document.getElementById('btnFitFill').classList.toggle('active', edit.fitMode === 'fill');
    document.getElementById('btnFitContain').classList.toggle('active', edit.fitMode === 'fit');
    document.getElementById('btnFlipH').classList.toggle('active-outline', edit.flipH);
    document.getElementById('btnFlipV').classList.toggle('active-outline', edit.flipV);

    const inpCap = document.getElementById('inpCaption');
    if (document.activeElement !== inpCap) {
      inpCap.value = edit.caption || '';
    }
    document.getElementById('captionField').style.display =
      state.config.frameStyle === 'polaroid' ? 'flex' : 'none';

    document.querySelectorAll('#filterPills button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.filter === (edit.filterPreset || 'none'));
    });

    document.getElementById('rngZoom').value = edit.zoom;
    document.getElementById('valZoom').textContent = `${Math.round(edit.zoom * 100)}%`;
    document.getElementById('rngBright').value = edit.brightness;
    document.getElementById('valBright').textContent = `${edit.brightness}%`;
    document.getElementById('rngContrast').value = edit.contrast;
    document.getElementById('valContrast').textContent = `${edit.contrast}%`;
    document.getElementById('rngSat').value = edit.saturation;
    document.getElementById('valSat').textContent = `${edit.saturation}%`;
  }

  function updateSlotEdit(slotIdx, patch) {
    const activePage = state.pages[state.activePageIndex];
    const sd = activePage.slots[slotIdx];
    if (!sd) return;
    sd.edit = { ...DEFAULT_EDIT, ...(sd.edit || {}), ...patch };
    renderWorkspace();
    renderEditor();
  }

  function renderAll() {
    renderTheme();
    syncLeftInputs();
    renderPresets();
    renderTemplates();
    renderWorkspace();
    renderPhotoTray();
    renderEditor();
  }

  function escapeHtml(str) {
    return str.replace(/[&<>"']/g, (m) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]));
  }

  // ===== Init & Events =====
  function init() {
    const selPaper = document.getElementById('selPaper');
    PAPER_SIZES.forEach((p) => {
      const opt = document.createElement('option');
      opt.value = p.id;
      opt.textContent = p.name;
      selPaper.appendChild(opt);
    });

    // Left sidebar tabs
    document.querySelectorAll('.sidebar-tabs .tab-btn').forEach((btn) => {
      btn.onclick = () => {
        document.querySelectorAll('.sidebar-tabs .tab-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        ['layout', 'presets', 'templates'].forEach((t) => {
          document.getElementById(`tab-${t}`).style.display = btn.dataset.tab === t ? 'flex' : 'none';
        });
      };
    });

    // Layout inputs
    selPaper.onchange = (e) => { pushHistory(); state.config.paperId = e.target.value; renderAll(); };
    document.getElementById('btnOrientPortrait').onclick = () => { pushHistory(); state.config.orientation = 'portrait'; renderAll(); };
    document.getElementById('btnOrientLandscape').onclick = () => { pushHistory(); state.config.orientation = 'landscape'; renderAll(); };
    document.getElementById('inpSlotW').oninput = (e) => { state.config.slotWidthMm = Math.max(5, Number(e.target.value) || 0); renderWorkspace(); renderPresets(); };
    document.getElementById('inpSlotH').oninput = (e) => { state.config.slotHeightMm = Math.max(5, Number(e.target.value) || 0); renderWorkspace(); renderPresets(); };
    document.getElementById('chkAutoRotate').onchange = (e) => { pushHistory(); state.config.autoRotate = e.target.checked; renderWorkspace(); };
    document.getElementById('chkBorderless').onchange = (e) => { pushHistory(); state.config.borderless = e.target.checked; syncLeftInputs(); renderWorkspace(); };
    document.getElementById('inpMargin').oninput = (e) => { state.config.marginMm = Math.max(0, Number(e.target.value) || 0); renderWorkspace(); };
    document.getElementById('inpGap').oninput = (e) => { state.config.gapMm = Math.max(0, Number(e.target.value) || 0); renderWorkspace(); };
    document.getElementById('chkFaceGuide').onchange = (e) => { state.config.showFaceGuide = e.target.checked; renderWorkspace(); };
    document.getElementById('selDpi').onchange = (e) => { state.config.dpi = Number(e.target.value); };

    document.querySelectorAll('#cutMarksGroup button').forEach((btn) => {
      btn.onclick = () => {
        pushHistory();
        state.config.cutMarks = btn.dataset.cut;
        syncLeftInputs();
        renderWorkspace();
      };
    });

    document.querySelectorAll('#frameStyleGroup button').forEach((btn) => {
      btn.onclick = () => {
        pushHistory();
        state.config.frameStyle = btn.dataset.frame;
        syncLeftInputs();
        renderWorkspace();
        renderEditor();
      };
    });

    document.querySelectorAll('#frameColorGroup .swatch').forEach((sw) => {
      sw.onclick = () => {
        pushHistory();
        state.config.frameColor = sw.dataset.color;
        syncLeftInputs();
        renderWorkspace();
      };
    });

    document.getElementById('inpFrameMm').oninput = (e) => {
      state.config.frameMm = Math.max(1, Number(e.target.value) || 1);
      renderWorkspace();
    };

    document.getElementById('rngCornerMm').oninput = (e) => {
      state.config.cornerRadiusMm = Math.max(0, Number(e.target.value) || 0);
      document.getElementById('valCornerMm').textContent = `${state.config.cornerRadiusMm} mm`;
      renderWorkspace();
    };

    // Mobile Bottom Nav Tab Switcher
    const studioBody = document.querySelector('.studio-body');
    studioBody.setAttribute('data-mob-tab', 'canvas');
    document.querySelectorAll('#mobileNav .mobile-nav-btn').forEach((btn) => {
      btn.onclick = () => {
        const tab = btn.dataset.mobTab;
        studioBody.setAttribute('data-mob-tab', tab);
        document.querySelectorAll('#mobileNav .mobile-nav-btn').forEach((b) => {
          b.classList.toggle('active', b === btn);
        });
        if (tab === 'canvas') renderWorkspace();
      };
    });

    window.addEventListener('resize', () => {
      clearTimeout(init._rz);
      init._rz = setTimeout(() => renderWorkspace(), 120);
    });

    // Undo / Redo & Swap cancel
    document.getElementById('btnUndo').onclick = undo;
    document.getElementById('btnRedo').onclick = redo;
    document.getElementById('btnCancelSwap').onclick = () => {
      state.swapSourceSlotIndex = null;
      renderWorkspace();
    };

    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Escape' && state.swapSourceSlotIndex !== null) {
        state.swapSourceSlotIndex = null;
        renderWorkspace();
      }
    });

    // Save template forms
    function handleSaveTpl(inputId) {
      const inp = document.getElementById(inputId);
      const name = inp.value.trim();
      if (!name) return;
      state.templates.unshift({ id: uid('tpl'), name, config: { ...state.config } });
      saveTemplatesToStorage();
      inp.value = '';
      showToast(`Đã lưu mẫu "${name}"`);
      renderTemplates();
    }
    document.getElementById('formSaveTplQuick').onsubmit = (e) => { e.preventDefault(); handleSaveTpl('inpTplNameQuick'); };
    document.getElementById('formSaveTplTab').onsubmit = (e) => { e.preventDefault(); handleSaveTpl('inpTplNameTab'); };

    // Export / Import templates JSON
    document.getElementById('btnExportTpl').onclick = () => {
      const blob = new Blob([JSON.stringify(state.templates, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'photo-layout-templates.json';
      a.click();
      URL.revokeObjectURL(url);
    };
    document.getElementById('btnImportTpl').onclick = () => document.getElementById('inpImportTplFile').click();
    document.getElementById('inpImportTplFile').onchange = (e) => {
      const f = e.target.files?.[0];
      if (!f) return;
      const r = new FileReader();
      r.onload = (ev) => {
        try {
          const arr = JSON.parse(ev.target.result);
          if (Array.isArray(arr)) {
            const valid = arr.filter((t) => t && t.name && t.config).map((t) => ({ ...t, id: uid('tpl') }));
            state.templates.unshift(...valid);
            saveTemplatesToStorage();
            renderTemplates();
            showToast(`Đã nhập ${valid.length} mẫu`);
          }
        } catch {
          alert('File JSON template không hợp lệ.');
        }
      };
      r.readAsText(f);
      e.target.value = '';
    };

    // Workspace zoom & deselect
    document.getElementById('btnZoomOut').onclick = () => {
      state.viewScale = Math.max(0.5, Number((state.viewScale - 0.15).toFixed(2)));
      renderWorkspace();
    };
    document.getElementById('btnZoomIn').onclick = () => {
      state.viewScale = Math.min(2, Number((state.viewScale + 0.15).toFixed(2)));
      renderWorkspace();
    };
    const stage = document.getElementById('workspaceStage');
    stage.onclick = (e) => {
      if (e.target.id === 'workspaceStage') {
        state.selectedSlotIndex = null;
        state.swapSourceSlotIndex = null;
        renderWorkspace();
        renderEditor();
      }
    };

    // Global Drag & Drop batch onto entire workspace stage!
    stage.ondragover = (e) => {
      e.preventDefault();
      stage.classList.add('stage-drag-over');
    };
    stage.ondragleave = (e) => {
      if (e.target === stage) stage.classList.remove('stage-drag-over');
    };
    stage.ondrop = async (e) => {
      e.preventDefault();
      stage.classList.remove('stage-drag-over');
      if (e.dataTransfer.files && e.dataTransfer.files.length) {
        await addFiles(e.dataTransfer.files, { autoFill: true });
      }
    };

    // Quick Batch Bar: A4 6x9 / 7x10 / Photocard + Auto-Bright All + Global Bright Slider
    function applyQuickA4Mode(slotW, slotH, margin, gap, cornerMm, label) {
      pushHistory();
      Object.assign(state.config, {
        paperId: 'A4',
        orientation: 'portrait',
        slotWidthMm: slotW,
        slotHeightMm: slotH,
        marginMm: margin,
        gapMm: gap,
        autoRotate: true,
        borderless: false,
        cornerRadiusMm: cornerMm,
        showFaceGuide: false
      });
      reflowAllPlacedPhotos();
      const layout = computeLayout(state.config);
      showToast(`Đã chuyển sang ${label} (${layout.count} ảnh/tờ A4)`);
      renderAll();
    }

    document.getElementById('btnQuick6x9').onclick = () =>
      applyQuickA4Mode(60, 90, 5, 3, 0, 'A4 • 6×9 cm');
    document.getElementById('btnQuick7x10').onclick = () =>
      applyQuickA4Mode(70, 100, 3, 2, 0, 'A4 • 7×10 cm');
    document.getElementById('btnQuickPhotocard').onclick = () =>
      applyQuickA4Mode(55, 85, 5, 3, 3, 'A4 • Photocard 5.5×8.5 cm');

    document.querySelectorAll('#autoStyleGroup .style-pill').forEach((btn) => {
      btn.onclick = () => {
        const nextStyle = btn.dataset.style;
        state.batchStyle = nextStyle;
        state.autoBrightOnDrop = nextStyle !== 'original';
        document.getElementById('chkAutoBrightOnDrop').checked = state.autoBrightOnDrop;
        syncLeftInputs();
        renderWorkspace();
        showToast(BATCH_STYLE_LABELS[nextStyle] || 'Đã đổi chế độ làm đẹp');
      };
    });

    const rngGlobalBright = document.getElementById('rngGlobalBright');
    const valGlobalBright = document.getElementById('valGlobalBright');
    rngGlobalBright.oninput = (e) => {
      const val = Number(e.target.value);
      valGlobalBright.textContent = `${val}%`;
      state.pages.forEach((pg) => {
        Object.keys(pg.slots).forEach((k) => {
          const item = pg.slots[k];
          if (item) {
            item.edit = {
              ...DEFAULT_EDIT,
              ...(item.edit || {}),
              brightness: val,
              filterPreset: 'custom'
            };
          }
        });
      });
      renderWorkspace();
      renderEditor();
    };

    document.getElementById('chkAutoFillOnDrop').onchange = (e) => {
      state.autoFillOnDrop = e.target.checked;
    };
    document.getElementById('chkAutoOrientPhoto').onchange = (e) => {
      state.autoOrientPhoto = e.target.checked;
      reflowAllPlacedPhotos();
      renderWorkspace();
    };
    document.getElementById('chkAutoBrightOnDrop').onchange = (e) => {
      state.autoBrightOnDrop = e.target.checked;
      if (!e.target.checked) state.batchStyle = 'original';
      else if (state.batchStyle === 'original') state.batchStyle = 'auto';
      syncLeftInputs();
      renderWorkspace();
    };

    // Photo Tray upload & Tap-to-fill picker
    const inpUpload = document.getElementById('inpUploadPhotos');
    document.getElementById('btnUploadPhotos').onclick = () => inpUpload.click();
    document.getElementById('btnQuickMultiUpload').onclick = () => inpUpload.click();
    document.getElementById('uploadDropzone').onclick = () => inpUpload.click();
    inpUpload.onchange = (e) => { addFiles(e.target.files); e.target.value = ''; };

    const inpSingle = document.getElementById('inpSingleSlotFile');
    document.getElementById('btnPickFromDevice').onclick = () => {
      document.getElementById('slotPickerModal').style.display = 'none';
      inpSingle.click();
    };
    document.getElementById('btnClosePicker').onclick = () => {
      document.getElementById('slotPickerModal').style.display = 'none';
    };
    document.getElementById('slotPickerModal').onclick = (e) => {
      if (e.target.id === 'slotPickerModal') document.getElementById('slotPickerModal').style.display = 'none';
    };
    inpSingle.onchange = async (e) => {
      const loaded = await addFiles(e.target.files, { autoFill: false });
      if (loaded.length && state.pickerTargetSlotIndex !== null) {
        pushHistory();
        const layout = computeLayout(state.config);
        const perPage = Math.max(1, layout.count);
        let pIdx = state.activePageIndex;
        let sIdx = state.pickerTargetSlotIndex;
        for (const item of loaded) {
          while (pIdx >= state.pages.length) state.pages.push({ id: uid('page'), slots: {} });
          state.pages[pIdx].slots[sIdx] = {
            photoId: item.id,
            edit: buildSmartSlotEdit(item, layout)
          };
          sIdx++;
          if (sIdx >= perPage) { sIdx = 0; pIdx++; }
        }
        state.selectedSlotIndex = state.pickerTargetSlotIndex;
        if (loaded.length > 1) {
          showToast(`Đã tự dàn ${loaded.length} ảnh vào tờ A4!`);
        }
        renderAll();
      }
      e.target.value = '';
    };

    document.getElementById('btnBatchFill').onclick = () => {
      const layout = computeLayout(state.config);
      const perPage = layout.count;
      if (!state.photos.length || !perPage) return;
      pushHistory();
      const needed = Math.ceil(state.photos.length / perPage);
      const nextPages = [];
      for (let p = 0; p < needed; p++) {
        const slots = {};
        for (let s = 0; s < perPage; s++) {
          const idx = p * perPage + s;
          if (idx < state.photos.length) {
            slots[s] = {
              photoId: state.photos[idx].id,
              edit: buildSmartSlotEdit(state.photos[idx], layout)
            };
          }
        }
        nextPages.push({ id: uid('page'), slots });
      }
      state.pages = nextPages;
      state.activePageIndex = 0;
      state.selectedSlotIndex = 0;
      showToast(`Đã dàn ${state.photos.length} ảnh sang ${needed} trang${state.autoBrightOnDrop ? ' & tự cân sáng' : ''}`);
      renderAll();
    };

    document.getElementById('btnClearPage').onclick = () => {
      pushHistory();
      state.pages[state.activePageIndex].slots = {};
      state.selectedSlotIndex = null;
      state.swapSourceSlotIndex = null;
      renderWorkspace();
      renderEditor();
    };

    // Editor controls
    const editActive = (patch) => {
      if (state.selectedSlotIndex !== null) updateSlotEdit(state.selectedSlotIndex, patch);
    };
    document.getElementById('btnFitFill').onclick = () => { pushHistory(); editActive({ fitMode: 'fill' }); };
    document.getElementById('btnFitContain').onclick = () => { pushHistory(); editActive({ fitMode: 'fit' }); };
    document.getElementById('btnRot90').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (sd) { pushHistory(); editActive({ rotation: ((sd.edit?.rotation || 0) + 90) % 360 }); }
    };
    document.getElementById('btnFlipH').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (sd) { pushHistory(); editActive({ flipH: !sd.edit?.flipH }); }
    };
    document.getElementById('btnFlipV').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (sd) { pushHistory(); editActive({ flipV: !sd.edit?.flipV }); }
    };
    document.querySelectorAll('#filterPills button').forEach((btn) => {
      btn.onclick = () => {
        const key = btn.dataset.filter;
        const preset = FILTER_PRESETS[key];
        if (!preset) return;
        pushHistory();
        editActive({ ...preset, filterPreset: key });
      };
    });
    document.querySelectorAll('#symbolRow button').forEach((btn) => {
      btn.onclick = () => {
        const inp = document.getElementById('inpCaption');
        const nextVal = (inp.value + btn.dataset.sym).slice(0, 40);
        inp.value = nextVal;
        editActive({ caption: nextVal });
      };
    });
    document.getElementById('inpCaption').oninput = (e) => editActive({ caption: e.target.value });
    document.getElementById('rngZoom').oninput = (e) => editActive({ zoom: Number(e.target.value) });
    document.getElementById('rngBright').oninput = (e) => editActive({ brightness: Number(e.target.value), filterPreset: 'custom' });
    document.getElementById('rngContrast').oninput = (e) => editActive({ contrast: Number(e.target.value), filterPreset: 'custom' });
    document.getElementById('rngSat').oninput = (e) => editActive({ saturation: Number(e.target.value), filterPreset: 'custom' });
    document.getElementById('btnResetSlot').onclick = () => { pushHistory(); editActive({ ...DEFAULT_EDIT }); };
    document.getElementById('btnClearSlot').onclick = () => {
      if (state.selectedSlotIndex !== null) {
        pushHistory();
        delete state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
        renderWorkspace();
        renderEditor();
      }
    };
    document.getElementById('btnApplyAllColor').onclick = () => {
      const pg = state.pages[state.activePageIndex];
      const sd = pg.slots[state.selectedSlotIndex];
      if (!sd) return;
      pushHistory();
      const src = { ...DEFAULT_EDIT, ...(sd.edit || {}) };
      Object.keys(pg.slots).forEach((k) => {
        pg.slots[k].edit = {
          ...DEFAULT_EDIT,
          ...(pg.slots[k].edit || {}),
          brightness: src.brightness,
          contrast: src.contrast,
          saturation: src.saturation,
          sepia: src.sepia || 0,
          filterPreset: src.filterPreset || 'none',
          fitMode: src.fitMode
        };
      });
      showToast('Đã áp dụng ánh sáng & màu cho cả trang');
      renderWorkspace();
    };

    // Header theme switcher (4 aesthetic themes)
    document.querySelectorAll('.theme-dot').forEach((dot) => {
      dot.onclick = () => {
        state.theme = dot.dataset.themeChoice;
        renderTheme();
      };
    });
    document.getElementById('btnEpsonHelp').onclick = () => {
      document.getElementById('epsonModal').style.display = 'flex';
    };
    document.getElementById('btnCloseModal').onclick = () => {
      document.getElementById('epsonModal').style.display = 'none';
    };
    document.getElementById('epsonModal').onclick = (e) => {
      if (e.target.id === 'epsonModal') document.getElementById('epsonModal').style.display = 'none';
    };

    // Print choice modal
    document.getElementById('btnPrint').onclick = () => {
      if (localStorage.getItem(STORAGE_SKIP_PRINT_KEY) === '1') {
        handlePrint();
      } else {
        document.getElementById('printChoiceModal').style.display = 'flex';
      }
    };
    document.getElementById('btnClosePrintModal').onclick = () => {
      document.getElementById('printChoiceModal').style.display = 'none';
    };
    document.getElementById('printChoiceModal').onclick = (e) => {
      if (e.target.id === 'printChoiceModal') document.getElementById('printChoiceModal').style.display = 'none';
    };
    document.getElementById('btnConfirmPrintNow').onclick = () => {
      if (document.getElementById('chkSkipPrintPrompt').checked) {
        localStorage.setItem(STORAGE_SKIP_PRINT_KEY, '1');
      }
      document.getElementById('printChoiceModal').style.display = 'none';
      handlePrint();
    };
    document.getElementById('btnFallbackPdf').onclick = () => {
      document.getElementById('printChoiceModal').style.display = 'none';
      handleExportPdf();
    };

    document.getElementById('btnExportJpg').onclick = () => handleExportImage('jpg');
    document.getElementById('btnExportPng').onclick = () => handleExportImage('png');
    document.getElementById('btnExportPdf').onclick = handleExportPdf;

    // PWA install & Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      document.getElementById('btnInstallPwa').style.display = 'inline-flex';
    });
    document.getElementById('btnInstallPwa').onclick = async () => {
      if (!deferredPwaPrompt) return;
      deferredPwaPrompt.prompt();
      await deferredPwaPrompt.userChoice;
      deferredPwaPrompt = null;
      document.getElementById('btnInstallPwa').style.display = 'none';
    };

    renderAll();
  }

  init();
})();
