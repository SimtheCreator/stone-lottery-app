import { EXCLUDED_PARTICIPANT_SET, normalizeParticipantCode } from '../participantRoster';

export const TAROT_ARCHETYPES = {
  sovereign: {
    roman: 'I',
    enTitle: 'THE SOVEREIGN STONE',
    thTitle: 'ผู้พิทักษ์เลขศิลา',
    element: 'ธาตุดิน • ศิลามั่นคง',
    symbol: 'stone',
  },
  seeker: {
    roman: 'II',
    enTitle: 'THE STARLIGHT SEEKER',
    thTitle: 'นักพเนจรแห่งดวงดาว',
    element: 'ธาตุลม • อิสระไร้กรอบ',
    symbol: 'compass',
  },
  timekeeper: {
    roman: 'III',
    enTitle: 'THE TIMEKEEPER',
    thTitle: 'ผู้คุมจังหวะกาลเวลา',
    element: 'ธาตุทอง • วินัยแห่งจักรวาล',
    symbol: 'hourglass',
  },
  striker: {
    roman: 'IV',
    enTitle: 'THE CELESTIAL STRIKER',
    thTitle: 'ผู้ต้องมนต์แห่งโชคชะตา',
    element: 'ธาตุไฟ • ประกายดารา',
    symbol: 'sunburst',
  },
  mirror: {
    roman: 'V',
    enTitle: 'THE TWIN MIRROR',
    thTitle: 'ผู้หยั่งรู้เลขคู่ขนาน',
    element: 'ธาตุน้ำ • กระจกสะท้อนชะตา',
    symbol: 'mirror',
  },
  alchemist: {
    roman: 'VI',
    enTitle: 'THE TWILIGHT ALCHEMIST',
    thTitle: 'นักแปรธาตุโค้งสุดท้าย',
    element: 'ธาตุแสงสนธยา • พลังปาดโค้ง',
    symbol: 'moon',
  },
};

