function wrapThaiText(ctx, text, maxWidth) {
  const source = String(text || '').trim();
  if (!source) return [];

  const segments = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
    ? Array.from(new Intl.Segmenter('th', { granularity: 'word' }).segment(source), (item) => item.segment)
    : Array.from(source);

  const lines = [];
  let line = '';

  for (const segment of segments) {
    const isSpace = /^\s+$/u.test(segment);
    if (isSpace) {
      if (line && !line.endsWith(' ')) line += ' ';
      continue;
    }

    const candidate = line + segment;
    if (line.trim() && ctx.measureText(candidate.trimEnd()).width > maxWidth) {
      lines.push(line.trimEnd());
      line = segment.trimStart();
    } else {
      line = candidate;
    }

    // A single exceptionally long token may exceed the line width.
    // In that rare case, break it by grapheme (not arbitrary UTF-16 code units).
    if (ctx.measureText(line).width > maxWidth) {
      const graphemes = typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function'
        ? Array.from(new Intl.Segmenter('th', { granularity: 'grapheme' }).segment(line), (item) => item.segment)
        : Array.from(line);
      let safeLine = '';
      for (const grapheme of graphemes) {
        if (safeLine && ctx.measureText(safeLine + grapheme).width > maxWidth) {
          lines.push(safeLine);
          safeLine = grapheme;
        } else {
          safeLine += grapheme;
        }
      }
      line = safeLine;
    }
  }

  if (line.trim()) lines.push(line.trimEnd());
  return lines;
}

