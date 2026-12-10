(function () {
  'use strict';

  // Dấu phiên bản để kiểm chứng đúng bản đã deploy (vd curl app.js | grep APP_BUILD).
  // Đổi số này mỗi lần sửa + bump cache service worker cùng số, vì cổng kiểm tra
  // bằng tính năng (vd "đủ 2 nút xoay") không phân biệt được các bản gần nhau.
  const APP_BUILD = 'v15';

  const MM_PER_INCH = 25.4;
  const PT_PER_MM = 72 / 25.4;
  const STORAGE_TPL_KEY = 'epson_photo_layout_templates_v1';
  const STORAGE_THEME_KEY = 'epson_photo_layout_theme_v1';
  const STORAGE_SKIP_PRINT_KEY = 'epson_photo_layout_skip_print_v1';
  const MAX_HISTORY = 40;

  // Lề mặc định theo từng khổ giấy (mm). Khi đổi khổ giấy mà người dùng
  // chưa chỉnh lề tay thì lề tự về đúng giá trị này (sửa lỗi H).
  const DEFAULT_MARGIN_BY_PAPER = { A4: 5, A3: 8, A5: 6, '4R': 5, '5R': 6, LETTER: 5 };

  const PAPER_SIZES = [
    { id: 'A4', name: 'A4 (210 × 297 mm)', widthMm: 210, heightMm: 297 },
    { id: 'A3', name: 'A3 (297 × 420 mm)', widthMm: 297, heightMm: 420 },
    { id: 'A5', name: 'A5 (148 × 210 mm)', widthMm: 148, heightMm: 210 },
    { id: '4R', name: '10×15 cm / 4R (102 × 152 mm)', widthMm: 102, heightMm: 152 },
    { id: '5R', name: '13×18 cm / 5R (127 × 178 mm)', widthMm: 127, heightMm: 178 },
    { id: 'LETTER', name: 'Letter (216 × 279 mm)', widthMm: 216, heightMm: 279 }
  ];

  const PHOTO_PRESETS = [
    { id: 'p-photocard', name: '💜 Photocard Kpop / Idol (55×85 mm)', desc: 'Bo góc 3 mm chuẩn card album', slotWidthMm: 55, slotHeightMm: 85, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'none', frameColor: '#ffffff', cornerRadiusMm: 3, showFaceGuide: false },
    { id: 'p-instax-mini', name: '🌸 Instax Mini (54×86 mm)', desc: 'Viền Polaroid hồng/trắng siêu xinh', slotWidthMm: 54, slotHeightMm: 86, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-instax-sq', name: '✨ Instax Vuông (62×62 mm)', desc: 'Khung vuông Polaroid lưu kỷ niệm', slotWidthMm: 62, slotHeightMm: 62, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#fff6e9', showFaceGuide: false },
    { id: 'p-60x90', name: 'Ảnh 60×90 mm (Ảnh ví)', desc: 'Khung 6×9 cm phổ biến — 9 ảnh/A4', slotWidthMm: 60, slotHeightMm: 90, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-70x100', name: 'Ảnh 70×100 mm (8 ảnh/A4)', desc: 'Khung 7×10 cm tối ưu xếp đủ 8 ảnh/tờ A4', slotWidthMm: 70, slotHeightMm: 100, paperId: 'A4', orientation: 'portrait', marginMm: 3, gapMm: 2, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-3x4', name: 'Ảnh thẻ 3×4 cm', desc: '30×40 mm chuẩn hồ sơ + khung căn mặt', slotWidthMm: 30, slotHeightMm: 40, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 3, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-4x6', name: 'Ảnh thẻ 4×6 cm', desc: '40×60 mm chuẩn hộ chiếu + khung căn mặt', slotWidthMm: 40, slotHeightMm: 60, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 3, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-2x3', name: 'Ảnh thẻ 2×3 cm', desc: '20×30 mm nhỏ gọn + khung căn mặt', slotWidthMm: 20, slotHeightMm: 30, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 2.5, autoRotate: false, cutMarks: 'dashed', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: true },
    { id: 'p-9x13', name: 'Ảnh 9×13 cm (3R)', desc: '90×130 mm lưu album — 4 ảnh/A4', slotWidthMm: 90, slotHeightMm: 130, paperId: 'A4', orientation: 'portrait', marginMm: 6, gapMm: 4, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-10x15', name: 'Ảnh 10×15 cm (4R)', desc: '100×150 mm — 2 ảnh/A4', slotWidthMm: 100, slotHeightMm: 150, paperId: 'A4', orientation: 'landscape', marginMm: 5, gapMm: 4, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-13x18', name: 'Ảnh 13×18 cm (5R)', desc: '130×180 mm khung để bàn — 2 ảnh/A4', slotWidthMm: 130, slotHeightMm: 180, paperId: 'A4', orientation: 'portrait', marginMm: 8, gapMm: 4, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false },
    { id: 'p-15x20', name: 'Ảnh 15×20 cm', desc: '150×200 mm khung lớn — 1 ảnh/A4', slotWidthMm: 150, slotHeightMm: 200, paperId: 'A4', orientation: 'portrait', marginMm: 5, gapMm: 4, autoRotate: true, cutMarks: 'solid', frameStyle: 'none', frameColor: '#ffffff', showFaceGuide: false }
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

  // ===== V13: sticker, khung viền họa tiết, font/màu chữ tay, mẫu có sẵn =====
  // Sticker lưu trong edit.stickers của từng ô: { id, emoji, x, y, size, rot }
  // x/y là tỉ lệ 0..1 theo rộng/cao của ô; size là tỉ lệ theo rộng ô.
  const STICKER_SET = ['♥', '★', '✿', '🎀', '✨', '🦋', '🌸', '💜'];
  const STICKER_FONT = '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif';

  // Khung viền họa tiết: vẽ dọc mép trong của khung ảnh (cả preview lẫn xuất file).
  const PATTERN_STYLES = {
    none: 'Không',
    dots: 'Chấm bi',
    hearts: 'Tim nhỏ',
    flowers: 'Hoa nhỏ'
  };

  // Font chữ tay cho chú thích Polaroid (đã nạp qua Google Fonts ở index.html).
  const CAPTION_FONTS = {
    dancing: '"Dancing Script", "Segoe UI", cursive',
    caveat: '"Caveat", "Segoe UI", cursive',
    patrick: '"Patrick Hand", "Segoe UI", cursive'
  };
  const CAPTION_COLORS = {
    '#e75480': 'Hồng',
    '#4a323c': 'Nâu đậm',
    '#1f2937': 'Đen',
    '#ffffff': 'Trắng',
    '#b45309': 'Vàng nâu'
  };

  // Mẫu xinh có sẵn trong tab Mẫu (bấm 1 chạm là dùng ngay, không xóa ảnh
  // người dùng đã có). Mỗi mẫu gồm: bố cục + khung + họa tiết + chữ mẫu +
  // sticker mẫu đặt sẵn trên ô đầu tiên có ảnh.
  const BUILT_IN_TEMPLATES = [
    {
      id: 'bt-kpop-pink', emoji: '💜', name: 'Photocard Kpop hồng pastel',
      desc: '55×85 mm • Viền Polaroid hồng • Tim nhỏ • Chữ tay hồng',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 55, slotHeightMm: 85, marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#ffe4ec', frameMm: 3, cornerRadiusMm: 3, showFaceGuide: false, borderless: false },
      pattern: 'hearts', caption: 'Yêu ♡', captionFont: 'dancing', captionColor: '#e75480',
      stickers: [
        { emoji: '♥', x: 0.14, y: 0.12, size: 0.2, rot: -12 },
        { emoji: '✨', x: 0.86, y: 0.1, size: 0.18, rot: 10 }
      ]
    },
    {
      id: 'bt-kpop-lavender', emoji: '✨', name: 'Photocard Kpop tím lavender',
      desc: '55×85 mm • Viền Polaroid tím • Chấm bi • Chữ tay tím hồng',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 55, slotHeightMm: 85, marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#efe8ff', frameMm: 3, cornerRadiusMm: 3, showFaceGuide: false, borderless: false },
      pattern: 'dots', caption: 'Sarang ♡', captionFont: 'caveat', captionColor: '#e75480',
      stickers: [
        { emoji: '★', x: 0.15, y: 0.12, size: 0.2, rot: -8 },
        { emoji: '✨', x: 0.85, y: 0.14, size: 0.18, rot: 12 }
      ]
    },
    {
      id: 'bt-birthday', emoji: '🎂', name: 'Sinh nhật',
      desc: '60×90 mm • Viền Polaroid kem • Hoa nhỏ • Chữ chúc mừng',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 60, slotHeightMm: 90, marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#fff6e9', frameMm: 3, cornerRadiusMm: 2, showFaceGuide: false, borderless: false },
      pattern: 'flowers', caption: 'Sinh nhật vui vẻ 🎂', captionFont: 'patrick', captionColor: '#b45309',
      stickers: [
        { emoji: '🎀', x: 0.14, y: 0.11, size: 0.2, rot: -10 },
        { emoji: '✨', x: 0.86, y: 0.12, size: 0.18, rot: 8 }
      ]
    },
    {
      id: 'bt-valentine', emoji: '💘', name: 'Valentine',
      desc: '60×90 mm • Viền Polaroid hồng • Tim nhỏ • Chữ yêu thương',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 60, slotHeightMm: 90, marginMm: 5, gapMm: 3, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#ffe4ec', frameMm: 3, cornerRadiusMm: 2, showFaceGuide: false, borderless: false },
      pattern: 'hearts', caption: 'Yêu thương ♡', captionFont: 'dancing', captionColor: '#e75480',
      stickers: [
        { emoji: '♥', x: 0.13, y: 0.12, size: 0.22, rot: -12 },
        { emoji: '♥', x: 0.87, y: 0.1, size: 0.16, rot: 14 }
      ]
    },
    {
      id: 'bt-graduation', emoji: '🎓', name: 'Tốt nghiệp',
      desc: '70×100 mm • Viền Polaroid trắng • Chấm bi • Chữ chúc mừng',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 70, slotHeightMm: 100, marginMm: 3, gapMm: 2, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#ffffff', frameMm: 3, cornerRadiusMm: 0, showFaceGuide: false, borderless: false },
      pattern: 'dots', caption: 'Tốt nghiệp 2026 🎓', captionFont: 'patrick', captionColor: '#1f2937',
      stickers: [
        { emoji: '✨', x: 0.14, y: 0.11, size: 0.18, rot: -8 },
        { emoji: '★', x: 0.86, y: 0.12, size: 0.2, rot: 10 }
      ]
    },
    {
      id: 'bt-memory', emoji: '🌸', name: 'Kỷ niệm',
      desc: '70×100 mm • Viền Polaroid kem • Hoa nhỏ • Chữ kỷ niệm',
      config: { paperId: 'A4', orientation: 'portrait', slotWidthMm: 70, slotHeightMm: 100, marginMm: 3, gapMm: 2, autoRotate: true, cutMarks: 'corners', frameStyle: 'polaroid', frameColor: '#fff6e9', frameMm: 3, cornerRadiusMm: 2, showFaceGuide: false, borderless: false },
      pattern: 'flowers', caption: 'Kỷ niệm đẹp ✿', captionFont: 'caveat', captionColor: '#4a323c',
      stickers: [
        { emoji: '🌸', x: 0.14, y: 0.11, size: 0.2, rot: -10 },
        { emoji: '♥', x: 0.86, y: 0.12, size: 0.18, rot: 12 }
      ]
    }
  ];

  // 'fit' = whole photo always visible inside the frame (never cropped) | 'fill' = crop photo to fill the frame
  const DEFAULT_FIT_MODE = 'fit';

  // Cut lines must stay readable on paper so photos can be cut along them
  const CUT_LINE_COLOR = '#1f2937';
  const CUT_LINE_MM = 0.35;

  const DEFAULT_EDIT = {
    fitMode: DEFAULT_FIT_MODE,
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
    caption: '',
    captionFont: 'dancing',
    captionColor: '#4a323c',
    // V13: sticker dán trên ảnh (kéo-thả, xoay, to/nhỏ, xóa; in ra cùng ảnh)
    // và khung viền họa tiết ('none' | 'dots' | 'hearts' | 'flowers').
    // LƯU Ý: mảng stickers mặc định được dùng chung qua spread — mọi chỗ sửa
    // sticker PHẢI tạo mảng mới (không mutate tại chỗ) để không lây sang ô khác.
    stickers: [],
    pattern: 'none',
    faceGuide: { dx: 0, dy: 0, scale: 1 } // vị trí khung căn mặt (sửa I4a)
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
      cutMarks: 'solid',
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
    selectedStickerId: null, // sticker đang chọn trong ô đã chọn (V13)
    swapSourceSlotIndex: null,
    pickerTargetSlotIndex: null,
    viewScale: 1,
    batchStyle: 'auto', // 'auto' | 'beauty' | 'vintage' | 'vivid' | 'original'
    autoFillOnDrop: true,
    autoOrientPhoto: true,
    autoBrightOnDrop: true,
    historyPast: [],
    historyFuture: [],
    marginManual: false // true khi người dùng tự gõ lề giấy (sửa lỗi H)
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
    state.selectedStickerId = null;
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
    state.selectedStickerId = null;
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
      gapMm: gap,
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
    if ((edit.fitMode || DEFAULT_FIT_MODE) === 'fill') {
      const srcAsp = srcW / srcH;
      const slotAsp = imgBoxWmm / imgBoxHmm;
      if (srcAsp > slotAsp) usedW = srcH * slotAsp;
      else usedH = srcW / slotAsp;
    }
    usedW /= zoom;
    usedH /= zoom;
    return Math.round(Math.min(usedW / (imgBoxWmm / MM_PER_INCH), usedH / (imgBoxHmm / MM_PER_INCH)));
  }

  // ===== Helpers: số ảnh trên trang, số tấm theo preset, ảnh mờ (sửa B, D, I3) =====
  function countPhotosOnPage(pg) {
    if (!pg || !pg.slots) return 0;
    return Object.values(pg.slots).filter((s) => s && s.photoId).length;
  }

  function countPhotosAllPages() {
    return state.pages.reduce((n, pg) => n + countPhotosOnPage(pg), 0);
  }

  // Tính số tấm xếp được của một preset bằng ĐÚNG hàm computeLayout mà app
  // dùng để vẽ lưới — nhãn hiển thị luôn khớp số khung thật (sửa lỗi B).
  function countForPreset(p) {
    const cfg = {
      ...state.config,
      paperId: p.paperId,
      orientation: p.orientation,
      slotWidthMm: p.slotWidthMm,
      slotHeightMm: p.slotHeightMm,
      marginMm: p.marginMm,
      gapMm: p.gapMm,
      autoRotate: p.autoRotate,
      borderless: false
    };
    return computeLayout(cfg).count;
  }

  // Liệt kê các ảnh có DPI hiệu dụng dưới DPI in đã chọn (sửa I3).
  function collectLowDpiPhotos() {
    const targetDpi = Number(state.config.dpi) || 300;
    const layout = computeLayout(state.config);
    const items = [];
    state.pages.forEach((pg, pIdx) => {
      Object.entries(pg.slots || {}).forEach(([k, sd]) => {
        if (!sd || !sd.photoId) return;
        const photo = getPhotoById(sd.photoId);
        const slot = layout.slots[Number(k)];
        if (!photo || !slot) return;
        const insets = getFrameInsetsMm(state.config, slot.widthMm, slot.heightMm);
        const eff = computeEffectiveDpi(
          photo.width,
          photo.height,
          slot.widthMm - insets.left - insets.right,
          slot.heightMm - insets.top - insets.bottom,
          { ...DEFAULT_EDIT, ...(sd.edit || {}) }
        );
        if (eff !== null && eff < targetDpi) {
          items.push({ page: pIdx + 1, name: photo.name, dpi: eff, severe: eff < 150 });
        }
      });
    });
    return { targetDpi, items };
  }

  // ===== High-DPI Canvas Renderer, Pure-JS PDF, JPG/PNG & Direct Print =====
  // Size + position of the photo inside an imgW × imgH image area, in the area's own units (mm or px).
  // Shared by the print/PDF canvas and the on-screen preview so both always show the exact same framing.
  function computePhotoBox(imgW, imgH, areaW, areaH, edit) {
    const rot90 = (edit.rotation || 0) % 180 !== 0;
    // A 90° turn swaps the usable area
    const boxW = rot90 ? areaH : areaW;
    const boxH = rot90 ? areaW : areaH;
    const imgAsp = imgW / imgH;
    const boxAsp = boxW / boxH;
    let dW, dH;
    if (edit.fitMode === 'fill') {
      // Cover: scale until the area is fully covered, sides overflowing get cropped
      if (imgAsp > boxAsp) { dH = boxH; dW = boxH * imgAsp; }
      else { dW = boxW; dH = boxW / imgAsp; }
    } else {
      // Contain: scale until the whole photo fits, nothing is cropped
      if (imgAsp > boxAsp) { dW = boxW; dH = boxW / imgAsp; }
      else { dH = boxH; dW = boxH * imgAsp; }
    }
    const zoom = edit.zoom || 1;
    return { drawW: dW * zoom, drawH: dH * zoom };
  }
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
      // V13: ảnh mẫu tải từ picsum.photos (có CORS *) — phải xin CORS thì
      // canvas xuất file mới không bị "taint" (toDataURL sẽ nổ nếu ảnh
      // cross-origin không có CORS). Với blob:/data: URL thì thuộc tính này
      // không có tác dụng phụ.
      img.crossOrigin = 'anonymous';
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
        const edit = sanitizeEdit(sd.edit);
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

        const box = computePhotoBox(img.naturalWidth || img.width, img.naturalHeight || img.height, iw, ih, edit);
        ctx.drawImage(img, -box.drawW / 2, -box.drawH / 2, box.drawW, box.drawH);
        ctx.restore();

        // Polaroid caption in bottom border
        if (cfg.frameStyle === 'polaroid' && edit.caption && edit.caption.trim()) {
          ctx.save();
          const capHeightPx = insets.bottom * pxPerMm;
          const fontSizePx = Math.max(12, Math.min(capHeightPx * 0.52, w * 0.1));
          // V13: font + màu chữ tay do người dùng chọn; chờ font web tải xong
          // rồi mới vẽ để file xuất ra đúng font tay (không rơi về font mặc định).
          const capFamily = { dancing: 'Dancing Script', caveat: 'Caveat', patrick: 'Patrick Hand' }[edit.captionFont] || 'Dancing Script';
          try {
            await document.fonts.load(`600 ${fontSizePx}px "${capFamily}"`);
          } catch {}
          ctx.fillStyle =
            cfg.frameColor === '#1f242d' && edit.captionColor === '#4a323c'
              ? '#f8fafc'
              : edit.captionColor || '#4a323c';
          ctx.font = `600 ${fontSizePx}px ${CAPTION_FONTS[edit.captionFont] || CAPTION_FONTS.dancing}`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(edit.caption.trim(), x + w / 2, y + h - capHeightPx / 2, w - 8 * pxPerMm);
          ctx.restore();
        }

        // V13: khung viền họa tiết + sticker — vẽ lên cùng canvas xuất file
        // nên JPG/PDF/in đều có, không chỉ hiển thị trên màn hình.
        drawPatternBorder(ctx, ix, iy, iw, ih, edit.pattern, pxPerMm);
        drawStickersOnCanvas(ctx, edit.stickers, x, y, w, h);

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
        drawCutMarks(ctx, x, y, w, h, pxPerMm, cfg.cutMarks, layout.gapMm);
      }
    }
    return { canvas, layout };
  }

  // ===== V13: khung viền họa tiết + sticker (dùng chung cho preview DOM
  // và xuất JPG/PDF/in — vẽ bằng cùng một hàm nên nhìn sao in vậy) =====
  function traceHeartPath(ctx, cx, cy, s) {
    ctx.beginPath();
    ctx.moveTo(cx, cy + s * 0.9);
    ctx.bezierCurveTo(cx - s * 1.3, cy - s * 0.1, cx - s * 0.7, cy - s, cx, cy - s * 0.25);
    ctx.bezierCurveTo(cx + s * 0.7, cy - s, cx + s * 1.3, cy - s * 0.1, cx, cy + s * 0.9);
    ctx.closePath();
  }

  // Vẽ họa tiết dọc mép trong của khung ảnh (x, y, w, h tính bằng px trên
  // canvas đang vẽ; pxPerMm để cỡ motif theo đúng tỉ lệ in).
  function drawPatternBorder(ctx, x, y, w, h, pattern, pxPerMm) {
    if (!pattern || pattern === 'none' || w <= 0 || h <= 0) return;
    const m = Math.max(2, 2.2 * (pxPerMm || 1)); // cỡ 1 motif ~2.2mm
    const step = m * 2.1;
    const inset = m * 0.95;
    const rx = x + inset, ry = y + inset, rw = w - inset * 2, rh = h - inset * 2;
    if (rw <= 0 || rh <= 0) return;
    const pts = [];
    for (let px = rx; px <= rx + rw + 0.01; px += step) pts.push([px, ry]);
    for (let py = ry + step; py <= ry + rh - step * 0.4; py += step) pts.push([rx + rw, py]);
    for (let px = rx + rw; px >= rx - 0.01; px -= step) pts.push([px, ry + rh]);
    for (let py = ry + rh - step; py >= ry + step * 0.6; py -= step) pts.push([rx, py]);
    ctx.save();
    for (const [px, py] of pts) {
      if (pattern === 'dots') {
        ctx.fillStyle = 'rgba(236,107,135,0.85)';
        ctx.beginPath();
        ctx.arc(px, py, m * 0.32, 0, Math.PI * 2);
        ctx.fill();
      } else if (pattern === 'hearts') {
        ctx.fillStyle = 'rgba(244,114,160,0.9)';
        traceHeartPath(ctx, px, py, m * 0.42);
        ctx.fill();
      } else if (pattern === 'flowers') {
        ctx.fillStyle = 'rgba(249,168,212,0.95)';
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * Math.PI * 2 - Math.PI / 2;
          ctx.beginPath();
          ctx.arc(px + Math.cos(a) * m * 0.3, py + Math.sin(a) * m * 0.3, m * 0.26, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(px, py, m * 0.22, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Vẽ sticker lên canvas xuất file (x, y, w, h là khung ô tính bằng px).
  function drawStickersOnCanvas(ctx, stickers, x, y, w, h) {
    for (const st of stickers || []) {
      if (!st || !st.emoji) continue;
      const px = x + (Number(st.x) || 0.5) * w;
      const py = y + (Number(st.y) || 0.5) * h;
      const size = Math.max(8, (Number(st.size) || 0.22) * w);
      ctx.save();
      ctx.translate(px, py);
      if (st.rot) ctx.rotate(((Number(st.rot) || 0) * Math.PI) / 180);
      ctx.font = `${size}px ${STICKER_FONT}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(st.emoji, 0, 0);
      ctx.restore();
    }
  }

  // Chuẩn hóa edit đọc từ file dự án cũ / dữ liệu lạ: chỉ giữ sticker trong
  // bộ cho phép, kẹp tọa độ/cỡ vào khoảng hợp lệ, font/màu/họa tiết sai thì
  // về mặc định (không bao giờ nổ khi render).
  function sanitizeEdit(edit) {
    const e = { ...DEFAULT_EDIT, ...(edit || {}) };
    if (!Array.isArray(e.stickers)) e.stickers = [];
    else {
      e.stickers = e.stickers
        .filter((s) => s && STICKER_SET.includes(s.emoji))
        .map((s) => ({
          id: s.id || uid('st'),
          emoji: s.emoji,
          x: Math.max(0, Math.min(1, Number(s.x) || 0.5)),
          y: Math.max(0, Math.min(1, Number(s.y) || 0.5)),
          size: Math.max(0.05, Math.min(0.6, Number(s.size) || 0.22)),
          rot: (((Number(s.rot) || 0) % 360) + 360) % 360
        }));
    }
    if (!PATTERN_STYLES[e.pattern]) e.pattern = 'none';
    if (!CAPTION_FONTS[e.captionFont]) e.captionFont = 'dancing';
    if (!CAPTION_COLORS[e.captionColor]) e.captionColor = '#4a323c';
    return e;
  }

  function drawCutMarks(ctx, x, y, w, h, pxPerMm, style, gapMm) {
    ctx.save();
    ctx.strokeStyle = CUT_LINE_COLOR;
    ctx.lineWidth = Math.max(1, CUT_LINE_MM * pxPerMm);
    if (style === 'solid') {
      ctx.strokeRect(x, y, w, h);
    } else if (style === 'dashed') {
      ctx.setLineDash([2.5 * pxPerMm, 1.5 * pxPerMm]);
      ctx.strokeRect(x, y, w, h);
    } else if (style === 'corners') {
      // Corner marks grow with the gap but never run into the neighbouring photo
      const off = Math.min(1, Math.max(0.2, gapMm * 0.3));
      const len = Math.max(0.6, Math.min(4, gapMm - off - 0.3));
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
    ['btnPrint', 'btnExportPdf', 'btnExportPng', 'btnExportJpg', 'btnSaveProject', 'btnOpenProject'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) el.disabled = busy;
    });
  }

  // ===== V13: chia sẻ nhanh sau khi xuất file (Web Share API) =====
  // File đã tải về máy như cũ; modal hiện thêm nút "Chia sẻ" để máy mở bảng
  // chia sẻ hệ thống (Zalo / TikTok / Lưu ảnh... tùy app đã cài). Trình duyệt
  // không hỗ trợ chia sẻ file thì tự ẩn nút Chia sẻ, chỉ giữ "Lưu về máy".
  let lastExport = null; // { files: [{ blob, name }] }
  function showShareModal(files, title, text) {
    lastExport = { files };
    document.getElementById('shareModalTitle').textContent = title || 'Đã xuất xong 🎀';
    document.getElementById('shareModalText').textContent =
      text || 'File đã tải về máy. Bạn có thể chia sẻ ngay sang Zalo, TikTok hoặc lưu vào thư viện ảnh.';
    const shareBtn = document.getElementById('btnShareFile');
    const hint = document.getElementById('shareModalHint');
    let canShareFiles = false;
    try {
      canShareFiles =
        !!navigator.share &&
        !!window.File &&
        files.length > 0 &&
        (!navigator.canShare ||
          navigator.canShare({ files: files.map((f) => new File([f.blob], f.name, { type: f.blob.type })) }));
    } catch {
      canShareFiles = false;
    }
    shareBtn.style.display = canShareFiles ? '' : 'none';
    hint.style.display = canShareFiles ? 'none' : 'block';
    document.getElementById('shareModal').style.display = 'flex';
  }

  async function handleExportPdf() {
    // Sửa D: chặn xuất file trắng khi chưa có ảnh nào trên mọi trang.
    if (!countPhotosAllPages()) {
      showToast('Chưa có ảnh trên trang nào — hãy thêm ảnh trước khi xuất PDF.');
      return;
    }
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
      const fileName = `PhotoLayout_${state.config.paperId}_${state.config.slotWidthMm}x${state.config.slotHeightMm}mm_${state.config.dpi}dpi.pdf`;
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Đã xuất PDF chuẩn ${state.config.dpi} DPI`);
      // V13: hiện nút chia sẻ nhanh sau khi xuất xong.
      showShareModal([{ blob, name: fileName }], 'Đã xuất PDF xong 🎀');
    } finally {
      setBusy(false);
    }
  }

  async function handleExportImage(format) {
    // Sửa D: chặn xuất file trắng khi trang hiện tại chưa có ảnh nào.
    if (!countPhotosOnPage(state.pages[state.activePageIndex])) {
      showToast('Trang hiện tại chưa có ảnh — hãy thêm ảnh trước khi xuất.');
      return;
    }
    setBusy(true);
    try {
      const pg = state.pages[state.activePageIndex];
      const { canvas } = await renderPageToCanvas(pg, state.config);
      const isJpg = format === 'jpg';
      const fileName = `PhotoLayout_Trang${state.activePageIndex + 1}_${state.config.paperId}_${state.config.slotWidthMm}x${state.config.slotHeightMm}mm_${state.config.dpi}dpi.${format}`;
      const blob = await new Promise((resolve) => canvas.toBlob(resolve, isJpg ? 'image/jpeg' : 'image/png', 0.95));
      if (!blob) {
        showToast('Không xuất được file — ảnh đang tải dở, thử lại sau vài giây.');
        return;
      }
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fileName;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Đã xuất ${format.toUpperCase()} trang ${state.activePageIndex + 1} (${state.config.dpi} DPI)`);
      // V13: hiện nút chia sẻ nhanh sau khi xuất xong.
      showShareModal([{ blob, name: fileName }], `Đã xuất ${format.toUpperCase()} xong 🎀`);
    } finally {
      setBusy(false);
    }
  }

  // Sửa I5: xuất JPG tất cả các trang có ảnh (tải lần lượt, tên file có số trang).
  async function handleExportJpgAll() {
    const pagesWithPhotos = state.pages
      .map((pg, i) => ({ pg, i }))
      .filter(({ pg }) => countPhotosOnPage(pg) > 0);
    if (!pagesWithPhotos.length) {
      showToast('Chưa có ảnh trên trang nào — hãy thêm ảnh trước khi xuất JPG.');
      return;
    }
    setBusy(true);
    try {
      const exported = [];
      for (const { pg, i } of pagesWithPhotos) {
        const { canvas } = await renderPageToCanvas(pg, state.config);
        const fileName = `PhotoLayout_Trang${i + 1}_${state.config.paperId}_${state.config.slotWidthMm}x${state.config.slotHeightMm}mm_${state.config.dpi}dpi.jpg`;
        const blob = await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.95));
        if (!blob) {
          showToast('Không xuất được file — ảnh đang tải dở, thử lại sau vài giây.');
          return;
        }
        exported.push({ blob, name: fileName });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        // Tải lần lượt, nghỉ ngắn giữa các file để trình duyệt không chặn.
        await new Promise((r) => setTimeout(r, 400));
      }
      showToast(`Đã xuất JPG đủ ${pagesWithPhotos.length} trang có ảnh (${state.config.dpi} DPI)`);
      // V13: hiện nút chia sẻ nhanh (chia sẻ được cả ${exported.length} file cùng lúc).
      showShareModal(exported, `Đã xuất JPG ${exported.length} trang xong 🎀`);
    } finally {
      setBusy(false);
    }
  }

  // ===== Lưu / Mở dự án (file .json) — sửa I1 =====
  // Chuyển ảnh trong khay thành data URL để nhúng vào file dự án.
  function photoToDataUrl(photo, maxDim = 2400) {
    return new Promise((resolve) => {
      const draw = (source) => {
        const scale = Math.min(
          1,
          maxDim / Math.max(source.naturalWidth || source.width, source.naturalHeight || source.height)
        );
        const w = Math.max(1, Math.round((source.naturalWidth || source.width) * scale));
        const h = Math.max(1, Math.round((source.naturalHeight || source.height) * scale));
        const c = document.createElement('canvas');
        c.width = w;
        c.height = h;
        c.getContext('2d').drawImage(source, 0, 0, w, h);
        resolve(c.toDataURL('image/jpeg', 0.92));
      };
      const raw = photo._rawImg;
      if (raw && raw.complete && raw.naturalWidth) draw(raw);
      else loadImageObj(photo.url).then(draw).catch(() => resolve(photo.url));
    });
  }

  async function handleSaveProject() {
    if (!state.photos.length && !countPhotosAllPages()) {
      showToast('Chưa có ảnh hay bố cục nào để lưu thành dự án.');
      return;
    }
    setBusy(true);
    try {
      const photos = [];
      for (const p of state.photos) {
        photos.push({
          id: p.id,
          name: p.name,
          width: p.width,
          height: p.height,
          // Sửa lỗi Đặt lại: giữ lại liên kết ảnh gốc để mở dự án xong nút
          // Đặt lại vẫn trả ô về ảnh gốc được (không có thì bỏ qua, không lỗi).
          whitenedFrom: p.whitenedFrom || undefined,
          dataUrl: await photoToDataUrl(p)
        });
      }
      const project = {
        app: 'photo-studio-project',
        version: 1,
        savedAt: new Date().toISOString(),
        config: state.config,
        activePageIndex: state.activePageIndex,
        pages: state.pages,
        photos
      };
      const json = JSON.stringify(project);
      const sizeMB = (json.length / 1048576).toFixed(1);
      if (json.length > 20 * 1048576) {
        const ok = window.confirm(
          `File dự án khoảng ${sizeMB} MB (ảnh nhiều/nặng). Trình duyệt mở lại file lớn sẽ chậm. Vẫn lưu?`
        );
        if (!ok) return;
      }
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `PhotoStudio_DuAn_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 5000);
      showToast(`Đã lưu dự án (${photos.length} ảnh, ~${sizeMB} MB) — mở lại bằng nút "Mở"`);
    } finally {
      setBusy(false);
    }
  }

  async function handleOpenProjectFile(file) {
    try {
      const data = JSON.parse(await file.text());
      if (!data || data.app !== 'photo-studio-project' || !Array.isArray(data.photos) || !Array.isArray(data.pages)) {
        alert('File này không phải file dự án Photo Studio.');
        return;
      }
      const newPhotos = [];
      for (const p of data.photos) {
        if (!p.dataUrl) continue;
        try {
          const img = await loadImageObj(p.dataUrl);
          newPhotos.push({
            id: p.id || uid('photo'),
            name: p.name || 'anh.jpg',
            url: p.dataUrl,
            width: img.naturalWidth,
            height: img.naturalHeight,
            stats: analyzePhotoStats(img),
            _rawImg: img,
            enhancedCache: {},
            whitenedFrom: p.whitenedFrom || undefined
          });
        } catch {}
      }
      const validIds = new Set(newPhotos.map((p) => p.id));
      const pages = data.pages
        .map((pg) => {
          const slots = {};
          Object.entries(pg.slots || {}).forEach(([k, sd]) => {
            if (sd && validIds.has(sd.photoId)) {
              slots[k] = { photoId: sd.photoId, edit: sanitizeEdit(sd.edit) };
            }
          });
          return { id: uid('page'), slots };
        })
        .filter((pg) => Object.keys(pg.slots).length > 0);
      if (!pages.length) pages.push({ id: uid('page'), slots: {} });
      pushHistory();
      state.photos.forEach((p) => {
        if (p.url && p.url.startsWith('blob:')) URL.revokeObjectURL(p.url);
      });
      state.photos = newPhotos;
      state.pages = pages;
      if (data.config) state.config = { ...state.config, ...data.config };
      state.activePageIndex = Math.min(data.activePageIndex || 0, pages.length - 1);
      state.selectedSlotIndex = null;
      state.swapSourceSlotIndex = null;
      state.marginManual = false;
      renderAll();
      showToast(`Đã mở dự án: ${newPhotos.length} ảnh, ${pages.length} trang`);
    } catch {
      alert('Không đọc được file dự án (file hỏng hoặc sai định dạng).');
    }
  }

  async function handlePrint() {
    // Sửa D: chặn in khi chưa có ảnh nào trên mọi trang.
    if (!countPhotosAllPages()) {
      showToast('Chưa có ảnh trên trang nào — hãy thêm ảnh trước khi in.');
      return;
    }
    setBusy(true);
    // Watchdog độc lập cho flow in: luôn bật lại các nút header sau 15 giây,
    // dù hộp thoại in hệ thống không bao giờ mở ra, afterprint không bắn,
    // hay một await nào đó trong flow in bị treo. Cố tình KHÔNG lưu id để
    // clear ở bất kỳ đường nào: setBusy(false) chỉ gỡ disabled nên chạy thừa
    // cũng vô hại; timer này đặt ngay sau setBusy(true) nên bao phủ mọi điểm
    // treo có thể xảy ra phía dưới (render trang, tải ảnh iframe, print()).
    setTimeout(() => setBusy(false), 15000);
    // Sửa A: lưu vị trí cuộn để khôi phục sau khi in xong.
    // Nguyên nhân gây lệch trang cũ: iframe in đặt position:fixed ở right:0
    // bottom:0 + gọi iframe.contentWindow.focus() — khi trang đang tràn ngang
    // (xem lỗi C), trình duyệt cuộn ngang để đưa iframe vào tầm nhìn làm toàn
    // bộ trang lệch trái ~60–70px, và không có code nào trả lại vị trí cuộn.
    const savedX = window.scrollX;
    const savedY = window.scrollY;
    let iframe = null;
    let finished = false;
    const finishPrint = () => {
      if (finished) return;
      finished = true;
      window.removeEventListener('afterprint', finishPrint);
      if (iframe && iframe.parentNode) iframe.parentNode.removeChild(iframe);
      iframe = null;
      window.scrollTo(savedX, savedY);
      // Bật lại các nút header ngay khi in xong (kể cả khi afterprint bắn
      // nhưng hàm async handlePrint còn đang treo ở đâu đó chưa tới finally).
      setBusy(false);
    };
    try {
      const layout = computeLayout(state.config);
      const urls = [];
      for (const pg of state.pages) {
        const { canvas } = await renderPageToCanvas(pg, state.config);
        urls.push(canvas.toDataURL('image/jpeg', 0.98));
      }
      iframe = document.createElement('iframe');
      iframe.setAttribute('aria-hidden', 'true');
      // Đặt iframe ngoài màn hình (absolute, left:-9999px) thay vì fixed ở
      // góc phải — không bao giờ thành mục tiêu cuộn của trình duyệt, và
      // KHÔNG gọi focus() lên nó nữa.
      iframe.style.cssText = 'position:absolute;left:-9999px;top:0;width:0;height:0;border:0;';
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
      // Dọn dẹp ngay khi hộp thoại in đóng (kể cả khi người dùng bấm Hủy) —
      // afterprint bắn ở cả 2 cửa sổ; fallback timeout phòng trường hợp
      // trình duyệt không bắn sự kiện (bản in đã được chụp snapshot khi hộp
      // thoại mở nên gỡ iframe sau 10 giây vẫn an toàn).
      const iwin = iframe.contentWindow;
      iwin.addEventListener('afterprint', finishPrint);
      window.addEventListener('afterprint', finishPrint);
      setTimeout(finishPrint, 10000);
      iwin.print();
    } catch {
      finishPrint();
      showToast('Không mở được hộp thoại in — thử tải PDF rồi in từ file.');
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

  function getPortraitFramingOffset(photo, layout, rotation) {
    const none = { offsetX: 0, offsetY: 0 };
    if (!photo || photo.height <= photo.width) return none;
    const slotLong = Math.max(layout.slotWidthMm, layout.slotHeightMm);
    const slotShort = Math.min(layout.slotWidthMm, layout.slotHeightMm);
    const photoRatio = photo.height / photo.width;
    const slotRatio = slotLong / slotShort;
    if (photoRatio <= slotRatio * 1.06) return none;
    const excess = (photoRatio / slotRatio - 1) / 2;
    const safeShift = Number(Math.min(0.14, excess * 0.55).toFixed(3));
    const rot90 = (rotation || 0) % 180 !== 0;
    return rot90 ? { offsetX: -safeShift, offsetY: 0 } : { offsetX: 0, offsetY: safeShift };
  }

  function buildSmartSlotEdit(photo, layout, existingEdit) {
    const base = { ...DEFAULT_EDIT, ...(existingEdit || {}) };
    if (photo && state.autoOrientPhoto && layout && layout.slotWidthMm !== layout.slotHeightMm) {
      const photoLandscape = photo.width > photo.height;
      const slotLandscape = layout.slotWidthMm > layout.slotHeightMm;
      base.rotation = photoLandscape !== slotLandscape ? 90 : 0;
    }

    // Smart Portrait Framing only matters when the photo gets cropped ('fill'),
    // and only on fresh placements so manual pans are kept
    if (photo && !existingEdit && base.fitMode === 'fill') {
      Object.assign(base, getPortraitFramingOffset(photo, layout, base.rotation));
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

  // V13: ảnh mẫu giờ là ẢNH THẬT từ picsum.photos (seed cố định nên 6 ảnh
  // luôn giống nhau mỗi lần bấm). Ảnh tải qua loadImageObj có CORS nên canvas
  // xuất file không bị "taint". Nếu mất mạng / picsum không tải được thì vẽ
  // phong cảnh bằng canvas (bầu trời + núi + mặt trời...) thay vì nền trơn +
  // emoji như trước — vẫn giống ảnh thật để thử mọi tính năng.
  function makeFallbackScene(seedIdx) {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 1200;
    const ctx = c.getContext('2d');
    const skies = [
      ['#fbcfe8', '#fde68a'], ['#c7d2fe', '#ddd6fe'], ['#bbf7d0', '#fef9c3'],
      ['#fed7aa', '#fbcfe8'], ['#bae6fd', '#e0f2fe'], ['#fecaca', '#fde68a']
    ];
    const [sky1, sky2] = skies[seedIdx % skies.length];
    const g = ctx.createLinearGradient(0, 0, 0, 1200);
    g.addColorStop(0, sky1);
    g.addColorStop(1, sky2);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 900, 1200);
    // Mặt trời / mặt trăng
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.beginPath();
    ctx.arc(680 + (seedIdx % 3) * 30, 210, 90, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.arc(680 + (seedIdx % 3) * 30, 210, 130, 0, Math.PI * 2);
    ctx.fill();
    // Mây
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (const [cx, cy, r] of [[220, 220, 70], [300, 250, 50], [560, 330, 60], [180, 420, 45]]) {
      ctx.beginPath();
      ctx.ellipse(cx, cy, r * 1.6, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Dãy núi xa / gần
    const hills = [
      ['#a7c4a0', 0.55, 150], ['#7ba05b', 0.68, 190], ['#4d7c4f', 0.8, 230]
    ];
    hills.forEach(([color, baseY, amp], hi) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, 1200);
      ctx.lineTo(0, 1200 * baseY + Math.sin(hi * 2.1) * 40);
      for (let x = 0; x <= 900; x += 30) {
        ctx.lineTo(x, 1200 * baseY + Math.sin(x / 170 + hi * 2.3) * amp * 0.4 + Math.cos(x / 90 + hi) * 26);
      }
      ctx.lineTo(900, 1200);
      ctx.closePath();
      ctx.fill();
    });
    // Mặt nước phản chiếu phía dưới
    ctx.fillStyle = 'rgba(255,255,255,0.25)';
    ctx.fillRect(0, 980, 900, 220);
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    for (let i = 0; i < 14; i++) {
      const yy = 1000 + i * 15;
      ctx.fillRect(60 + ((i * 137) % 700), yy, 90 + ((i * 53) % 120), 4);
    }
    // Chim
    ctx.strokeStyle = 'rgba(60,50,60,0.7)';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    for (const [bx, by, s] of [[250, 300, 26], [330, 270, 20], [420, 330, 24]]) {
      ctx.beginPath();
      ctx.moveTo(bx - s, by);
      ctx.quadraticCurveTo(bx - s / 2, by - s * 0.6, bx, by);
      ctx.quadraticCurveTo(bx + s / 2, by - s * 0.6, bx + s, by);
      ctx.stroke();
    }
    return c;
  }

  async function addSamplePhotos() {
    // Sửa (v14): chặn bấm trùng + hiện trạng thái đang tải. Trước đây bấm 2 lần
    // trong lúc picsum đang tải (mất ~5s) thì chạy 2 lượt song song → 12 ảnh
    // trong khay, mà nút vẫn hiện như bình thường nên người dùng tưởng nút hỏng.
    // Sửa (v15): v14 chỉ chặn bấm đúp TRONG LÚC tải — bấm lại SAU KHI tải xong
    // vẫn thêm 6 ảnh trùng (khay thành 12). Giờ chỉ thêm những mẫu chưa có
    // trong khay (nhận diện bằng seed); nếu đủ 6 mẫu rồi thì báo và không thêm.
    const seeds = ['photostudio-hoa', 'photostudio-bien', 'photostudio-nui', 'photostudio-nang', 'photostudio-rung', 'photostudio-chieu'];
    const hasSample = (seed, idx) =>
      state.photos.some((p) => p._sampleSeed === seed
        || (typeof p.url === 'string' && p.url.includes(`/seed/${seed}/`))
        || p.name === `Ảnh mẫu ${idx + 1}.jpg`);
    const missing = seeds
      .map((seed, idx) => ({ seed, idx }))
      .filter(({ seed, idx }) => !hasSample(seed, idx));
    if (missing.length === 0) {
      showToast('Ảnh mẫu đã có đủ trong khay rồi');
      return;
    }
    if (state._sampleLoading) return;
    state._sampleLoading = true;
    const sampleBtn = document.getElementById('btnSamplePhotos');
    const sampleBtnLabel = sampleBtn ? sampleBtn.textContent : '';
    if (sampleBtn) {
      sampleBtn.disabled = true;
      sampleBtn.textContent = '⏳ Đang tải ảnh mẫu...';
    }
    try {
    const loaded = [];
    for (const { seed, idx: i } of missing) {
      const label = `Ảnh mẫu ${i + 1}`;
      let img = null;
      let url = '';
      try {
        url = `https://picsum.photos/seed/${seed}/900/1200`;
        img = await loadImageObj(url);
        if (!img.naturalWidth) throw new Error('empty image');
      } catch {
        // Mất mạng / picsum lỗi: dùng phong cảnh vẽ bằng canvas.
        const scene = makeFallbackScene(i);
        url = scene.toDataURL('image/jpeg', 0.92);
        img = await loadImageObj(url);
      }
      loaded.push({
        id: uid('photo'),
        name: `${label}.jpg`,
        url,
        width: img.naturalWidth,
        height: img.naturalHeight,
        stats: analyzePhotoStats(img),
        _rawImg: img,
        enhancedCache: {},
        _sampleSeed: seed
      });
    }
    state.photos.push(...loaded);
    pushHistory();
    autoPlacePhotosIntoEmptySlots(loaded);
    showToast(`Đã thêm ${loaded.length} ảnh mẫu để thử nhanh`);
    renderAll();
    } finally {
      state._sampleLoading = false;
      if (sampleBtn) {
        sampleBtn.disabled = false;
        sampleBtn.textContent = sampleBtnLabel;
      }
    }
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
        state.pages[state.activePageIndex].slots[slotIndex] = {
          photoId: p.id,
          edit: buildSmartSlotEdit(p, computeLayout(state.config))
        };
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

<<<<<<< HEAD
    // Sync Quick A4 Size Pills — so sánh theo kích thước KHUNG THỰC TẾ
    // (layout sau tự xoay), không theo số ghi trong config. Vd mẫu Kpop ghi
    // 55×85 nhưng autoRotate xếp thành ô 85×55 (2 cột × 5 hàng): pill
    // "Card 5.5×8.5" phải sáng, pill "6×9" phải tắt — trước đây so số config
    // nên khi người dùng gõ tay cỡ đã xoay (vd 90×60) thì không pill nào sáng
    // dù thực chất đó vẫn là cỡ 6×9. So khớp cả 2 chiều (w×h hoặc h×w).
    const effLayout = computeLayout(cfg);
    const effIs = (w, h) =>
      cfg.paperId === 'A4' &&
      ((effLayout.slotWidthMm === w && effLayout.slotHeightMm === h) ||
        (effLayout.slotWidthMm === h && effLayout.slotHeightMm === w));
    document.getElementById('btnQuick6x9').classList.toggle('active', effIs(60, 90));
    document.getElementById('btnQuick7x10').classList.toggle('active', effIs(70, 100));
    document.getElementById('btnQuickPhotocard').classList.toggle('active', effIs(55, 85));
=======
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
    document.getElementById('btnQuick10x15').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 100 && cfg.slotHeightMm === 150
    );
    document.getElementById('btnQuick13x18').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 130 && cfg.slotHeightMm === 180
    );
    document.getElementById('btnQuick15x20').classList.toggle(
      'active',
      cfg.paperId === 'A4' && cfg.slotWidthMm === 150 && cfg.slotHeightMm === 200
    );
>>>>>>> e0c6eca (Keep photos uncropped by default, add delete-all button, bolder cut lines, add 10x15/13x18/15x20 sizes)

    // Sync 5 Auto-Beauty Style Pills
    document.querySelectorAll('#autoStyleGroup .style-pill').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.style === state.batchStyle);
    });

    // Sửa H: ghi chú rõ lề đang là tự động theo khổ giấy hay chỉnh tay.
    const marginHint = document.getElementById('marginHint');
    const btnResetMargin = document.getElementById('btnResetMargin');
    if (marginHint && btnResetMargin) {
      if (cfg.borderless) {
        marginHint.textContent = 'Đang in tràn lề (lề = 0 mm) — tắt "In tràn lề" để chỉnh lề.';
        btnResetMargin.style.display = 'none';
      } else if (state.marginManual) {
        marginHint.textContent = `Lề đang chỉnh tay (${cfg.marginMm} mm) — không tự đổi theo khổ giấy.`;
        btnResetMargin.style.display = 'inline-flex';
      } else {
        marginHint.textContent = `Lề tự động theo khổ ${cfg.paperId} (${cfg.marginMm} mm).`;
        btnResetMargin.style.display = 'none';
      }
    }
  }

  function renderPresets() {
    const container = document.getElementById('presetList');
    container.innerHTML = '';
    // Sửa (v14): preset đang sáng phải khớp kích thước KHUNG THỰC TẾ (sau tự
    // xoay), so khớp cả 2 chiều — cùng lý do như pill cỡ nhanh ở syncLeftInputs.
    const effLayout = computeLayout(state.config);
    const effIsPreset = (p) =>
      state.config.paperId === p.paperId &&
      ((effLayout.slotWidthMm === p.slotWidthMm && effLayout.slotHeightMm === p.slotHeightMm) ||
        (effLayout.slotWidthMm === p.slotHeightMm && effLayout.slotHeightMm === p.slotWidthMm));
    PHOTO_PRESETS.forEach((p) => {
      const active = effIsPreset(p);
      const btn = document.createElement('button');
      btn.className = `preset-card ${active ? 'active' : ''}`;
      // Sửa B: số tấm hiển thị được TÍNH từ đúng hàm xếp lưới (countForPreset),
      // không hard-code trong desc nữa — đổi công thức xếp thì nhãn tự đổi theo.
      const presetCount = countForPreset(p);
      btn.innerHTML = `<div class="preset-name">${p.name}</div><div class="preset-desc">${p.desc}</div><div class="preset-count">Xếp được ${presetCount} tấm/A4</div>`;
      btn.onclick = () => {
        pushHistory();
        // Sửa H: preset là lựa chọn bố cục, không phải chỉnh lề tay — lề
        // quay lại chế độ tự động theo khổ giấy.
        state.marginManual = false;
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

  // V13: áp 1 mẫu xinh có sẵn — chỉ đổi bố cục/khung + gắn họa tiết, chữ mẫu
  // và sticker mẫu lên các ô ĐÃ CÓ ảnh; KHÔNG xóa ảnh người dùng, không dọn
  // trang. Chữ/sticker mẫu chỉ gắn lên ô đầu tiên có ảnh để không rối mắt.
  function applyBuiltInTemplate(tpl) {
    pushHistory();
    state.marginManual = false;
    Object.assign(state.config, tpl.config);
    let firstFilled = null;
    let placedCount = 0;
    state.pages.forEach((pg) => {
      Object.values(pg.slots || {}).forEach((sd) => {
        if (!sd || !sd.photoId) return;
        placedCount++;
        const edit = sanitizeEdit(sd.edit);
        edit.pattern = tpl.pattern;
        edit.caption = tpl.caption;
        edit.captionFont = tpl.captionFont;
        edit.captionColor = tpl.captionColor;
        sd.edit = edit;
        if (!firstFilled) firstFilled = sd;
      });
    });
    if (firstFilled && tpl.stickers) {
      const edit = sanitizeEdit(firstFilled.edit);
      const existing = edit.stickers || [];
      edit.stickers = [
        ...existing,
        ...tpl.stickers.map((s) => ({ id: uid('st'), ...s }))
      ].slice(0, 12);
      firstFilled.edit = edit;
    }
    renderAll();
    showToast(
      placedCount > 0
        ? `Đã áp dụng mẫu "${tpl.name}" cho ${placedCount} ảnh trên trang`
        : `Đã áp dụng mẫu "${tpl.name}" — thêm ảnh vào trang để thấy chữ và sticker mẫu`
    );
  }

  function renderTemplates() {
    document.getElementById('tplCount').textContent = BUILT_IN_TEMPLATES.length + state.templates.length;
    document.getElementById('btnExportTpl').disabled = state.templates.length === 0;
    const list = document.getElementById('templateList');
    list.innerHTML = '';

    // Mẫu xinh có sẵn (luôn hiện đầu tab, bấm 1 chạm là dùng ngay).
    const builtinTitle = document.createElement('div');
    builtinTitle.className = 'builtin-section-title';
    builtinTitle.textContent = '🌸 Mẫu xinh có sẵn — bấm là dùng ngay';
    list.appendChild(builtinTitle);
    BUILT_IN_TEMPLATES.forEach((tpl) => {
      const btn = document.createElement('button');
      btn.className = 'preset-card builtin-card';
      btn.innerHTML = `<div class="builtin-emoji">${tpl.emoji}</div><div class="preset-name">${escapeHtml(tpl.name)}</div><div class="preset-desc">${escapeHtml(tpl.desc)}</div>`;
      btn.onclick = () => applyBuiltInTemplate(tpl);
      list.appendChild(btn);
    });

    // Mẫu người dùng đã lưu (như cũ).
    if (state.templates.length > 0) {
      const userTitle = document.createElement('div');
      userTitle.className = 'builtin-section-title';
      userTitle.textContent = '💾 Mẫu của bạn đã lưu';
      list.appendChild(userTitle);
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
        // Sửa H: áp mẫu là lựa chọn bố cục — lề quay lại chế độ tự động.
        state.marginManual = false;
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
    // Sửa (v14): nút "+ Thêm trang" KHÔNG nằm trong #pageTabs nữa. Trước đây
    // nó là con cuối của vùng cuộn ngang nên ở màn hẹp (vd 360px, vùng tab
    // chỉ còn ~138px) nút bị đẩy ra ngoài vùng nhìn thấy, trông như bị cắt
    // kèm thanh cuộn ngang. Giờ nút đứng riêng trong .workspace-bar, trước
    // cụm thu phóng, không bao giờ bị cuộn mất (renderPageTabs chạy lại nhiều
    // lần nên phải gỡ nút cũ trong bar trước khi gắn nút mới).
    const bar = document.querySelector('.workspace-bar');
    if (bar) {
      bar.querySelectorAll(':scope > .btn-add-page').forEach((b) => b.remove());
      const zoomEl = bar.querySelector('.zoom-controls');
      if (zoomEl) bar.insertBefore(addBtn, zoomEl);
      else bar.appendChild(addBtn);
    }
  }

  // Sửa I4a: khung căn mặt giờ nhận vị trí/kích thước từ edit.faceGuide
  // (kéo di chuyển được, có nút "Căn giữa mặt" và chỉnh cỡ khung).
  // Đây chỉ là khung hướng dẫn hiển thị trên màn hình, KHÔNG in ra giấy.
  // Sửa lỗi khung căn mặt kéo ra ngoài ô (vòng 2): giới hạn theo TOÀN BỘ hình
  // khung, không chỉ oval. Bản sửa trước chỉ chặn oval (rx=22) + núm kéo nên
  // cung vai vẫn lọt ra ngoài: đo bằng Chrome thật, kéo hết cỡ sang trái thì
  // cung vai thừa 15px ngoài ô, kéo xuống hết cỡ thì cung vai nằm hẳn dưới ô.
  // Hình học thật (đã đo bằng Chrome thật, không phải đoán): hộp SVG = rộng W,
  // cao 1.33W, neo ở mép trên vùng ảnh (thẻ <svg> có viewBox nhưng không đặt
  // width/height nên chiều cao suy ra từ tỉ lệ nội tại — CSS inset:0 chỉ neo
  // vị trí, không ép chiều cao). Toàn bộ hình khung trong viewBox 100×133 có
  // khung bao x∈[14,86], y∈[10,133] (oval + cung vai + đường kẻ + núm kéo).
  // Transform là translate(dx, dy) scale() với gốc ở giữa hộp SVG, nên theo
  // đơn vị rộng W (r = cao/rộng của vùng ảnh):
  // x' = 0.5 ± 0.36·s + dx ∈ [0,1];
  // y' trên = 0.665 − 0.565·s + 1.33·dy ≥ 0; y' dưới = 0.665 + 0.665·s + 1.33·dy ≤ r.
  // Từ đó: dx ∈ [−0.5+0.36s, 0.5−0.36s]; dy ∈ [(−0.665+0.565s)/1.33,
  // (r−0.665−0.665s)/1.33]; muốn hình vừa ô thì cần 0.72s ≤ 1 và 1.23s ≤ r,
  // nên scale tối đa = min(1.5, 1.389, r/1.23) — khổ 6×9 ≈ 1.22, 3×4 ≈ 1.08,
  // khổ vuông ≈ 0.81 (cung vai gần chạm mép trên/dưới nên không phóng to hơn
  // được; nút "Khung lớn" tới ngưỡng này sẽ dừng + báo đã tối đa).
  // Chỉ tỉ lệ r mới quyết định giới hạn nên hàm nhận rộng/cao bằng mm hay px
  // đều được.
  function clampFaceGuide(fg, areaW, areaH) {
    const r = areaH / areaW;
    const maxScale = Math.min(1.5, 1 / 0.72, r / 1.23);
    const scale = Math.min(maxScale, Math.max(0.6, Number(fg.scale) || 1));
    const loX = -0.5 + 0.36 * scale;
    const hiX = 0.5 - 0.36 * scale;
    const loY = (-0.665 + 0.565 * scale) / 1.33;
    const hiY = (r - 0.665 - 0.665 * scale) / 1.33;
    const cl = (v, lo, hi) => (lo > hi ? (lo + hi) / 2 : Math.max(lo, Math.min(hi, v)));
    return { dx: cl(Number(fg.dx) || 0, loX, hiX), dy: cl(Number(fg.dy) || 0, loY, hiY), scale };
  }

  function createFaceGuideSvg(faceGuide) {
    const ns = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 100 133');
    svg.setAttribute('preserveAspectRatio', 'xMidYMid meet');
    svg.classList.add('face-guide-overlay');
    const fg = faceGuide || { dx: 0, dy: 0, scale: 1 };
    svg.style.transform = `translate(${(fg.dx || 0) * 100}%, ${(fg.dy || 0) * 100}%) scale(${fg.scale || 1})`;
    svg.style.transformOrigin = 'center center';
    // Sửa B: KHÔNG tự bật pointer-events trên cả khung phủ nữa — CSS đã đặt
    // .face-guide-overlay { pointer-events: none } để click xuyên qua khung chọn được ảnh.
    // Chỉ các hình "mồi" vô hình (.face-guide-hit, nét dày trong suốt) và núm
    // kéo mới nhận chuột để kéo khung (xem CSS).
    svg.innerHTML = `
      <ellipse class="face-guide-hit" cx="50" cy="48" rx="22" ry="28" fill="none" stroke="rgba(0,0,0,0)" stroke-width="12"/>
      <path class="face-guide-hit" d="M14 133 C16 98, 32 88, 50 88 C68 88, 84 98, 86 133" fill="none" stroke="rgba(0,0,0,0)" stroke-width="12"/>
      <line class="face-guide-hit" x1="20" y1="45" x2="80" y2="45" stroke="rgba(0,0,0,0)" stroke-width="10"/>
      <line class="face-guide-hit" x1="50" y1="10" x2="50" y2="123" stroke="rgba(0,0,0,0)" stroke-width="10"/>
      <ellipse cx="50" cy="48" rx="22" ry="28" fill="none" stroke="rgba(59,130,246,0.65)" stroke-width="1.2" stroke-dasharray="3 2"/>
      <path d="M14 133 C16 98, 32 88, 50 88 C68 88, 84 98, 86 133" fill="none" stroke="rgba(59,130,246,0.55)" stroke-width="1.2" stroke-dasharray="3 2"/>
      <line x1="20" y1="45" x2="80" y2="45" stroke="rgba(59,130,246,0.45)" stroke-width="0.9" stroke-dasharray="2 2"/>
      <line x1="50" y1="10" x2="50" y2="123" stroke="rgba(59,130,246,0.35)" stroke-width="0.8" stroke-dasharray="2 3"/>
      <circle class="face-guide-handle" cx="50" cy="76" r="6.5" fill="#3b82f6" stroke="#ffffff" stroke-width="1.5">
        <title>Kéo để di chuyển khung căn mặt</title>
      </circle>
    `;
    return svg;
  }

  // Position the preview photo box exactly like the canvas renderer does (area centre, then rotate, then flip)
  function applyPhotoTransform(imgBox, edit, areaWpx, areaHpx) {
    imgBox.style.transform =
      `translate(-50%, -50%) translate(${(edit.offsetX || 0) * areaWpx}px, ${(edit.offsetY || 0) * areaHpx}px) ` +
      `rotate(${edit.rotation || 0}deg) scale(${edit.flipH ? -1 : 1}, ${edit.flipV ? -1 : 1})`;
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
      const dpiBannerEmpty = document.getElementById('dpiBanner');
      if (dpiBannerEmpty) dpiBannerEmpty.style.display = 'none';
      return;
    }

    const activePage = state.pages[state.activePageIndex];

    layout.slots.forEach((slot) => {
      const sd = activePage.slots[slot.index];
      const photo = sd ? getPhotoById(sd.photoId) : null;
      const edit = sanitizeEdit(sd?.edit);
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

      // Image area = slot minus frame insets (same numbers the canvas renderer draws with)
      const imgAreaWmm = slot.widthMm - insets.left - insets.right;
      const imgAreaHmm = slot.heightMm - insets.top - insets.bottom;
      const imgAreaWpx = imgAreaWmm * pxPerMm;
      const imgAreaHpx = imgAreaHmm * pxPerMm;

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
        const imgBox = document.createElement('div');
        imgBox.className = 'slot-img-box';
        const box = computePhotoBox(photo.width, photo.height, imgAreaWmm, imgAreaHmm, edit);
        imgBox.style.width = `${box.drawW * pxPerMm}px`;
        imgBox.style.height = `${box.drawH * pxPerMm}px`;
        applyPhotoTransform(imgBox, edit, imgAreaWpx, imgAreaHpx);
        const img = document.createElement('img');
        img.className = 'slot-img';
        img.src = getPreviewUrlForPhoto(photo);
        img.draggable = false;
        img.style.filter = `brightness(${edit.brightness}%) contrast(${edit.contrast}%) saturate(${edit.saturation}%) sepia(${edit.sepia || 0}%)`;
        imgBox.appendChild(img);
        clip.appendChild(imgBox);

        // V13: khung viền họa tiết — vẽ lên canvas phủ trên ảnh (cùng hàm vẽ
        // với lúc xuất file nên preview nhìn sao in vậy).
        if (edit.pattern && edit.pattern !== 'none') {
          const patCanvas = document.createElement('canvas');
          patCanvas.className = 'slot-pattern-canvas';
          const clipW = Math.max(1, Math.round(wPx - (insets.left + insets.right) * pxPerMm));
          const clipH = Math.max(1, Math.round(hPx - (insets.top + insets.bottom) * pxPerMm));
          patCanvas.width = clipW;
          patCanvas.height = clipH;
          drawPatternBorder(patCanvas.getContext('2d'), 0, 0, clipW, clipH, edit.pattern, pxPerMm);
          clip.appendChild(patCanvas);
        }

        if (state.config.showFaceGuide) {
          // Sửa (vòng 2): CẢ hình khung đều kéo được, không chỉ núm kéo. Trước
          // đây chỉ núm kéo (~14px) bắt chuột, còn nét oval/cung vai thì xuyên
          // click xuống ô → ô hiểu là kéo-ảnh (pan) nên ảnh bị đẩy ra khỏi ô,
          // trông như ảnh biến mất (đo bằng Chrome thật: kéo từ mép trái oval
          // thì ảnh translate(-100%, 0%), khung không nhúc nhích). Giờ bấm vào
          // bất kỳ nét nào của khung cũng kéo KHUNG; bấm vào phần trống của ô
          // vẫn chọn/kéo ảnh như thường (CSS chỉ bật pointer-events trên nét
          // vẽ + núm kéo, phần còn lại của SVG vẫn xuyên click).
          const guideSvg = createFaceGuideSvg(
            // Sửa lỗi khung kéo ra ngoài ô: hiển thị luôn theo giá trị đã giới
            // hạn (dự phòng cho dữ liệu cũ/dự án mở lại có dx/dy vượt giới hạn).
            clampFaceGuide(edit.faceGuide, slot.widthMm - insets.left - insets.right, slot.heightMm - insets.top - insets.bottom)
          );
          guideSvg.addEventListener('pointerdown', (ge) => {
            ge.stopPropagation();
            ge.preventDefault();
            // Bấm vào khung cũng chọn ô này (chỉ cập nhật panel, KHÔNG vẽ lại
            // tờ giấy để không phá thao tác kéo đang diễn ra).
            if (state.selectedSlotIndex !== slot.index) {
              state.selectedSlotIndex = slot.index;
              renderEditor();
            }
            const startX = ge.clientX;
            const startY = ge.clientY;
            // Sửa lỗi khung kéo ra ngoài ô: đo đúng vùng ảnh (clip) để tính
            // delta kéo và giới hạn theo toàn bộ hình khung (clampFaceGuide).
            // Giá trị gốc cũng giới hạn trước để không bị nhảy.
            // Lưu ý: translate(dy%) tính theo chiều cao của hộp SVG
            // (= rộng clip × 133/100), không phải chiều cao clip, nên delta
            // dọc chia cho svgH để khung bám đúng con trỏ chuột.
            const clipRect = clip.getBoundingClientRect();
            const clipW = Math.max(1, clipRect.width);
            const clipH = Math.max(1, clipRect.height);
            const svgH = clipW * 133 / 100;
            const orig = clampFaceGuide({ ...(edit.faceGuide || { dx: 0, dy: 0, scale: 1 }) }, clipW, clipH);
            let moved = false;
            try {
              guideSvg.setPointerCapture(ge.pointerId);
            } catch {}
            const onGuideMove = (me) => {
              const dx = (me.clientX - startX) / clipW;
              const dy = (me.clientY - startY) / svgH;
              if (!moved && (Math.abs(me.clientX - startX) > 3 || Math.abs(me.clientY - startY) > 3)) {
                moved = true;
                pushHistory();
              }
              if (moved) {
                const fg = clampFaceGuide({ ...orig, dx: orig.dx + dx, dy: orig.dy + dy }, clipW, clipH);
                const sdNow = activePage.slots[slot.index];
                if (sdNow) {
                  sdNow.edit = { ...DEFAULT_EDIT, ...(sdNow.edit || {}), faceGuide: fg };
                }
                guideSvg.style.transform = `translate(${fg.dx * 100}%, ${fg.dy * 100}%) scale(${fg.scale})`;
              }
            };
            const onGuideUp = () => {
              guideSvg.removeEventListener('pointermove', onGuideMove);
              guideSvg.removeEventListener('pointerup', onGuideUp);
              guideSvg.removeEventListener('pointercancel', onGuideUp);
              if (moved) renderWorkspace();
            };
            guideSvg.addEventListener('pointermove', onGuideMove);
            guideSvg.addEventListener('pointerup', onGuideUp);
            guideSvg.addEventListener('pointercancel', onGuideUp);
          });
          clip.appendChild(guideSvg);
        }

<<<<<<< HEAD
        const imgBoxWmm = slot.widthMm - insets.left - insets.right;
        const imgBoxHmm = slot.heightMm - insets.top - insets.bottom;
        // Sửa I3: ngưỡng cảnh báo theo ĐÚNG DPI người dùng đã chọn (150/300/600),
        // không hard-code 180 nữa; dưới 150 DPI thì cảnh báo mạnh (màu đỏ).
        const targetDpi = Number(state.config.dpi) || 300;
=======
        const imgBoxWmm = imgAreaWmm;
        const imgBoxHmm = imgAreaHmm;
>>>>>>> e0c6eca (Keep photos uncropped by default, add delete-all button, bolder cut lines, add 10x15/13x18/15x20 sizes)
        const effDpi = computeEffectiveDpi(photo.width, photo.height, imgBoxWmm, imgBoxHmm, edit);
        if (effDpi !== null && effDpi < targetDpi) {
          const severe = effDpi < 150;
          const warn = document.createElement('div');
          warn.className = `dpi-warning${severe ? ' severe' : ''}`;
          warn.textContent = `⚠ ${effDpi} DPI`;
          warn.title = severe
            ? `Độ phân giải rất thấp (~${effDpi} DPI, cần ${targetDpi} DPI) — ảnh sẽ mờ rõ khi in. Hãy dùng ảnh gốc nét hơn.`
            : `Độ phân giải thấp (~${effDpi} DPI, cần ${targetDpi} DPI) — ảnh có thể hơi mờ khi in.`;
          clip.appendChild(warn);
        }

        frameBox.appendChild(clip);

        // Polaroid caption preview
        if (state.config.frameStyle === 'polaroid' && edit.caption && edit.caption.trim()) {
          const cap = document.createElement('div');
          cap.className = 'slot-caption-bar';
          const capH = insets.bottom * pxPerMm;
          cap.style.height = `${capH}px`;
          // V13: font + màu chữ tay do người dùng chọn.
          cap.style.fontFamily = CAPTION_FONTS[edit.captionFont] || CAPTION_FONTS.dancing;
          cap.style.color =
            frameBg === '#1f242d' && edit.captionColor === '#4a323c'
              ? '#f8fafc'
              : edit.captionColor || '#4a323c';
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

          // Sửa D: xoay trái/phải riêng trên thanh công cụ của ảnh.
          const bRotL = document.createElement('button');
          bRotL.textContent = '↺';
          bRotL.title = 'Xoay trái 90°';
          bRotL.onclick = () => {
            pushHistory();
            updateSlotEdit(slot.index, { rotation: ((edit.rotation - 90) % 360 + 360) % 360 });
          };

          const bRot = document.createElement('button');
          bRot.textContent = '↻';
          bRot.title = 'Xoay phải 90°';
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

          qa.append(bSwap, bRotL, bRot, bDup, bDel);
          frameBox.appendChild(qa);
        }

        // V13: sticker kéo-thả trên ảnh (DOM) — vị trí/cỡ/xoay theo edit.stickers.
        // Bấm sticker là chọn ô + chọn sticker đó; kéo là di chuyển (lịch sử
        // Hoàn tác ghi 1 lần khi bắt đầu kéo, như kéo ảnh/khung căn mặt).
        (edit.stickers || []).forEach((st) => {
          const stEl = document.createElement('div');
          stEl.className = `slot-sticker${state.selectedStickerId === st.id && isSelected ? ' selected' : ''}`;
          stEl.textContent = st.emoji;
          stEl.style.left = `${(st.x ?? 0.5) * 100}%`;
          stEl.style.top = `${(st.y ?? 0.5) * 100}%`;
          stEl.style.fontSize = `${Math.max(10, (st.size || 0.22) * wPx)}px`;
          stEl.style.transform = `translate(-50%, -50%) rotate(${st.rot || 0}deg)`;
          stEl.title = 'Kéo để di chuyển sticker — bấm để chọn';
          stEl.onpointerdown = (se) => {
            se.stopPropagation();
            se.preventDefault();
            if (state.selectedSlotIndex !== slot.index || state.selectedStickerId !== st.id) {
              state.selectedSlotIndex = slot.index;
              state.selectedStickerId = st.id;
              renderEditor();
            }
            const startX = se.clientX;
            const startY = se.clientY;
            const origX = st.x ?? 0.5;
            const origY = st.y ?? 0.5;
            let moved = false;
            try {
              stEl.setPointerCapture(se.pointerId);
            } catch {}
            const onStMove = (me) => {
              const nx = Math.max(0, Math.min(1, origX + (me.clientX - startX) / wPx));
              const ny = Math.max(0, Math.min(1, origY + (me.clientY - startY) / hPx));
              if (!moved && (Math.abs(me.clientX - startX) > 3 || Math.abs(me.clientY - startY) > 3)) {
                moved = true;
                pushHistory();
              }
              if (moved) {
                const sdNow = activePage.slots[slot.index];
                if (sdNow) {
                  const cur = sanitizeEdit(sdNow.edit);
                  cur.stickers = cur.stickers.map((s) => (s.id === st.id ? { ...s, x: nx, y: ny } : s));
                  sdNow.edit = cur;
                }
                stEl.style.left = `${nx * 100}%`;
                stEl.style.top = `${ny * 100}%`;
              }
            };
            const onStUp = () => {
              stEl.removeEventListener('pointermove', onStMove);
              stEl.removeEventListener('pointerup', onStUp);
              stEl.removeEventListener('pointercancel', onStUp);
              if (moved) renderWorkspace();
            };
            stEl.addEventListener('pointermove', onStMove);
            stEl.addEventListener('pointerup', onStUp);
            stEl.addEventListener('pointercancel', onStUp);
          };
          frameBox.appendChild(stEl);
        });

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
          state.selectedStickerId = null;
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
            const imgBox = el.querySelector('.slot-img-box');
            if (imgBox) {
              applyPhotoTransform(imgBox, { ...edit, offsetX: nextOffX, offsetY: nextOffY }, imgAreaWpx, imgAreaHpx);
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

    // Sửa I3: dòng nhắc chung về ảnh mờ — liệt kê ảnh dưới DPI đã chọn.
    const dpiBanner = document.getElementById('dpiBanner');
    if (dpiBanner) {
      const { targetDpi, items } = collectLowDpiPhotos();
      if (items.length) {
        const shown = items.slice(0, 3).map((it) => `Trang ${it.page} • ${escapeHtml(it.name)} (~${it.dpi} DPI)`);
        dpiBanner.style.display = 'flex';
        dpiBanner.innerHTML =
          `⚠ ${items.length} ảnh dưới ${targetDpi} DPI có thể bị mờ khi in: ${shown.join(' — ')}` +
          (items.length > 3 ? ` và ${items.length - 3} ảnh khác.` : '. Hãy dùng ảnh gốc nét hơn.');
      } else {
        dpiBanner.style.display = 'none';
      }
    }
  }

  function renderPhotoTray() {
    document.getElementById('photoCount').textContent = state.photos.length;
    const has = state.photos.length > 0;
    document.getElementById('trayActions').style.display = has ? 'grid' : 'none';
    document.getElementById('uploadDropzone').style.display = has ? 'none' : 'flex';
    document.getElementById('btnDeleteAllPhotos').style.display = has ? 'inline-flex' : 'none';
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
      // Sửa (v14): lấp đầy trang bằng CÁC ảnh khác nhau trong khay, xoay vòng
      // theo thứ tự khay. Trước đây nút này lấp cùng 1 ảnh vào mọi ô, trong
      // khi "Chọn nhiều ảnh" tự dàn lại xếp các ảnh khác nhau — hai nút cùng
      // mang ý "lấp đầy" mà hành vi ngược nhau nên người dùng thấy không nhất
      // quán. Chỉ khi khay có đúng 1 ảnh thì mọi ô mới cùng ảnh đó (đúng).
      bFill.title = 'Lấp đầy toàn bộ trang bằng các ảnh trong khay (xoay vòng)';
      bFill.onclick = () => {
        pushHistory();
        const layout = computeLayout(state.config);
        const pg = state.pages[state.activePageIndex];
<<<<<<< HEAD
        const ids = state.photos.map((x) => x.id);
        if (!ids.length) return;
        // Chuỗi lấp đầy bắt đầu từ chính ảnh của nút vừa bấm, rồi xoay vòng
        // theo thứ tự khay — bấm ⧉ ở ảnh nào thì ảnh đó lên ô đầu tiên.
        const startIdx = Math.max(0, ids.indexOf(p.id));
        for (let i = 0; i < count; i++) {
          pg.slots[i] = { photoId: ids[(startIdx + i) % ids.length], edit: { ...DEFAULT_EDIT } };
        }
        showToast(
          ids.length === 1
            ? `Đã lấp đầy ${count} ô trên trang ${state.activePageIndex + 1} bằng ảnh này`
            : `Đã lấp đầy ${count} ô trên trang ${state.activePageIndex + 1} bằng ${ids.length} ảnh trong khay`
        );
=======
        for (let i = 0; i < layout.count; i++) {
          pg.slots[i] = { photoId: p.id, edit: buildSmartSlotEdit(p, layout) };
        }
        showToast(`Đã lấp đầy ${layout.count} ô trên trang ${state.activePageIndex + 1}`);
>>>>>>> e0c6eca (Keep photos uncropped by default, add delete-all button, bolder cut lines, add 10x15/13x18/15x20 sizes)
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
      state.selectedStickerId = null;
      empty.style.display = 'block';
      ctrls.style.display = 'none';
      return;
    }

    empty.style.display = 'none';
    ctrls.style.display = 'flex';

    const edit = sanitizeEdit(sd.edit);

    // Sửa I4a: chỉ hiện mục khung căn mặt khi đang bật "Hiện khung căn mặt".
    document.getElementById('faceGuideField').style.display = state.config.showFaceGuide ? 'flex' : 'none';
    // Sửa I2: cập nhật gợi ý số bản theo số ô trống trên trang hiện tại.
    const layoutNow = computeLayout(state.config);
    const emptySlots = Math.max(0, layoutNow.count - countPhotosOnPage(activePage));
    const inpCopies = document.getElementById('inpCopies');
    inpCopies.max = Math.max(1, layoutNow.count);
    document.getElementById('copiesHint').textContent =
      emptySlots > 0
        ? `Còn ${emptySlots} ô trống trên trang này — sẽ điền tối đa ${emptySlots} bản.`
        : 'Trang hiện tại đã đầy — xóa bớt ô hoặc sang trang mới để điền thêm bản.';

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
    // Sửa C: "Ghi chữ" có thật trong code nhưng trước đây chỉ hiện khi khung là
    // Polaroid (mặc định khung là "Không viền") nên người thử không tìm thấy.
    // Giờ hiện luôn khi đã chọn ảnh; nếu khung chưa phải Polaroid thì hiện gợi ý
    // + nút 1 chạm đổi sang Polaroid để chữ hiện lên ảnh và in ra được.
    document.getElementById('captionField').style.display = 'flex';
    document.getElementById('captionPolaroidHint').style.display =
      state.config.frameStyle === 'polaroid' ? 'none' : 'block';
    // Sửa (v14): nút Polaroid luôn hiện, nhãn đổi theo trạng thái hiện tại.
    document.getElementById('btnCaptionToPolaroid').textContent =
      state.config.frameStyle === 'polaroid' ? 'Tắt khung Polaroid' : 'Đổi sang khung Polaroid';

    // V13: đồng bộ font/màu chữ tay, họa tiết và nút chỉnh sticker đã chọn.
    document.querySelectorAll('#captionFontGroup button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.capfont === (edit.captionFont || 'dancing'));
    });
    document.querySelectorAll('#captionColorGroup .swatch').forEach((sw) => {
      sw.classList.toggle('active', sw.dataset.capcolor === (edit.captionColor || '#4a323c'));
    });
    document.querySelectorAll('#patternGroup button').forEach((btn) => {
      btn.classList.toggle('active', btn.dataset.pattern === (edit.pattern || 'none'));
    });
    const selSticker = (edit.stickers || []).find((s) => s.id === state.selectedStickerId) || null;
    document.getElementById('stickerSelectedControls').style.display = selSticker ? 'flex' : 'none';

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

  // Sửa I4b: "Làm trắng nền (cơ bản)" — KHÔNG dùng AI, không có model nào
  // trong app này. Cách làm: lấy màu trung bình 4 góc ảnh làm màu nền, tô
  // trắng các điểm ảnh gần màu nền theo ngưỡng người dùng chỉnh. Hiệu quả
  // nhất với ảnh nền trơn một màu; ảnh nền phức tạp có thể bị lem.
  // Ảnh gốc trong khay được GIỮ NGUYÊN — kết quả lưu thành ảnh mới trong khay.
  // Sửa A: cắt canvas về khung chứa chủ thể còn lại sau khi làm trắng nền.
  // Nguyên nhân "Đặt lại làm mất ảnh đã làm trắng": bản thân nút Đặt lại KHÔNG xóa
  // ảnh (đã kiểm chứng: ô, photoId và ảnh đều còn nguyên sau khi đặt lại) — mà ảnh
  // sau khi làm trắng chỉ còn ~0.25% điểm không-trắng (ảnh mẫu: nền hồng bị tô trắng
  // gần hết, chỉ còn viền emoji mờ), nên khi Đặt lại đưa zoom về 100% thì chủ thể
  // thu lại thành 1 chấm nhỏ giữa tờ trắng, nhìn như ô trống. Cắt về đúng chủ thể
  // thì ảnh đã làm trắng luôn hiện rõ trong ô, trước và sau khi Đặt lại.
  // Dò bằng lưới thô 24×24: 1 ô chỉ được tính khi có >2% điểm không-trắng (loại
  // nhiễu JPEG lẻ tẻ). Không cắt khi toàn trắng hoặc chủ thể đã gần đầy khung.
  function cropCanvasToContent(c, ctx) {
    const w = c.width, h = c.height;
    const d = ctx.getImageData(0, 0, w, h).data;
    const cols = 24, rows = 24;
    const cw = w / cols, ch = h / rows;
    let minC = cols, maxC = -1, minR = rows, maxR = -1;
    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        let nonWhite = 0, total = 0;
        const x0 = Math.floor(col * cw), x1 = Math.min(w, Math.ceil((col + 1) * cw));
        const y0 = Math.floor(r * ch), y1 = Math.min(h, Math.ceil((r + 1) * ch));
        for (let y = y0; y < y1; y += 2) {
          for (let x = x0; x < x1; x += 2) {
            const i = (y * w + x) * 4;
            total++;
            if (d[i] < 245 || d[i + 1] < 245 || d[i + 2] < 245) nonWhite++;
          }
        }
        if (total > 0 && nonWhite / total > 0.02) {
          if (col < minC) minC = col;
          if (col > maxC) maxC = col;
          if (r < minR) minR = r;
          if (r > maxR) maxR = r;
        }
      }
    }
    if (maxC < 0) return null;
    const padX = Math.round(w * 0.04), padY = Math.round(h * 0.04);
    const x0 = Math.max(0, Math.floor(minC * cw) - padX);
    const y0 = Math.max(0, Math.floor(minR * ch) - padY);
    const x1 = Math.min(w, Math.ceil((maxC + 1) * cw) + padX);
    const y1 = Math.min(h, Math.ceil((maxR + 1) * ch) + padY);
    const cropW = x1 - x0, cropH = y1 - y0;
    if (cropW <= 0 || cropH <= 0) return null;
    if (cropW * cropH >= w * h * 0.9) return null;
    const out = document.createElement('canvas');
    out.width = cropW;
    out.height = cropH;
    out.getContext('2d').drawImage(c, x0, y0, cropW, cropH, 0, 0, cropW, cropH);
    return out;
  }

  async function whitenBackgroundForSelectedSlot() {
    const idx = state.selectedSlotIndex;
    if (idx === null) return;
    const pg = state.pages[state.activePageIndex];
    const sd = pg.slots[idx];
    if (!sd) return;
    const photo = getPhotoById(sd.photoId);
    if (!photo) return;
    const thresh = Number(document.getElementById('rngBgThresh').value) || 40;
    const img =
      photo._rawImg && photo._rawImg.naturalWidth
        ? photo._rawImg
        : await loadImageObj(photo.url).catch(() => null);
    if (!img) {
      showToast('Không đọc được ảnh này để xử lý nền.');
      return;
    }
    const maxDim = 1400;
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
    const w = Math.max(1, Math.round(img.naturalWidth * scale));
    const h = Math.max(1, Math.round(img.naturalHeight * scale));
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    const ctx = c.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(img, 0, 0, w, h);
    const imgData = ctx.getImageData(0, 0, w, h);
    const d = imgData.data;
    const sample = (x0, y0) => {
      let r = 0, g = 0, b = 0, n = 0;
      for (let y = y0; y < Math.min(y0 + 8, h); y++) {
        for (let x = x0; x < Math.min(x0 + 8, w); x++) {
          const i = (y * w + x) * 4;
          r += d[i]; g += d[i + 1]; b += d[i + 2]; n++;
        }
      }
      return [r / n, g / n, b / n];
    };
    const corners = [sample(0, 0), sample(w - 8, 0), sample(0, h - 8), sample(w - 8, h - 8)];
    // Sửa A (bổ sung): nền thường là gradient (đậm/nhạt dần theo vị trí) nên so mọi
    // điểm với 1 màu nền trung bình sẽ để sót vệt nền loang — các vệt này kéo khung
    // cắt chủ thể lệch khỏi chủ thể thật, ảnh đã làm trắng vẫn trông như trống.
    // Ước lượng màu nền THEO VỊ TRÍ bằng nội suy song tuyến từ màu 4 góc: mỗi điểm
    // chỉ bị tô trắng khi gần với màu nền ngay tại vị trí đó.
    const topBg = [], botBg = [];
    for (let x = 0; x < w; x++) {
      const fx = w > 1 ? x / (w - 1) : 0;
      topBg.push([0, 1, 2].map((ch) => corners[0][ch] + (corners[1][ch] - corners[0][ch]) * fx));
      botBg.push([0, 1, 2].map((ch) => corners[2][ch] + (corners[3][ch] - corners[2][ch]) * fx));
    }
    let changed = 0;
    for (let y = 0; y < h; y++) {
      const fy = h > 1 ? y / (h - 1) : 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const t = topBg[x], b = botBg[x];
        const bgR = t[0] + (b[0] - t[0]) * fy;
        const bgG = t[1] + (b[1] - t[1]) * fy;
        const bgB = t[2] + (b[2] - t[2]) * fy;
        const dist = Math.sqrt((d[i] - bgR) ** 2 + (d[i + 1] - bgG) ** 2 + (d[i + 2] - bgB) ** 2);
        if (dist < thresh) {
          d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
          changed++;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
    // Sửa A: cắt về đúng chủ thể còn lại để ảnh đã làm trắng không thành tờ trắng
    // gần như trống trong ô (xem cropCanvasToContent).
    const croppedCanvas = cropCanvasToContent(c, ctx);
    const url = (croppedCanvas || c).toDataURL('image/jpeg', 0.95);
    const newImg = await loadImageObj(url);
    const newPhoto = {
      id: uid('photo'),
      name: photo.name.replace(/(\.[^.]+)?$/, ' (trắng nền)$1'),
      url,
      width: newImg.naturalWidth,
      height: newImg.naturalHeight,
      stats: analyzePhotoStats(newImg),
      _rawImg: newImg,
      enhancedCache: {},
      // Sửa lỗi "Đặt lại" không hoàn tác làm trắng nền: ghi lại ảnh gốc để
      // nút Đặt lại trả ô về đúng ảnh này. Dùng chuỗi (whitenedFrom || id)
      // nên làm trắng nền lần 2 trên ảnh đã trắng vẫn trỏ về ảnh gốc thật.
      whitenedFrom: photo.whitenedFrom || photo.id
    };
    pushHistory();
    state.photos.push(newPhoto);
    // Sửa (vòng 2): ảnh trắng nền là ảnh MỚI đã cắt về đúng chủ thể nên không kế
    // thừa vị trí/phóng to của ảnh cũ — nếu ảnh cũ đang bị kéo lệch khỏi ô thì
    // ảnh trắng nền cũng bị đẩy ra ngoài ô, trông như ô trống (đo bằng Chrome
    // thật: kéo ảnh ra translate(-100%) rồi làm trắng nền thì ảnh mới vẫn -100%).
    // Giữ lại các chỉnh sửa khác (xoay, lật, màu, chữ, khung căn mặt).
    pg.slots[idx] = { photoId: newPhoto.id, edit: { ...DEFAULT_EDIT, ...(sd.edit || {}), offsetX: 0, offsetY: 0, zoom: 1 } };
    const pct = Math.round((changed / (w * h)) * 100);
    showToast(`Đã làm trắng nền (đổi ${pct}% điểm ảnh, ngưỡng ${thresh})${croppedCanvas ? ' — đã cắt về đúng chủ thể để ảnh không bị nhỏ lọt thỏm' : ''} — ảnh gốc trong khay vẫn giữ nguyên`);
    renderAll();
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
    // Sửa H: đổi khổ giấy thì lề tự về mặc định của khổ mới, TRỪ khi người
    // dùng đã gõ lề tay (state.marginManual) — lúc đó giữ nguyên lề tay.
    selPaper.onchange = (e) => {
      pushHistory();
      state.config.paperId = e.target.value;
      if (!state.marginManual) {
        state.config.marginMm = DEFAULT_MARGIN_BY_PAPER[e.target.value] ?? 5;
      }
      renderAll();
    };
    document.getElementById('btnOrientPortrait').onclick = () => { pushHistory(); state.config.orientation = 'portrait'; renderAll(); };
    document.getElementById('btnOrientLandscape').onclick = () => { pushHistory(); state.config.orientation = 'landscape'; renderAll(); };
    document.getElementById('inpSlotW').oninput = (e) => { state.config.slotWidthMm = Math.max(5, Number(e.target.value) || 0); syncLeftInputs(); renderWorkspace(); renderPresets(); };
    document.getElementById('inpSlotH').oninput = (e) => { state.config.slotHeightMm = Math.max(5, Number(e.target.value) || 0); syncLeftInputs(); renderWorkspace(); renderPresets(); };
    document.getElementById('chkAutoRotate').onchange = (e) => { pushHistory(); state.config.autoRotate = e.target.checked; syncLeftInputs(); renderWorkspace(); renderPresets(); };
    document.getElementById('chkBorderless').onchange = (e) => { pushHistory(); state.config.borderless = e.target.checked; syncLeftInputs(); renderWorkspace(); };
    document.getElementById('inpMargin').oninput = (e) => {
      state.config.marginMm = Math.max(0, Number(e.target.value) || 0);
      // Gõ lề tay = chuyển sang chế độ thủ công, đổi khổ giấy không tự đổi lề nữa.
      state.marginManual = true;
      const hint = document.getElementById('marginHint');
      if (hint) hint.textContent = `Lề đang chỉnh tay (${state.config.marginMm} mm) — không tự đổi theo khổ giấy.`;
      document.getElementById('btnResetMargin').style.display = 'inline-flex';
      renderWorkspace();
    };
    // Sửa H: nút về lề mặc định của khổ giấy hiện tại.
    document.getElementById('btnResetMargin').onclick = () => {
      pushHistory();
      state.marginManual = false;
      state.config.marginMm = DEFAULT_MARGIN_BY_PAPER[state.config.paperId] ?? 5;
      renderAll();
      showToast(`Đã về lề mặc định của khổ ${state.config.paperId} (${state.config.marginMm} mm)`);
    };
    document.getElementById('inpGap').oninput = (e) => { state.config.gapMm = Math.max(0, Number(e.target.value) || 0); renderWorkspace(); };
    document.getElementById('chkFaceGuide').onchange = (e) => {
      state.config.showFaceGuide = e.target.checked;
      renderWorkspace();
      // Cập nhật luôn panel Chỉnh ảnh để mục khung căn mặt hiện/ẩn theo.
      renderEditor();
    };
    // Sửa I3: đổi DPI thì vẽ lại để badge/banner cảnh báo mờ cập nhật theo ngưỡng mới.
    document.getElementById('selDpi').onchange = (e) => { state.config.dpi = Number(e.target.value); renderWorkspace(); };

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
    // Sửa E: tách thành hàm dùng chung để nút "Đóng · Xem tờ giấy" trên mỗi
    // panel cũng quay về được tờ giấy ngay (trước đây chỉ có tab dưới cùng).
    const studioBody = document.querySelector('.studio-body');
    studioBody.setAttribute('data-mob-tab', 'canvas');
    function switchMobileTab(tab) {
      studioBody.setAttribute('data-mob-tab', tab);
      document.querySelectorAll('#mobileNav .mobile-nav-btn').forEach((b) => {
        b.classList.toggle('active', b.dataset.mobTab === tab);
      });
      // Mở panel thì cuộn panel về đầu để nút Đóng luôn thấy được.
      const leftScroll = document.querySelector('#sidebarLeft .sidebar-scroll');
      const rightScroll = document.querySelector('#sidebarRight .sidebar-scroll');
      if (leftScroll) leftScroll.scrollTop = 0;
      if (rightScroll) rightScroll.scrollTop = 0;
      if (tab !== 'canvas') {
        // Phòng trường hợp đổi cỡ cửa sổ khi panel desktop đang thu gọn.
        studioBody.classList.remove('panels-collapsed');
        document.getElementById('btnShowPanels').style.display = 'none';
      }
      if (tab === 'canvas') renderWorkspace();
    }
    // Đóng panel — HÀM DÙNG CHUNG cho mọi đường đóng (nút ✕, tab "Tờ giấy",
    // phím Esc) để không lệch hành vi: mobile thì về tờ giấy, desktop thì
    // thu gọn cả 2 sidebar và hiện nút mở lại.
    function closePanels() {
      if (window.innerWidth <= 1024) {
        switchMobileTab('canvas');
      } else if (!studioBody.classList.contains('panels-collapsed')) {
        studioBody.classList.add('panels-collapsed');
        document.getElementById('btnShowPanels').style.display = 'inline-flex';
        renderWorkspace();
      }
    }
    function openPanels() {
      studioBody.classList.remove('panels-collapsed');
      document.getElementById('btnShowPanels').style.display = 'none';
      renderWorkspace();
    }
    document.getElementById('btnShowPanels').onclick = openPanels;
    // Đóng modal đang mở (nếu có): slot picker, Mẹo in, chuẩn bị in, xuất JPG.
    function closeTopModal() {
      // V13: đóng cả menu ⋯ và modal chia sẻ khi bấm Esc.
      const moreMenu = document.getElementById('moreMenu');
      if (moreMenu && moreMenu.style.display !== 'none') {
        moreMenu.style.display = 'none';
        return true;
      }
      const ids = ['slotPickerModal', 'epsonModal', 'printChoiceModal', 'jpgChoiceModal', 'shareModal'];
      for (const id of ids) {
        const m = document.getElementById(id);
        if (m && m.style.display !== 'none') {
          m.style.display = 'none';
          return true;
        }
      }
      return false;
    }
    document.querySelectorAll('#mobileNav .mobile-nav-btn').forEach((btn) => {
      btn.onclick = () => {
        if (btn.dataset.mobTab === 'canvas') closePanels();
        else switchMobileTab(btn.dataset.mobTab);
      };
    });
    document.querySelectorAll('[data-close-panel]').forEach((btn) => {
      btn.onclick = () => closePanels();
    });

    window.addEventListener('resize', () => {
      clearTimeout(init._rz);
      init._rz = setTimeout(() => {
        // Thu hẹp sang mobile thì bỏ trạng thái thu gọn của desktop (mobile
        // có thanh điều hướng dưới riêng để mở lại panel).
        if (window.innerWidth <= 1024) {
          studioBody.classList.remove('panels-collapsed');
          document.getElementById('btnShowPanels').style.display = 'none';
        }
        renderWorkspace();
      }, 120);
    });

    // Undo / Redo & Swap cancel
    document.getElementById('btnUndo').onclick = undo;
    document.getElementById('btnRedo').onclick = redo;
    document.getElementById('btnCancelSwap').onclick = () => {
      state.swapSourceSlotIndex = null;
      renderWorkspace();
    };

    window.addEventListener('keydown', (e) => {
      const tag = e.target.tagName;
      const inField = tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target.isContentEditable;
      // Esc khi đang gõ trong ô nhập: chỉ bỏ focus, không đóng panel/modal.
      if (e.key === 'Escape' && inField) {
        e.target.blur();
        return;
      }
      if (inField) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) redo();
        else undo();
      } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        redo();
      } else if (e.key === 'Escape') {
        if (state.swapSourceSlotIndex !== null) {
          state.swapSourceSlotIndex = null;
          renderWorkspace();
        } else if (closeTopModal()) {
          // Vừa đóng 1 modal đang mở (Mẹo in / chuẩn bị in / xuất JPG / chọn ảnh).
        } else {
          // Esc đóng panel đang mở (desktop: thu gọn sidebar; mobile: về tờ giấy).
          closePanels();
        }
      }
    });

    // Save template forms
    function handleSaveTpl(inputId) {
      const inp = document.getElementById(inputId);
      const name = inp.value.trim();
      // Sửa G: trước đây bấm Lưu khi chưa nhập tên thì im lặng, không phản hồi.
      if (!name) {
        showToast('Hãy nhập tên template trước khi lưu');
        inp.focus();
        return;
      }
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
    // Sửa (vòng 2): chỉ bỏ chọn khi bấm THẬT trên nền trống. Một cú kéo bắt đầu
    // trong ô (vd kéo khung căn mặt / kéo ảnh) rồi thả ra ngoài tờ giấy sẽ sinh
    // sự kiện click mà target là stage, trước đây làm mất lựa chọn vô cớ (panel
    // còn hiện tên ảnh cũ do renderEditor giữ lại giá trị). Ghi nhớ target lúc
    // nhấn xuống để phân biệt bấm nền trống với kéo-thả.
    let stagePointerDownTarget = null;
    stage.addEventListener('pointerdown', (e) => { stagePointerDownTarget = e.target; });
    stage.onclick = (e) => {
      if (e.target.id === 'workspaceStage' && stagePointerDownTarget === stage) {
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
      // Sửa H: chế độ nhanh là lựa chọn bố cục — lề quay lại chế độ tự động.
      state.marginManual = false;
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
    document.getElementById('btnQuick10x15').onclick = () =>
      applyQuickA4Mode(100, 150, 5, 4, 0, 'A4 • Ảnh 10×15 cm');
    document.getElementById('btnQuick13x18').onclick = () =>
      applyQuickA4Mode(130, 180, 8, 4, 0, 'A4 • Ảnh 13×18 cm');
    document.getElementById('btnQuick15x20').onclick = () =>
      applyQuickA4Mode(150, 200, 5, 4, 0, 'A4 • Ảnh 15×20 cm');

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
    // Sửa F: nút ảnh mẫu luôn hiện trong Khay ảnh.
    document.getElementById('btnSamplePhotos').onclick = addSamplePhotos;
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

    // Delete every photo (tray + all pages). Uploaded photos are not part of undo snapshots,
    // so this asks for confirmation first and then clears the undo history as well.
    const deleteAllModal = document.getElementById('deleteAllModal');
    const closeDeleteAllModal = () => { deleteAllModal.style.display = 'none'; };
    document.getElementById('btnDeleteAllPhotos').onclick = () => {
      if (!state.photos.length) return;
      const placed = state.pages.reduce(
        (n, pg) => n + Object.values(pg.slots).filter((s) => s && s.photoId).length,
        0
      );
      document.getElementById('deleteAllText').textContent =
        `Toàn bộ ${state.photos.length} ảnh trong khay và ${placed} ảnh đã xếp trên ${state.pages.length} trang sẽ bị xóa khỏi ứng dụng. Không thể hoàn tác.`;
      deleteAllModal.style.display = 'flex';
    };
    document.getElementById('btnCloseDeleteAll').onclick = closeDeleteAllModal;
    document.getElementById('btnCancelDeleteAll').onclick = closeDeleteAllModal;
    deleteAllModal.onclick = (e) => { if (e.target === deleteAllModal) closeDeleteAllModal(); };
    document.getElementById('btnConfirmDeleteAll').onclick = () => {
      const total = state.photos.length;
      state.photos.forEach((p) => URL.revokeObjectURL(p.url));
      state.photos = [];
      state.pages = [{ id: uid('page'), slots: {} }];
      state.activePageIndex = 0;
      state.selectedSlotIndex = null;
      state.swapSourceSlotIndex = null;
      state.pickerTargetSlotIndex = null;
      state.historyPast = [];
      state.historyFuture = [];
      document.getElementById('slotPickerModal').style.display = 'none';
      closeDeleteAllModal();
      showToast(`Đã xóa tất cả ${total} ảnh`);
      renderAll();
    };

    // Editor controls
    const editActive = (patch) => {
      if (state.selectedSlotIndex !== null) updateSlotEdit(state.selectedSlotIndex, patch);
    };
    // Switching to 'fill' crops the photo: start from the smart portrait framing so heads stay in frame
    document.getElementById('btnFitFill').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      const photo = sd ? getPhotoById(sd.photoId) : null;
      if (!photo) return;
      pushHistory();
      const shift = getPortraitFramingOffset(photo, computeLayout(state.config), sd.edit?.rotation || 0);
      editActive({ fitMode: 'fill', ...shift });
    };
    document.getElementById('btnFitContain').onclick = () => { pushHistory(); editActive({ fitMode: 'fit' }); };
    document.getElementById('btnRot90').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (sd) { pushHistory(); editActive({ rotation: ((sd.edit?.rotation || 0) + 90) % 360 }); }
    };
    // Sửa D: nút xoay trái riêng (trước đây chỉ có 1 nút xoay 90° theo 1 chiều).
    document.getElementById('btnRotLeft').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (sd) { pushHistory(); editActive({ rotation: (((sd.edit?.rotation || 0) - 90) % 360 + 360) % 360 }); }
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
    // Sửa C: 1 chạm đổi khung sang Polaroid để chữ ghi tay hiện lên ảnh/in ra được.
    // Sửa (v14): nút là bật/tắt 2 chiều — đang Polaroid thì bấm để tắt về
    // "Không viền" ngay từ panel Chỉnh ảnh, không cần sang panel Bố cục.
    document.getElementById('btnCaptionToPolaroid').onclick = () => {
      pushHistory();
      state.config.frameStyle = state.config.frameStyle === 'polaroid' ? 'none' : 'polaroid';
      syncLeftInputs();
      renderWorkspace();
      renderEditor();
    };
    // V13: font + màu chữ tay cho chú thích Polaroid.
    document.querySelectorAll('#captionFontGroup button').forEach((btn) => {
      btn.onclick = () => { pushHistory(); editActive({ captionFont: btn.dataset.capfont }); };
    });
    document.querySelectorAll('#captionColorGroup .swatch').forEach((sw) => {
      sw.onclick = () => { pushHistory(); editActive({ captionColor: sw.dataset.capcolor }); };
    });
    // V13: dán sticker lên ảnh đang chọn (tối đa 12 sticker/ô).
    const addStickerToSelected = (emoji) => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (!sd) {
        showToast('Chạm vào một ô có ảnh trước rồi hãy dán sticker nhé.');
        return;
      }
      const cur = sanitizeEdit(sd.edit);
      if ((cur.stickers || []).length >= 12) {
        showToast('Ô này đã có 12 sticker — xóa bớt rồi dán thêm nhé.');
        return;
      }
      pushHistory();
      const st = { id: uid('st'), emoji, x: 0.5 + (Math.random() - 0.5) * 0.24, y: 0.5 + (Math.random() - 0.5) * 0.24, size: 0.22, rot: 0 };
      cur.stickers = [...(cur.stickers || []), st];
      sd.edit = cur;
      state.selectedStickerId = st.id;
      renderWorkspace();
      renderEditor();
    };
    document.querySelectorAll('#stickerRow button').forEach((btn) => {
      btn.onclick = () => addStickerToSelected(btn.dataset.sticker);
    });
    // V13: chỉnh sticker đang chọn (xoay / to / nhỏ / xóa).
    const patchSelectedSticker = (patch) => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (!sd || !state.selectedStickerId) return;
      const cur = sanitizeEdit(sd.edit);
      if (!cur.stickers.some((s) => s.id === state.selectedStickerId)) return;
      pushHistory();
      cur.stickers = cur.stickers.map((s) => (s.id === state.selectedStickerId ? { ...s, ...patch(s) } : s));
      sd.edit = cur;
      renderWorkspace();
      renderEditor();
    };
    document.getElementById('btnStickerRotate').onclick = () => patchSelectedSticker((s) => ({ rot: (s.rot + 15) % 360 }));
    document.getElementById('btnStickerBigger').onclick = () => patchSelectedSticker((s) => ({ size: Math.min(0.6, Number((s.size + 0.04).toFixed(2))) }));
    document.getElementById('btnStickerSmaller').onclick = () => patchSelectedSticker((s) => ({ size: Math.max(0.06, Number((s.size - 0.04).toFixed(2))) }));
    document.getElementById('btnStickerDelete').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (!sd || !state.selectedStickerId) return;
      pushHistory();
      const cur = sanitizeEdit(sd.edit);
      cur.stickers = cur.stickers.filter((s) => s.id !== state.selectedStickerId);
      sd.edit = cur;
      state.selectedStickerId = null;
      renderWorkspace();
      renderEditor();
      showToast('Đã xóa sticker');
    };
    // V13: khung viền họa tiết cho ảnh đang chọn + áp cho cả trang.
    document.querySelectorAll('#patternGroup button').forEach((btn) => {
      btn.onclick = () => { pushHistory(); editActive({ pattern: btn.dataset.pattern }); };
    });
    document.getElementById('btnPatternAllPages').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (!sd) return;
      const pattern = sanitizeEdit(sd.edit).pattern || 'none';
      pushHistory();
      const pg = state.pages[state.activePageIndex];
      Object.keys(pg.slots).forEach((k) => {
        const item = pg.slots[k];
        if (item) item.edit = { ...sanitizeEdit(item.edit), pattern };
      });
      showToast(pattern === 'none' ? 'Đã bỏ họa tiết viền cho cả trang' : `Đã áp họa tiết "${PATTERN_STYLES[pattern]}" cho cả trang`);
      renderWorkspace();
      renderEditor();
    };
    document.getElementById('rngZoom').oninput = (e) => editActive({ zoom: Number(e.target.value) });
    document.getElementById('rngBright').oninput = (e) => editActive({ brightness: Number(e.target.value), filterPreset: 'custom' });
    document.getElementById('rngContrast').oninput = (e) => editActive({ contrast: Number(e.target.value), filterPreset: 'custom' });
    document.getElementById('rngSat').oninput = (e) => editActive({ saturation: Number(e.target.value), filterPreset: 'custom' });
<<<<<<< HEAD
    document.getElementById('btnResetSlot').onclick = () => {
      // Sửa: "Đặt lại" giờ hoàn tác cả làm trắng nền — trả ô về ảnh gốc
      // trước khi làm trắng (nhờ whitenedFrom ghi lúc tạo ảnh trắng nền).
      // Ảnh đã làm trắng vẫn còn trong khay, chỉ ô được trả về ảnh gốc;
      // nếu ảnh gốc không còn trong khay thì giữ nguyên ảnh hiện tại.
      // pushHistory() chạy trước mọi thay đổi nên Hoàn tác vẫn trả lại đúng
      // trạng thái trước khi đặt lại (ảnh trắng nền + chỉnh sửa cũ).
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      if (!sd) {
        showToast('Chưa chọn ảnh để đặt lại.');
        return;
      }
      pushHistory();
      const curPhoto = getPhotoById(sd.photoId);
      const origId = curPhoto && curPhoto.whitenedFrom;
      if (origId && getPhotoById(origId)) {
        sd.photoId = origId;
        showToast('Đã đặt lại về ảnh gốc.');
      }
      editActive({ ...DEFAULT_EDIT });
=======
    // Reset puts the photo back to how it was first placed (default fit, auto orientation, no adjustments)
    document.getElementById('btnResetSlot').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      const photo = sd ? getPhotoById(sd.photoId) : null;
      if (!photo) return;
      pushHistory();
      editActive(buildSmartSlotEdit(photo, computeLayout(state.config)));
>>>>>>> e0c6eca (Keep photos uncropped by default, add delete-all button, bolder cut lines, add 10x15/13x18/15x20 sizes)
    };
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

    // Sửa I2: điền N bản của ảnh đang chọn vào các ô trống trên trang.
    document.getElementById('btnFillCopies').onclick = () => {
      const idx = state.selectedSlotIndex;
      if (idx === null) return;
      const pg = state.pages[state.activePageIndex];
      const sd = pg.slots[idx];
      if (!sd) return;
      const n = Math.max(1, Math.min(99, Number(document.getElementById('inpCopies').value) || 1));
      const layout = computeLayout(state.config);
      const targets = [];
      for (let i = 0; i < layout.count && targets.length < n; i++) {
        if (!pg.slots[i]) targets.push(i);
      }
      if (!targets.length) {
        showToast('Trang hiện tại đã đầy — xóa bớt ô hoặc sang trang mới.');
        return;
      }
      pushHistory();
      targets.forEach((i) => {
        pg.slots[i] = { photoId: sd.photoId, edit: { ...(sd.edit || {}) } };
      });
      showToast(
        `Đã điền ${targets.length} bản của ảnh này lên trang` +
          (targets.length < n ? ` (chỉ còn ${targets.length} ô trống)` : '')
      );
      renderWorkspace();
    };

    // Sửa I4a: khung căn mặt — căn giữa / thu nhỏ / phóng to khung.
    document.getElementById('btnFaceCenter').onclick = () => {
      pushHistory();
      editActive({ faceGuide: { dx: 0, dy: 0, scale: 1 } });
      showToast('Đã căn khung mặt về giữa ô');
    };
    // Sửa lỗi khung kéo ra ngoài ô: phóng to khung cũng có thể đẩy hình khung
    // vượt mép nên sau khi đổi scale phải giới hạn lại dx/dy theo hình mới.
    const clampFaceGuideForSelected = (fg) => {
      const layout = computeLayout(state.config);
      const slot = layout.slots[state.selectedSlotIndex];
      if (!slot) return fg;
      const insets = getFrameInsetsMm(state.config, slot.widthMm, slot.heightMm);
      return clampFaceGuide(fg, slot.widthMm - insets.left - insets.right, slot.heightMm - insets.top - insets.bottom);
    };
    document.getElementById('btnFaceSmaller').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      const cur = sd?.edit?.faceGuide || { dx: 0, dy: 0, scale: 1 };
      pushHistory();
      editActive({ faceGuide: clampFaceGuideForSelected({ ...cur, scale: Math.max(0.6, Number((cur.scale - 0.15).toFixed(2))) }) });
    };
    document.getElementById('btnFaceBigger').onclick = () => {
      const sd = state.pages[state.activePageIndex].slots[state.selectedSlotIndex];
      const cur = sd?.edit?.faceGuide || { dx: 0, dy: 0, scale: 1 };
      // Sửa (vòng 2): scale tối đa bị giới hạn bởi hình học (cung vai phải vừa
      // ô) nên tới ngưỡng thì khung không lớn thêm được — báo rõ thay vì im
      // lặng, và không đẩy mục rỗng vào lịch sử Hoàn tác.
      const next = clampFaceGuideForSelected({ ...cur, scale: Math.min(1.5, Number((cur.scale + 0.15).toFixed(2))) });
      if (next.scale <= (cur.scale || 1) + 1e-9) {
        showToast('Khung căn mặt đã lớn tối đa vừa ô');
        return;
      }
      pushHistory();
      editActive({ faceGuide: next });
    };

    // Sửa I4b: làm trắng nền (cơ bản, không AI) + hiển thị ngưỡng đã chọn.
    document.getElementById('rngBgThresh').oninput = (e) => {
      document.getElementById('valBgThresh').textContent = e.target.value;
    };
    document.getElementById('btnWhitenBg').onclick = whitenBackgroundForSelectedSlot;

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
      // Sửa D: chặn ngay từ nút In khi chưa có ảnh nào.
      if (!countPhotosAllPages()) {
        showToast('Chưa có ảnh trên trang nào — hãy thêm ảnh trước khi in.');
        return;
      }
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

    // Sửa I5: bấm JPG khi có nhiều trang thì hỏi xuất trang hiện tại hay tất cả.
    document.getElementById('btnExportJpg').onclick = () => {
      if (state.pages.length > 1) {
        document.getElementById('jpgChoiceText').textContent =
          `Dự án có ${state.pages.length} trang. Bạn muốn xuất JPG trang nào?`;
        document.getElementById('jpgChoiceModal').style.display = 'flex';
      } else {
        handleExportImage('jpg');
      }
    };
    document.getElementById('btnJpgCurrent').onclick = () => {
      document.getElementById('jpgChoiceModal').style.display = 'none';
      handleExportImage('jpg');
    };
    document.getElementById('btnJpgAll').onclick = () => {
      document.getElementById('jpgChoiceModal').style.display = 'none';
      handleExportJpgAll();
    };
    document.getElementById('btnCloseJpgModal').onclick = () => {
      document.getElementById('jpgChoiceModal').style.display = 'none';
    };
    document.getElementById('jpgChoiceModal').onclick = (e) => {
      if (e.target.id === 'jpgChoiceModal') document.getElementById('jpgChoiceModal').style.display = 'none';
    };
    document.getElementById('btnExportPng').onclick = () => handleExportImage('png');
    document.getElementById('btnExportPdf').onclick = handleExportPdf;

    // Sửa I1: nút Lưu / Mở dự án (.json) ở header, cạnh nút xuất file.
    document.getElementById('btnSaveProject').onclick = handleSaveProject;
    document.getElementById('btnOpenProject').onclick = () => document.getElementById('inpOpenProjectFile').click();
    document.getElementById('inpOpenProjectFile').onchange = (e) => {
      const f = e.target.files?.[0];
      if (f) handleOpenProjectFile(f);
      e.target.value = '';
    };

    // V13: mục "Nâng cao" thu gọn (mặc định đóng) — gom lề mm, đường cắt, DPI.
    document.getElementById('btnAdvancedToggle').onclick = () => {
      const wrap = document.querySelector('.advanced-wrap');
      const body = document.getElementById('advancedBody');
      const open = body.style.display === 'none';
      body.style.display = open ? 'flex' : 'none';
      wrap.classList.toggle('open', open);
      document.getElementById('btnAdvancedToggle').setAttribute('aria-expanded', String(open));
    };

    // V13: menu "⋯" trên màn hình hẹp — gom nút ít dùng để header không tràn.
    const moreMenu = document.getElementById('moreMenu');
    document.getElementById('btnMoreMenu').onclick = (e) => {
      e.stopPropagation();
      moreMenu.style.display = moreMenu.style.display === 'none' ? 'flex' : 'none';
    };
    document.addEventListener('click', (e) => {
      if (moreMenu.style.display !== 'none' && !moreMenu.contains(e.target) && e.target.id !== 'btnMoreMenu') {
        moreMenu.style.display = 'none';
      }
    });
    document.querySelectorAll('#moreMenu .more-menu-item').forEach((item) => {
      item.onclick = () => {
        moreMenu.style.display = 'none';
        const act = item.dataset.act;
        if (act === 'epson') document.getElementById('btnEpsonHelp').click();
        else if (act === 'save') document.getElementById('btnSaveProject').click();
        else if (act === 'open') document.getElementById('btnOpenProject').click();
        else if (act === 'install') {
          if (deferredPwaPrompt) document.getElementById('btnInstallPwa').click();
          else showToast('Trình duyệt chưa cho cài app lúc này — thử lại sau nhé.');
        }
      };
    });

    // V13: nút trong modal chia sẻ sau khi xuất file.
    document.getElementById('btnShareFile').onclick = async () => {
      if (!lastExport || !lastExport.files.length) return;
      try {
        const files = lastExport.files.map((f) => new File([f.blob], f.name, { type: f.blob.type }));
        await navigator.share({ files, title: 'Photo Studio — Ảnh đã dàn trang' });
        showToast('Đã mở bảng chia sẻ');
      } catch (err) {
        // Người dùng hủy chia sẻ (AbortError) thì im lặng, không báo lỗi.
        if (err && err.name !== 'AbortError') {
          showToast('Không chia sẻ được — file đã tải về máy, bạn gửi tay từ thư mục tải về nhé.');
        }
      }
    };
    document.getElementById('btnDownloadAgain').onclick = () => {
      if (!lastExport) return;
      lastExport.files.forEach((f) => {
        const url = URL.createObjectURL(f.blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = f.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      });
    };
    document.getElementById('btnCloseShareModal').onclick = () => {
      document.getElementById('shareModal').style.display = 'none';
    };
    document.getElementById('shareModal').onclick = (e) => {
      if (e.target.id === 'shareModal') document.getElementById('shareModal').style.display = 'none';
    };

    // PWA install & Service Worker
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
    window.addEventListener('beforeinstallprompt', (e) => {
      e.preventDefault();
      deferredPwaPrompt = e;
      // Màn hình hẹp: nút Cài App nằm trong menu ⋯, không hiện nút rời trên header.
      if (window.innerWidth > 640) document.getElementById('btnInstallPwa').style.display = 'inline-flex';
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