export function toMillis(value) {
  if (!value) return 0;
  if (typeof value === 'number') return value;
  if (typeof value?.toMillis === 'function') return value.toMillis();
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

export function formatPadNumber(value) {
  const num = Number.parseInt(String(value ?? '').replace(/\D/g, ''), 10);
  if (Number.isNaN(num)) return null;
  return String(Math.max(0, Math.min(99, num))).padStart(2, '0');
}

function formatThaiTime(ms) {
  if (!ms) return { date: 'ไม่ระบุวันที่', time: '12:00', hour: 12 };
  try {
    const d = new Date(ms);
    const timeStr = d.toLocaleTimeString('th-TH', {
      timeZone: 'Asia/Bangkok',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
    const dateStr = d.toLocaleDateString('th-TH', {
      timeZone: 'Asia/Bangkok',
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
    const [hh, mm] = timeStr.split(':').map(Number);
    const hour = Number.isNaN(hh) ? 12 : hh + (Number.isNaN(mm) ? 0 : mm / 60);
    return { date: dateStr, time: timeStr, hour };
  } catch {
    return { date: 'ไม่ระบุวันที่', time: '12:00', hour: 12 };
  }
}

function formatAvgHourLabel(avgHour) {
  const clamped = Math.max(0, Math.min(23.99, avgHour));
  const hh = Math.floor(clamped);
  const mm = Math.round((clamped - hh) * 60);
  const adjHh = mm === 60 ? (hh + 1) % 24 : hh;
  const adjMm = mm === 60 ? 0 : mm;
  return `${String(adjHh).padStart(2, '0')}:${String(adjMm).padStart(2, '0')} น.`;
}

export function classifyHit(pick, winning) {
  if (!winning || !/^\d{2}$/.test(winning)) return 'pending';
  if (pick === winning) return 'exact';
  const pNum = Number.parseInt(pick, 10);
  const wNum = Number.parseInt(winning, 10);
  if (Math.abs(pNum - wNum) === 1) return 'near';
  if (pick[0] === winning[1] && pick[1] === winning[0]) return 'swapped';
  const matchingPositions = Number(pick[0] === winning[0]) + Number(pick[1] === winning[1]);
  if (matchingPositions === 1) return 'oneDigit';
  return 'miss';
}

export function getRitualTimeHabit(avgHour) {
  if (avgHour < 10.75) {
    return { key: 'morning', label: 'สายเช้าตรู่เปิดประตูดวง', range: '08:00 – 10:30 น.' };
  }
  if (avgHour < 14.0) {
    return { key: 'noon', label: 'สายเที่ยงรับพลังตะวัน', range: '11:00 – 14:00 น.' };
  }
  if (avgHour < 15.5) {
    return { key: 'afternoon', label: 'สายบ่ายคล้อยรอสัญญาณจักรวาล', range: '14:00 – 15:30 น.' };
  }
  return { key: 'evening', label: 'สายปาดโค้งสุดท้ายช่วงเย็น', range: '15:30 – 18:00 น.' };
}

export function buildRoundsFromFirebase(selections = {}, archives = [], drawResults = []) {
  const sortedArchives = [...archives].sort(
    (a, b) => toMillis(a.createdAt) - toMillis(b.createdAt)
  );

  const rounds = sortedArchives.map((archive, idx) => {
    const roundMs = toMillis(archive.createdAt);
    return {
      roundIndex: idx + 1,
      id: archive.id || `archive-${idx + 1}`,
      createdAtMs: roundMs,
      isCurrent: false,
      picks: (archive.participants || []).map((p) => ({
        code: normalizeParticipantCode(p.name),
        pick: formatPadNumber(p.number),
        timestampMs: toMillis(p.timestamp) || roundMs,
      })).filter((p) => p.code && p.pick),
    };
  });

  const currentPicks = Object.entries(selections)
    .map(([numKey, data]) => ({
      code: normalizeParticipantCode(data?.name),
      pick: formatPadNumber(data?.number || numKey),
      timestampMs: toMillis(data?.timestamp) || Date.now(),
    }))
    .filter((p) => p.code && p.pick);

  if (currentPicks.length > 0) {
    rounds.push({
      roundIndex: rounds.length + 1,
      id: 'current-round',
      createdAtMs: Math.max(...currentPicks.map((p) => p.timestampMs), Date.now()),
      isCurrent: true,
      picks: currentPicks,
    });
  }

  // Historical draw results count only when an admin explicitly links them
  // to this exact archive ID. Date proximity is not reliable proof of a round.
  const resultsByArchiveId = new Map();
  const duplicateArchiveLinks = new Set();

  [...drawResults].forEach((result) => {
    const archiveId = String(result?.archiveId || '').trim();
    if (!archiveId || !/^\d{2}$/.test(String(result.twoDigit || ''))) return;
    if (result.archiveStatus === 'unlinked' || result.archiveStatus === 'missing-archive' || result.archiveStatus === 'duplicate-link') return;
    if (resultsByArchiveId.has(archiveId)) {
      duplicateArchiveLinks.add(archiveId);
      resultsByArchiveId.delete(archiveId);
      return;
    }
    if (!duplicateArchiveLinks.has(archiveId)) {
      resultsByArchiveId.set(archiveId, result);
    }
  });

  return rounds.map((round) => {
    const matchedResult = round.isCurrent || duplicateArchiveLinks.has(round.id)
      ? null
      : resultsByArchiveId.get(round.id);
    const timeMeta = formatThaiTime(round.createdAtMs);
    return {
      ...round,
      dateLabel: round.isCurrent
        ? 'งวดปัจจุบัน (กำลังเปิด)'
        : matchedResult?.drawDate || timeMeta.date,
      dateKind: round.isCurrent ? 'current' : matchedResult ? 'draw' : 'archive',
      winning: matchedResult ? String(matchedResult.twoDigit).padStart(2, '0') : null,
      drawResultStatus: round.isCurrent ? 'current' : matchedResult ? 'linked' : 'unlinked',
    };
  });
}

function determineArchetypeKey(stats) {
  if (stats.exactCount >= 1 || (stats.nearCount >= 2 && stats.dna.luck >= 55)) {
    return 'striker';
  }
  if (stats.hasRepeats && stats.signature.count >= 2 && stats.dna.loyalty >= 52) {
    return 'sovereign';
  }
  if (stats.doublesCount >= 2 || stats.swappedCount >= 1) {
    return 'mirror';
  }
  if (stats.avgHour >= 15.0) {
    return 'alchemist';
  }
  if (stats.participationPct >= 60) {
    return 'timekeeper';
  }
  return 'seeker';
}

function hashCodeStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function buildPersonalizedOracle(stats) {
  const {
    emp,
    history,
    totalRounds,
    totalDrawsInYear,
    participationPct,
    avgTimeLabel,
    ritual,
    signature,
    hasRepeats,
    uniqueCount,
    evenPct,
    oddPct,
    doublesCount,
    doublesList,
    lowCount,
    highCount,
    favoriteLastDigit,
    favoriteLastDigitCount,
    hasDrawResults,
    exactCount,
    nearCount,
    swappedCount,
    oneDigitCount,
  } = stats;

  const fullTrail = history.map((item) => item.pick);
  const historyFingerprint = fullTrail.join('-');
  const closeCount = nearCount + swappedCount + oneDigitCount;
  const matchedCount = exactCount + closeCount;
  const rangeName = highCount > lowCount ? 'เลข 50–99' : lowCount > highCount ? 'เลข 00–49' : 'สองช่วงสมดุลกัน';
  const numberSignature = hasRepeats
    ? `เลข ${signature.num} ปรากฏซ้ำ ${signature.count} จาก ${totalRounds} งวด`
    : `เปลี่ยนเลขไม่ซ้ำ ${uniqueCount} จาก ${totalRounds} งวด`;
  const paritySignature = evenPct >= 60
    ? `เลขคู่เด่นกว่า (${evenPct}%)`
    : oddPct >= 60
      ? `เลขคี่เด่นกว่า (${oddPct}%)`
      : `เลขคู่–คี่สมดุล (${evenPct}% / ${oddPct}%)`;
  const rangeObservation = highCount === lowCount
    ? `เลือกเลขสองช่วงเท่ากัน (${lowCount} ต่อ ${highCount} งวด)`
    : `เลือกช่วง ${rangeName} มากกว่า (${Math.max(lowCount, highCount)} จาก ${totalRounds} งวด)`;
  const specialObservation = doublesCount > 0
    ? `พบเลขเบิ้ล ${doublesCount} ครั้ง (${doublesList.slice(0, 3).join(', ')})`
    : `เลขหลักหน่วยที่ปรากฏบ่อยสุดคือ ${favoriteLastDigit} (${favoriteLastDigitCount} ครั้ง)`;
  const resultObservation = hasDrawResults
    ? `ผลที่ตรวจสอบจาก Archive ที่ผูกแล้ว: ตรงเป๊ะ ${exactCount} • เฉียด ${nearCount} • สลับหลัก ${swappedCount} • ถูก 1 หลัก ${oneDigitCount}`
    : 'ยังไม่มีผลรางวัลที่ยืนยันการผูกกับ Archive จึงยังไม่ใช้สถิติการถูกรางวัลในการอ่านดวง';

  const prophecyText = [
    `โหราจารย์เปิดผังจากตัวเลขที่คุณเลือก ${totalRounds} จาก ${totalDrawsInYear} งวด (${participationPct}% ของงวดในบันทึกปี 2026)`,
    `ลายเซ็นตัวเลขของคุณคือ ${numberSignature}`,
    `ธาตุของตัวเลขเอนมาทาง ${paritySignature} และ${rangeObservation}`,
    specialObservation,
    `จังหวะที่คุณเข้ามาเลือกเลขเฉลี่ยคือ ${avgTimeLabel} ในช่วง ${ritual.label}`,
    resultObservation,
  ].join(' • ');

  // Symbolic lucky number derived from the participant's own number trail.
  const seed = hashCodeStr(`${emp.id}-${historyFingerprint}`);
  const tensFromPattern = highCount >= lowCount
    ? String(5 + (seed % 5))
    : String(seed % 5);
  const luckyNumber2570 = `${tensFromPattern}${favoriteLastDigit}`;

  const overallTone = hasRepeats
    ? `ลายเซ็นเลข ${signature.num} ที่ย้อนกลับมา ${signature.count} ครั้งเป็นสัญลักษณ์ของพลังแห่งความมั่นคง ปี 2570 เหมาะกับการต่อยอดสิ่งที่เริ่มไว้แล้ว เลือกเป้าหมายสำคัญให้ชัด แล้วค่อย ๆ ทำให้สำเร็จทีละเรื่อง`
    : `การเปลี่ยนเลขไม่ซ้ำ ${uniqueCount} จาก ${totalRounds} งวดสะท้อนภาพของนักสำรวจที่เปิดรับทางเลือกใหม่ ปี 2570 เป็นปีแห่งการทดลองและเรียนรู้ แต่ดวงจะเดินได้งดงามเมื่อคุณเลือกสิ่งสำคัญและทำให้ต่อเนื่อง ไม่เริ่มหลายทางจนพลังแตกกระจาย`;

  const workReading = hasRepeats
    ? {
      omen: 'ดวงการงานเด่นด้านการต่อยอด ความรับผิดชอบ และการทำเรื่องเดิมให้เกิดผลชัดเจน',
      advice: `เลขประจำใจ ${signature.num} ปรากฏซ้ำในบันทึกของคุณ โหราจารย์อ่านเป็นสัญลักษณ์ของพลังที่ชอบความชัดเจน ปีนี้ให้ใช้จุดแข็งกับงานที่ต้องติดตามและสานต่อ ระวังรับทุกอย่างไว้เองจนไม่มีเวลาพัก`,
    }
    : {
      omen: 'ดวงการงานเปิดรับการเปลี่ยนแปลง โปรเจกต์ใหม่ และการเรียนรู้ทักษะที่ไม่คุ้นเคย',
      advice: `คุณเปลี่ยนเลข ${uniqueCount} แบบจาก ${totalRounds} งวด เป็นลายเซ็นของนักทดลอง ปีนี้เหมาะกับการเปิดรับวิธีทำงานใหม่ แต่ควรจัดลำดับความสำคัญและปิดงานสำคัญให้จบก่อนเริ่มเรื่องถัดไป`,
    };

  const financeReading = hasRepeats
    ? {
      omen: 'ดวงการเงินเด่นเมื่อมีเป้าหมายและวินัยที่ทำซ้ำได้',
      advice: 'พลังเลขที่กลับมาซ้ำเตือนให้สร้างระบบการเงินที่ทำได้จริง แบ่งเงินใช้ เงินออม และค่าใช้จ่ายจำเป็นให้ชัด ระวังความคุ้นเคยจนลืมทบทวนรายจ่าย',
    }
    : {
      omen: 'ดวงการเงินมีจังหวะใช้จ่ายกับประสบการณ์และสิ่งใหม่ ๆ ได้ง่าย',
      advice: 'ก่อนรับโอกาสหรือซื้อสิ่งที่สนใจ ให้เว้นช่วงคิดและกำหนดวงเงินสำหรับความสุขไว้ล่วงหน้า การแยกเงินเก็บออกจากเงินใช้จะช่วยให้เดินตามเป้าหมายได้มั่นคง',
    };

  const loveReading = evenPct >= 40 && evenPct <= 60
    ? {
      omen: 'ดวงความสัมพันธ์ต้องการความสมดุล การให้และการรับควรเดินไปพร้อมกัน',
      advice: 'ปีนี้ให้ความสำคัญกับการพูดความรู้สึกอย่างตรงไปตรงมา คนโสดเปิดโอกาสให้คนที่คุยกันสบายใจได้เข้ามา ส่วนคนมีคู่ควรแบ่งเวลาและรับฟังกันโดยไม่คิดแทนอีกฝ่าย',
    }
    : {
      omen: 'ดวงความสัมพันธ์เตือนเรื่องการรักษาสมดุลระหว่างความต้องการของตัวเองกับคนรอบข้าง',
      advice: 'อย่ารีบตัดสินความสัมพันธ์จากอารมณ์เพียงครั้งเดียว คนโสดค่อย ๆ เรียนรู้กันไป ส่วนคนมีคู่ควรพูดสิ่งที่ต้องการให้ชัด พร้อมเปิดพื้นที่ให้อีกฝ่ายได้เป็นตัวเอง',
    };

  const healthReading = ritual.key === 'evening'
    ? {
      omen: `จังหวะประจำของคุณอยู่ช่วง ${ritual.range} และเวลาเลือกเฉลี่ย ${avgTimeLabel}`,
      advice: 'ปีนี้ให้ระวังการเลื่อนเวลาพักเพราะภาระที่ค้างอยู่ จัดเวลานอนให้พอ พักสายตาและขยับร่างกายระหว่างวัน หากมีอาการผิดปกติให้ปรึกษาผู้เชี่ยวชาญ',
    }
    : {
      omen: `จังหวะประจำของคุณอยู่ช่วง ${ritual.range} และเวลาเลือกเฉลี่ย ${avgTimeLabel}`,
      advice: 'รักษาจังหวะพักผ่อนให้สม่ำเสมอ อย่าปล่อยให้ตารางงานเบียดเวลานอน ออกกำลังกายหรือยืดเหยียดตามกำลัง และดูแลสุขภาพตามคำแนะนำของผู้เชี่ยวชาญ',
    };

  const forecastSections = [
    { key: 'work', icon: '✦', title: 'การงาน', omen: workReading.omen, advice: workReading.advice },
    { key: 'finance', icon: '◈', title: 'การเงิน', omen: financeReading.omen, advice: financeReading.advice },
    { key: 'love', icon: '♡', title: 'ความรัก', omen: loveReading.omen, advice: loveReading.advice },
    { key: 'health', icon: '☾', title: 'สุขภาพและพลังใจ', omen: healthReading.omen, advice: healthReading.advice },
  ];

  const forecastOverview = `${overallTone} ลายเซ็นอีกด้านของคุณคือ ${paritySignature.toLowerCase()} และการเลือกช่วง ${rangeName} โดยมีเลขเสริมชะตาเชิงสัญลักษณ์ ${luckyNumber2570} เป็นเครื่องเตือนใจให้เดินหน้าอย่างมีสติ`;

  const forecastText = [
    forecastOverview,
    ...forecastSections.map((section) => `${section.title}: ${section.omen} ${section.advice}`),
    `เลขเสริมชะตาเชิงสัญลักษณ์ปี 2570 คือ ${luckyNumber2570}`,
    'คำพยากรณ์นี้อ่านจากรูปแบบเลขที่เลือกเพื่อความบันเทิงและการสะท้อนตนเอง ไม่ใช่การยืนยันอนาคตหรือคำแนะนำทางการแพทย์',
  ].join(' ');

  const auraAspect = hasRepeats
    ? `ศิลาจำหลักเลข ${signature.num} • ${ritual.label}`
    : `เส้นทางเลขไม่ซ้ำ ${uniqueCount}/${totalRounds} • เลขหลักหน่วยเด่น ${favoriteLastDigit}`;

  return {
    prophecyText,
    forecastText,
    forecastOverview,
    forecastSections,
    luckyNumber2570,
    auraAspect,
    matchedCount,
    closeCount,
  };
}

export function listParticipantsWithHistory(rounds) {
  const counts = new Map();
  rounds.forEach((round) => {
    round.picks.forEach((p) => {
      if (!p.code || EXCLUDED_PARTICIPANT_SET.has(normalizeParticipantCode(p.code))) return;
      counts.set(p.code, (counts.get(p.code) || 0) + 1);
    });
  });
  return Array.from(counts.entries())
    .map(([code, count]) => ({ code, count }))
    .sort((a, b) => b.count - a.count || a.code.localeCompare(b.code));
}

export function computeOracleProfile(empCode, rounds) {
  const code = normalizeParticipantCode(empCode);
  if (!code) return null;

  const history = [];
  rounds.forEach((round) => {
    const match = round.picks.find((p) => p.code === code);
    if (!match) return;
    const t = formatThaiTime(match.timestampMs);
    const result = classifyHit(match.pick, round.winning);
    history.push({
      drawId: round.roundIndex,
      date: round.dateLabel,
      dateKind: round.dateKind || (round.isCurrent ? 'current' : round.winning ? 'draw' : 'archive'),
      drawResultStatus: round.drawResultStatus || (round.winning ? 'linked' : round.isCurrent ? 'current' : 'unlinked'),
      time: t.time,
      hour: t.hour,
      pick: match.pick,
      winning: round.winning,
      result,
      isCurrent: round.isCurrent,
    });
  });

  if (history.length === 0) return null;

  const totalRounds = history.length;
  // An open board should not count as a missed round for people who have
  // not entered it yet. Count it in the denominator only for participants
  // who have already made a selection in that active round.
  const completedRounds = rounds.filter((round) => !round.isCurrent).length;
  const hasJoinedCurrentRound = history.some((item) => item.isCurrent);
  const totalDrawsInYear = completedRounds + (hasJoinedCurrentRound ? 1 : 0);
  const participationPct = totalDrawsInYear > 0
    ? Math.min(100, Math.round((totalRounds / totalDrawsInYear) * 100))
    : 0;

  let maxStreak = 0;
  let curStreak = 0;
  let prevId = -1;
  for (const h of history) {
    if (h.drawId === prevId + 1) {
      curStreak += 1;
    } else {
      curStreak = 1;
    }
    if (curStreak > maxStreak) maxStreak = curStreak;
    prevId = h.drawId;
  }

  const totalHours = history.reduce((sum, h) => sum + h.hour, 0);
  // Each joined round contributes one equally weighted time observation.
  const participationWeight = totalRounds;
  const avgHour = participationWeight ? totalHours / participationWeight : 12;
  const avgTimeLabel = formatAvgHourLabel(avgHour);
  const fastestHour = history.reduce(
    (fastest, item) => Math.min(fastest, item.hour),
    Infinity
  );
  const fastestTimeLabel = formatAvgHourLabel(Number.isFinite(fastestHour) ? fastestHour : avgHour);
  const ritual = getRitualTimeHabit(avgHour);

  const freq = {};
  const lastDigitFreq = {};
  const doublesList = [];
  let evenCount = 0;
  let oddCount = 0;
  let doublesCount = 0;
  let lowCount = 0;
  let highCount = 0;
  let minNumVal = 99;
  let maxNumVal = 0;

  for (const h of history) {
    freq[h.pick] = (freq[h.pick] || 0) + 1;
    const lastDigit = h.pick[1];
    lastDigitFreq[lastDigit] = (lastDigitFreq[lastDigit] || 0) + 1;

    const val = Number.parseInt(h.pick, 10);
    if (val < minNumVal) minNumVal = val;
    if (val > maxNumVal) maxNumVal = val;
    if (val % 2 === 0) evenCount += 1;
    else oddCount += 1;
    if (h.pick[0] === h.pick[1]) {
      doublesCount += 1;
      doublesList.push(h.pick);
    }
    if (val < 50) lowCount += 1;
    else highCount += 1;
  }

  // Sort most frequent; tie-break by most recently picked so latest pick shows first if no repeats
  const lastSeenOrder = new Map();
  history.forEach((h, idx) => lastSeenOrder.set(h.pick, idx));

  const sortedNums = Object.entries(freq)
    .map(([num, count]) => ({ num, count, lastIdx: lastSeenOrder.get(num) ?? -1 }))
    .sort((a, b) => b.count - a.count || b.lastIdx - a.lastIdx || a.num.localeCompare(b.num));

  const signature = sortedNums[0] || { num: '--', count: 0 };
  const repeatNumbers = sortedNums.filter((item) => item.count >= 2);
  const hasRepeats = repeatNumbers.length > 0;
  const top4 = sortedNums.slice(0, 4);
  const uniqueCount = sortedNums.length;
  const uniqueRatio = totalRounds ? Math.round((uniqueCount / totalRounds) * 100) : 0;
  const evenPct = totalRounds ? Math.round((evenCount / totalRounds) * 100) : 50;
  const oddPct = 100 - evenPct;

  const topDigitEntry = Object.entries(lastDigitFreq).sort(
    (a, b) => b[1] - a[1] || Number(a[0]) - Number(b[0])
  )[0] || ['0', 0];
  const favoriteLastDigit = topDigitEntry[0];
  const favoriteLastDigitCount = topDigitEntry[1];

  const hasDrawResults = history.some((h) => h.winning !== null);
  const exactCount = history.filter((h) => h.result === 'exact').length;
  const nearCount = history.filter((h) => h.result === 'near').length;
  const swappedCount = history.filter((h) => h.result === 'swapped').length;
  const oneDigitCount = history.filter((h) => h.result === 'oneDigit').length;

  const priority = { exact: 4, near: 3, swapped: 2, oneDigit: 1, miss: 0, pending: 0 };
  const highlights = [...history]
    .filter((h) => priority[h.result] > 0)
    .sort((a, b) => priority[b.result] - priority[a.result] || b.drawId - a.drawId)
    .slice(0, 3);

  const loyaltyScore = hasRepeats
    ? Math.min(100, Math.max(35, Math.round((signature.count / Math.max(1, totalRounds)) * 165)))
    : Math.max(10, Math.round(100 / Math.max(2, totalRounds)));
  const wildScore = Math.min(100, Math.max(15, uniqueRatio));
  const consistencyScore = participationPct;
  const luckRaw = hasDrawResults
    ? exactCount * 22 + nearCount * 10 + swappedCount * 8 + oneDigitCount * 3
    : Math.min(76, 26 + totalRounds * 5 + doublesCount * 8 + favoriteLastDigitCount * 4);
  const luckScore = Math.min(100, Math.max(24, luckRaw));

  const baseStats = {
    emp: {
      id: code,
      name: `จอมเวท ${code}`,
      department: 'MKTXCRC Mystic Guild',
    },
    history,
    totalRounds,
    totalDrawsInYear,
    participationPct,
    maxStreak,
    avgHour,
    avgTimeLabel,
    fastestHour,
    fastestTimeLabel,
    ritual,
    signature,
    hasRepeats,
    repeatNumbers,
    top4,
    uniqueCount,
    uniqueRatio,
    evenCount,
    oddCount,
    evenPct,
    oddPct,
    doublesCount,
    doublesList,
    lowCount,
    highCount,
    minPick: String(minNumVal).padStart(2, '0'),
    maxPick: String(maxNumVal).padStart(2, '0'),
    spread: Math.max(0, maxNumVal - minNumVal),
    favoriteLastDigit,
    favoriteLastDigitCount,
    firstPick: history[0].pick,
    latestPick: history[history.length - 1].pick,
    hasDrawResults,
    exactCount,
    nearCount,
    swappedCount,
    oneDigitCount,
    highlights,
    dna: {
      loyalty: loyaltyScore,
      wild: wildScore,
      consistency: consistencyScore,
      luck: luckScore,
    },
  };

  const archetypeKey = determineArchetypeKey(baseStats);
  const archetype = TAROT_ARCHETYPES[archetypeKey];
  const personalized = buildPersonalizedOracle({ ...baseStats, archetypeKey, archetype });

  const personalTitle = buildPersonalTitle({ ...baseStats, archetypeKey, archetype });

  return {
    ...baseStats,
    archetypeKey,
    archetype,
    personalTitle,
    leaderboardTitle: personalTitle,
    prophecyText: personalized.prophecyText,
    forecastText: personalized.forecastText,
    forecastOverview: personalized.forecastOverview,
    forecastSections: personalized.forecastSections,
    matchedCount: personalized.matchedCount,
    closeCount: personalized.closeCount,
    luckyNumber2570: personalized.luckyNumber2570,
    auraAspect: personalized.auraAspect,
  };
}


function buildPersonalTitle(stats) {
  const roleByArchetype = {
    sovereign: 'ผู้พิทักษ์ศิลา',
    seeker: 'นักพเนจรแห่งดวงดาว',
    timekeeper: 'ผู้คุมจังหวะกาล',
    striker: 'นักล่าประกายโชค',
    mirror: 'ผู้ถอดรหัสกระจก',
    alchemist: 'นักแปรธาตุสนธยา',
  };
  const {
    archetypeKey,
    hasRepeats,
    signature,
    firstPick,
    latestPick,
    totalRounds,
    uniqueCount,
    evenPct,
    oddPct,
    highCount,
    lowCount,
    doublesCount,
  } = stats;

  let behaviorMark;
  if (hasRepeats) {
    behaviorMark = `ผู้รักษาเลข ${signature.num}`;
  } else if (totalRounds > 1) {
    behaviorMark = `นักเปลี่ยนเลข ${uniqueCount}/${totalRounds} งวด`;
  } else {
    behaviorMark = `ผู้เริ่มจารึก ${latestPick}`;
  }

  let patternMark;
  if (evenPct >= 60) patternMark = `เลือกเลขคู่ ${evenPct}%`;
  else if (oddPct >= 60) patternMark = `เลือกเลขคี่ ${oddPct}%`;
  else if (highCount > lowCount) patternMark = `เลือกเลข 50–99 ${highCount} งวด`;
  else if (lowCount > highCount) patternMark = `เลือกเลข 00–49 ${lowCount} งวด`;
  else if (doublesCount > 0) patternMark = `พบเลขเบิ้ล ${doublesCount} ครั้ง`;
  else patternMark = `เลขคู่ ${evenPct}% · เลขคี่ ${oddPct}%`;

  // The personal behavior marks are based on the player's own selection trail.
  // Employee identity is displayed separately in the leaderboard.
  return `${roleByArchetype[archetypeKey] || 'จอมเวท'} • ${behaviorMark} • ${patternMark}`;
}

function selectTopAwardWinners(candidates, { compare, tieKey, metric }) {
  const sorted = [...candidates].sort(
    (a, b) => compare(a, b) || a.emp.id.localeCompare(b.emp.id)
  );

  let previousKey = null;
  let currentRank = 0;

  return sorted.map((player, index) => {
    const currentKey = tieKey(player);
    if (index === 0 || currentKey !== previousKey) {
      currentRank += 1;
    }
    previousKey = currentKey;

    return {
      code: player.emp.id,
      metric: metric(player),
      rank: currentRank,
    };
  });
}

export function buildLeaderboardData(selections = {}, archives = [], drawResults = []) {
  const rounds = buildRoundsFromFirebase(selections, archives, drawResults);
  const participants = listParticipantsWithHistory(rounds);
  const profiles = participants
    .map((p) => computeOracleProfile(p.code, rounds))
    .filter(Boolean);

  const hasDrawResults = profiles.some((p) => p.hasDrawResults);

  const scored = profiles.map((p) => {
    const nearMissScore = p.nearCount * 10 + p.swappedCount * 8 + p.oneDigitCount * 3;
    const luckPoints =
      p.exactCount * 35 +
      p.nearCount * 14 +
      p.swappedCount * 12 +
      p.oneDigitCount * 4 +
      p.totalRounds * 3 +
      p.maxStreak * 2;
    return {
      ...p,
      nearMissScore,
      luckPoints,
    };
  });

  const rankings = [...scored].sort(
    (a, b) =>
      b.luckPoints - a.luckPoints ||
      b.exactCount - a.exactCount ||
      b.nearCount - a.nearCount ||
      b.totalRounds - a.totalRounds ||
      a.emp.id.localeCompare(b.emp.id)
  );

  const topPrecision = selectTopAwardWinners(
    scored.filter((p) => p.exactCount > 0 || p.nearCount > 0 || p.swappedCount > 0 || p.oneDigitCount > 0),
    {
      compare: (a, b) =>
        b.exactCount - a.exactCount ||
        b.nearCount - a.nearCount ||
        b.swappedCount - a.swappedCount ||
        b.oneDigitCount - a.oneDigitCount,
      tieKey: (p) => [p.exactCount, p.nearCount, p.swappedCount, p.oneDigitCount].join(':'),
      metric: (p) => `ตรงเป๊ะ ${p.exactCount} • เฉียด ${p.nearCount} • สลับหลัก ${p.swappedCount} • ถูก 1 หลัก ${p.oneDigitCount}`,
    }
  );

  const topHeartbreak = selectTopAwardWinners(
    scored.filter((p) => p.nearMissScore > 0),
    {
      compare: (a, b) =>
        Number(a.exactCount > 0) - Number(b.exactCount > 0) ||
        b.nearMissScore - a.nearMissScore ||
        b.nearCount - a.nearCount ||
        b.swappedCount - a.swappedCount,
      tieKey: (p) => [
        p.exactCount > 0 ? 1 : 0,
        p.nearMissScore,
        p.nearCount,
        p.swappedCount,
        p.oneDigitCount,
      ].join(':'),
      metric: (p) => `เฉียด ${p.nearCount} • สลับหลัก ${p.swappedCount} • ถูก 1 หลัก ${p.oneDigitCount} รอบ`,
    }
  );

  const topStreak = selectTopAwardWinners(scored, {
    compare: (a, b) => b.maxStreak - a.maxStreak,
    tieKey: (p) => String(p.maxStreak),
    metric: (p) => `${p.maxStreak} งวดติด (${p.totalRounds} งวด)`,
  });

  const topLoyal = selectTopAwardWinners(
    scored.filter((p) => p.hasRepeats),
    {
      compare: (a, b) => b.signature.count - a.signature.count,
      tieKey: (p) => String(p.signature.count),
      metric: (p) => `เลขเดิม ${p.signature.num} • เลือกซ้ำ ${p.signature.count} รอบ`,
    }
  );

  const topExplorer = selectTopAwardWinners(scored, {
    compare: (a, b) =>
      b.uniqueCount - a.uniqueCount ||
      b.uniqueRatio - a.uniqueRatio,
    tieKey: (p) => `${p.uniqueCount}:${p.uniqueRatio}`,
    metric: (p) => `เปลี่ยนเลข ${p.uniqueCount} แบบ (${p.uniqueRatio}% ของงวด)`,
  });

  const topFastest = selectTopAwardWinners(scored, {
    compare: (a, b) => Math.round(a.avgHour * 60) - Math.round(b.avgHour * 60) || b.totalRounds - a.totalRounds,
    tieKey: (p) => `${Math.round(p.avgHour * 60)}:${p.totalRounds}`,
    metric: (p) => `ร่วม ${p.totalRounds} ครั้ง • เฉลี่ย ${p.avgTimeLabel} • เร็วสุด ${p.fastestTimeLabel}`,
  });

  const awards = [
    {
      id: 'heartbreak',
      icon: '💔',
      title: 'ใกล้ผลรางวัลที่สุด',
      subtitle: 'ได้จากเลขที่เฉียด กลับหลัก หรือมีตัวเลขตรงตำแหน่ง 1 หลัก',
      winners: topHeartbreak,
      emptyNote: hasDrawResults ? 'ยังไม่มีเลขเฉียด สลับหลัก หรือถูก 1 หลักในผลที่บันทึก' : 'รอเชื่อมผลรางวัลที่ประกาศแล้ว',
    },
    {
      id: 'precision',
      icon: '🎯',
      title: 'แม่นยำที่สุด',
      subtitle: 'เรียงจากตรงเป๊ะ เฉียด สลับหลัก และถูก 1 หลัก',
      winners: topPrecision,
      emptyNote: hasDrawResults ? 'ยังไม่มีเลขตรงเป๊ะหรือใกล้เคียงในผลที่บันทึก' : 'รอเชื่อมผลรางวัลที่ประกาศแล้ว',
    },
    {
      id: 'streak',
      icon: '🔥',
      title: 'ร่วมต่อเนื่องที่สุด',
      subtitle: 'เลือกเลขติดต่อกันหลายงวดโดยไม่ขาดช่วง',
      winners: topStreak,
      emptyNote: 'ยังไม่มีข้อมูล',
    },
    {
      id: 'loyal',
      icon: '🗿',
      title: 'ไม่ท้อกับเลขเดิมมากที่สุด',
      subtitle: 'กลับมาเลือกเลขเดิมซ้ำบ่อยที่สุด',
      winners: topLoyal,
      emptyNote: 'ยังไม่มีข้อมูลการเลือกเลขซ้ำ',
    },
    {
      id: 'explorer',
      icon: '🌌',
      title: 'เปลี่ยนเลขหลากหลายที่สุด',
      subtitle: 'มีจำนวนเลขที่เลือกไม่ซ้ำกันมากที่สุด',
      winners: topExplorer,
      emptyNote: 'ยังไม่มีข้อมูล',
    },
    {
      id: 'clutch',
      icon: '🌙',
      title: 'คนไวสุด',
      subtitle: 'เฉลี่ยจากทุกงวดที่เข้าร่วม • เวลาเท่ากันให้คนที่ร่วมมากกว่ามาก่อน',
      winners: topFastest,
      emptyNote: 'ยังไม่มีข้อมูล',
    },
  ];

  return {
    totalParticipants: rankings.length,
    totalRounds: rounds.length,
    hasDrawResults,
    awards,
    rankings,
  };
}