export function exportTarotPNG(profile, mode = 'story') {
  const width = 1080;
  const height = mode === 'story' ? 1920 : 1440;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // Royal Violet & Gold gradient background matching stone-lottery-app
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, '#130a3a');
  bg.addColorStop(0.5, '#24105c');
  bg.addColorStop(1, '#1a0b44');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  // Subtle golden & purple-cosmic glows
  const glow1 = ctx.createRadialGradient(width * 0.5, height * 0.34, 20, width * 0.5, height * 0.34, 480);
  glow1.addColorStop(0, 'rgba(255, 212, 117, 0.24)');
  glow1.addColorStop(1, 'rgba(255, 212, 117, 0)');
  ctx.fillStyle = glow1;
  ctx.fillRect(0, 0, width, height);

  const glow2 = ctx.createRadialGradient(width * 0.5, height * 0.8, 20, width * 0.5, height * 0.8, 460);
  glow2.addColorStop(0, 'rgba(153, 236, 255, 0.16)');
  glow2.addColorStop(1, 'rgba(153, 236, 255, 0)');
  ctx.fillStyle = glow2;
  ctx.fillRect(0, 0, width, height);

  // Decorative stars
  for (let i = 0; i < 90; i++) {
    const sx = (Math.sin(i * 78.233) * 0.5 + 0.5) * width;
    const sy = (Math.cos(i * 45.164) * 0.5 + 0.5) * height;
    const sr = i % 4 === 0 ? 2.4 : 1.2;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255, 212, 117, 0.78)' : 'rgba(240, 236, 252, 0.45)';
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Outer & inner golden borders
  ctx.strokeStyle = '#ffd475';
  ctx.lineWidth = 4;
  ctx.strokeRect(48, 48, width - 96, height - 96);
  ctx.strokeStyle = 'rgba(255, 212, 117, 0.42)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(68, 68, width - 136, height - 136);

  // Header
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd475';
  ctx.font = '600 28px Cinzel, Georgia, serif';
  ctx.fillText('THE STONE ORACLE  •  WRAPPED 2026', width / 2, 132);

  // Roman numeral & element
  const a = profile.archetype;
  ctx.fillStyle = '#fff0ba';
  ctx.font = '700 44px Cinzel, Georgia, serif';
  ctx.fillText(a.roman, width / 2, 206);

  ctx.fillStyle = '#99ecff';
  ctx.font = '500 26px Sarabun, sans-serif';
  ctx.fillText(a.element, width / 2, 252);

  // Center mystical emblem & carved stone number
  const cy = mode === 'story' ? 590 : 500;
  ctx.strokeStyle = 'rgba(255, 212, 117, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(width / 2, cy, 210, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([8, 12]);
  ctx.beginPath();
  ctx.arc(width / 2, cy, 172, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Diamond stone
  ctx.save();
  ctx.translate(width / 2, cy);
  ctx.rotate(Math.PI / 4);
  ctx.fillStyle = '#24105c';
  ctx.strokeStyle = '#ffd475';
  ctx.lineWidth = 4;
  ctx.fillRect(-95, -95, 190, 190);
  ctx.strokeRect(-95, -95, 190, 190);
  ctx.restore();

  const stoneNum = profile.hasRepeats ? profile.signature.num : profile.latestPick;
  ctx.fillStyle = '#fff0ba';
  ctx.font = '700 108px Cinzel, Georgia, serif';
  ctx.fillText(stoneNum, width / 2, cy + 36);

  ctx.fillStyle = '#d7cef5';
  ctx.font = '400 24px Sarabun, sans-serif';
  ctx.fillText(
    profile.hasRepeats
      ? `เลขคู่บุญประจำปี 2026 (ซ้ำ ${profile.signature.count} งวด)`
      : `เลขงวดล่าสุด (เปลี่ยนเลขใหม่ทุกงวด • เสริมปีหน้า ${profile.luckyNumber2570})`,
    width / 2,
    cy + 255
  );

  // Tarot Card Title
  const titleY = mode === 'story' ? 950 : 835;
  ctx.fillStyle = '#ffd475';
  ctx.font = '700 42px Cinzel, Georgia, serif';
  ctx.fillText(a.enTitle, width / 2, titleY);

  ctx.fillStyle = '#ffffff';
  ctx.font = "600 50px 'Noto Serif Thai', Georgia, serif";
  ctx.fillText(a.thTitle, width / 2, titleY + 72);

  // Player Name & Guild
  ctx.fillStyle = '#d7cef5';
  ctx.font = '400 30px Sarabun, sans-serif';
  ctx.fillText(`${profile.emp.name}  •  ${profile.emp.department}`, width / 2, titleY + 132);

  // Key Stats Row
  const statsY = mode === 'story' ? 1190 : 1055;
  const boxW = 276;
  const gap = 30;
  const startX = (width - (boxW * 3 + gap * 2)) / 2;
  const thirdStat = profile.hasDrawResults
    ? { label: 'ตรงเป๊ะ / เฉียด', val: `${profile.exactCount} / ${profile.nearCount}` }
    : { label: 'เลขไม่ซ้ำ / เบิ้ล', val: `${profile.uniqueCount} / ${profile.doublesCount}` };

  const items = [
    { label: 'ร่วมสนุกทั้งหมด', val: `${profile.totalRounds} งวด` },
    { label: 'Streak สูงสุด', val: `${profile.maxStreak} งวดติด` },
    thirdStat,
  ];

  items.forEach((it, idx) => {
    const bx = startX + idx * (boxW + gap);
    ctx.fillStyle = 'rgba(37, 17, 83, 0.82)';
    ctx.strokeStyle = 'rgba(255, 212, 117, 0.45)';
    ctx.lineWidth = 2;
    ctx.fillRect(bx, statsY, boxW, 134);
    ctx.strokeRect(bx, statsY, boxW, 134);

    ctx.fillStyle = '#b9aee0';
    ctx.font = '400 22px Sarabun, sans-serif';
    ctx.fillText(it.label, bx + boxW / 2, statsY + 46);

    ctx.fillStyle = '#ffd475';
    ctx.font = '600 38px Outfit, Sarabun, sans-serif';
    ctx.fillText(it.val, bx + boxW / 2, statsY + 102);
  });

  // Short wrapped forecast line
  const footerY = mode === 'story' ? 1450 : 1260;
  ctx.fillStyle = '#99ecff';
  ctx.font = '500 26px Sarabun, sans-serif';
  ctx.fillText(
    `ช่วงเวลาเสี่ยงทายประจำ: ${profile.ritual.label} (${profile.ritual.range})`,
    width / 2,
    footerY
  );

  if (mode === 'story') {
    const snippet = profile.exportForecastText || profile.forecastOverview || '';
    const maxLineW = 880;
    const maxLines = 6;
    let fontSize = 26;
    let lineHeight = 40;
    let lines = [];

    // Reduce type size slightly on unusually long names or copy, rather than
    // truncating the final word/sentence at the bottom of the card.
    while (fontSize >= 18) {
      ctx.font = `400 ${fontSize}px Sarabun, sans-serif`;
      lines = wrapThaiText(ctx, snippet, maxLineW);
      if (lines.length <= maxLines) break;
      fontSize -= 1;
      lineHeight = Math.max(32, fontSize + 13);
    }

    ctx.fillStyle = '#f0ecfc';
    ctx.textAlign = 'center';
    const firstBaseline = footerY + 82;
    lines.forEach((wrappedLine, index) => {
      ctx.fillText(wrappedLine, width / 2, firstBaseline + index * lineHeight, maxLineW);
    });
  }

  // Footer watermark
  ctx.fillStyle = 'rgba(255, 212, 117, 0.72)';
  ctx.font = '500 22px Cinzel, Georgia, serif';
  ctx.fillText('STONE LOTTERY  •  YEAR-END WRAPPED 2026', width / 2, height - 92);

  const link = document.createElement('a');
  link.download = `stone-oracle-2026-${profile.emp.id}-${mode}.png`;
  link.href = canvas.toDataURL('image/png');
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}
