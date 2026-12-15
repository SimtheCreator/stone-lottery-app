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

  // Match every archive/result pair globally by closest date. A greedy
  // round-by-round scan can let an earlier archive consume a result that
  // belongs much more closely to a later archive (e.g. Oct 28 stealing Nov 1).
  const availableResults = [...drawResults]
    .filter((r) => r?.drawDate && /^\d{2}$/.test(String(r.twoDigit || '')))
    .map((r, resultIndex) => ({
      ...r,
      resultIndex,
      drawMs: new Date(`${r.drawDate}T16:00:00+07:00`).getTime(),
    }));

  const candidatePairs = [];
  rounds.forEach((round, roundIndex) => {
    if (round.isCurrent || !round.createdAtMs) return;
    availableResults.forEach((result) => {
      const distanceMs = Math.abs(result.drawMs - round.createdAtMs);
      if (distanceMs <= 14 * 24 * 60 * 60 * 1000) {
        candidatePairs.push({
          roundIndex,
          resultIndex: result.resultIndex,
          distanceMs,
          archiveAfterDraw: round.createdAtMs >= result.drawMs,
          result,
        });
      }
    });
  });

  candidatePairs.sort((a, b) =>
    a.distanceMs - b.distanceMs ||
    Number(b.archiveAfterDraw) - Number(a.archiveAfterDraw) ||
    a.roundIndex - b.roundIndex ||
    a.resultIndex - b.resultIndex
  );

  const matchedResultsByRound = new Map();
  const usedResultIndexes = new Set();
  candidatePairs.forEach((pair) => {
    if (matchedResultsByRound.has(pair.roundIndex) || usedResultIndexes.has(pair.resultIndex)) return;
    matchedResultsByRound.set(pair.roundIndex, pair.result);
    usedResultIndexes.add(pair.resultIndex);
  });

  return rounds.map((round, roundIndex) => {
    const matchedResult = matchedResultsByRound.get(roundIndex);
    const timeMeta = formatThaiTime(round.createdAtMs);
    return {
      ...round,
      dateLabel: round.isCurrent
        ? 'งวดปัจจุบัน (กำลังเปิด)'
        : matchedResult?.drawDate || timeMeta.date,
      winning: matchedResult ? String(matchedResult.twoDigit).padStart(2, '0') : null,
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
  if (stats.participationPct >= 60 || stats.maxStreak >= 3) {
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
    maxStreak,
    ritual,
    avgTimeLabel,
    signature,
    hasRepeats,
    repeatNumbers,
    uniqueCount,
    uniqueRatio,
    evenPct,
    oddPct,
    doublesCount,
    doublesList,
    lowCount,
    highCount,
    minPick,
    maxPick,
    spread,
    favoriteLastDigit,
    favoriteLastDigitCount,
    firstPick,
    latestPick,
    hasDrawResults,
    exactCount,
    nearCount,
    swappedCount,
    oneDigitCount,
    archetypeKey,
  } = stats;

  const fullTrail = history.map((item) => item.pick);
  const recentTrail = fullTrail.slice(-6).join(' → ');
  const historyFingerprint = fullTrail.join('-');

  const numberObservation = hasRepeats
    ? `คุณกลับมาหาเลข ${signature.num} บ่อยที่สุด ${signature.count} จาก ${totalRounds} งวด${repeatNumbers.length > 1 ? ` และยังมีเลขที่วนกลับมาอีก ${repeatNumbers.slice(1, 3).map((item) => item.num).join(', ')}` : ''}.`
    : totalRounds === 1
      ? `ร่องรอยเริ่มต้นของคุณคือเลข ${latestPick}; ตอนนี้ยังมีข้อมูลเพียงหนึ่งงวด จึงยังไม่ควรสรุปว่าเป็นเลขประจำตัว.`
      : `คุณเปลี่ยนเลขทุกงวด รวม ${uniqueCount} เลขไม่ซ้ำ เส้นทางล่าสุดคือ ${recentTrail}.`;

  let parityObservation;
  if (evenPct >= 60) {
    parityObservation = `จากบันทึก ${evenPct}% เป็นเลขคู่ จึงเห็นแนวโน้มการเลือกเลขคู่มากกว่าเลขคี่.`;
  } else if (oddPct >= 60) {
    parityObservation = `จากบันทึก ${oddPct}% เป็นเลขคี่ จึงเห็นแนวโน้มการเลือกเลขคี่มากกว่าเลขคู่.`;
  } else {
    parityObservation = `การเลือกเลขคู่ ${evenPct}% และเลขคี่ ${oddPct}% ใกล้เคียงกัน เป็นรูปแบบที่ค่อนข้างสมดุล.`;
  }

  let rangeObservation;
  if (highCount > lowCount) {
    rangeObservation = `คุณเลือกช่วงเลขสูง 50–99 จำนวน ${highCount} งวด เทียบกับช่วง 00–49 จำนวน ${lowCount} งวด.`;
  } else if (lowCount > highCount) {
    rangeObservation = `คุณเลือกช่วงเลขต้นกระดาน 00–49 จำนวน ${lowCount} งวด มากกว่าช่วง 50–99 ที่มี ${highCount} งวด.`;
  } else {
    rangeObservation = `คุณกระจายการเลือกเท่ากันระหว่างช่วง 00–49 และ 50–99 (${lowCount} ต่อ ${highCount} งวด).`;
  }

  const specialObservation = doublesCount > 0
    ? `มีเลขเบิ้ลในประวัติ ${doublesCount} ครั้ง ได้แก่ ${doublesList.slice(0, 4).join(', ')}.`
    : favoriteLastDigitCount > 1
      ? `เลขหลักหน่วยที่พบซ้ำบ่อยที่สุดคือ ${favoriteLastDigit} จำนวน ${favoriteLastDigitCount} ครั้ง.`
      : `เลขหลักหน่วยที่พบมากที่สุดคือ ${favoriteLastDigit} แต่ยังไม่เกิดการวนซ้ำเด่นชัด.`;

  const rhythmObservation = totalRounds > 1
    ? `คุณเข้าร่วม ${totalRounds} จาก ${totalDrawsInYear} งวด (${participationPct}%) มีช่วงต่อเนื่องสูงสุด ${maxStreak} งวด และเวลาเลือกเฉลี่ย ${avgTimeLabel}.`
    : `คุณลงบันทึกในเวลา ${avgTimeLabel} (${ritual.label}); ต้องมีข้อมูลเพิ่มจึงจะเห็นจังหวะประจำได้ชัดขึ้น.`;

  const resultObservation = hasDrawResults
    ? `เมื่อเทียบกับผลที่บันทึกไว้: ตรงเป๊ะ ${exactCount} ครั้ง, เฉียด ${nearCount} ครั้ง, สลับหลัก ${swappedCount} ครั้ง และถูก 1 หลัก ${oneDigitCount} ครั้ง.`
    : 'ยังไม่มีผลรางวัลที่เชื่อมกับรอบเหล่านี้ จึงไม่นำความแม่นยำมาเป็นข้อสรุป.';

  // This is an entertainment reading of in-game choices, not a judgment of real personality.
  const prophecyText = [
    `ลายเซ็นของจอมเวท ${emp.id} บันทึกไว้ทั้งหมด ${totalRounds} งวด: ${historyFingerprint}.`,
    numberObservation,
    parityObservation,
    rangeObservation,
    specialObservation,
    rhythmObservation,
    resultObservation,
    `ตราประจำร่องรอยของคุณคือ ${emp.id}; คำอ่านนี้อ้างอิงเฉพาะประวัติการเลือกเลขในกิจกรรม.`,
  ].join(' ');

  // A repeatable number is generated from the participant's own selection trail.
  const seed = hashCodeStr(`${emp.id}-${historyFingerprint}`);
  const tensFromPattern = highCount >= lowCount
    ? String(5 + (seed % 5))
    : String(seed % 5);
  const luckyNumber2570 = `${tensFromPattern}${favoriteLastDigit}`;

  const focusForecastByArchetype = {
    sovereign: `ฤดูกาลถัดไป ลองสังเกตว่าเลขคู่บุญ ${signature.num} จะยังเป็นเลขที่คุณย้อนกลับไปหา หรือจะมีเลขใหม่เข้ามาแทนที่`,
    seeker: `เส้นทางของคุณเปลี่ยนจาก ${firstPick} มาถึง ${latestPick}; ฤดูกาลหน้าอาจเป็นพื้นที่ให้ทดลองช่วงเลขที่ยังไม่เคยสำรวจ`,
    timekeeper: `สถิติการเข้าร่วม ${participationPct}% และช่วงต่อเนื่อง ${maxStreak} งวด คือจังหวะเด่นที่ควรจับตาในฤดูกาลหน้า`,
    striker: `คุณมีสถิติผลที่ตรงหรือเฉียดรวม ${exactCount + nearCount + swappedCount} ครั้ง; ฤดูกาลหน้าให้ติดตามว่าแนวโน้มนี้จะเปลี่ยนไปอย่างไร`,
    mirror: `เลขเบิ้ล ${doublesList[0] || latestPick} เป็นร่องรอยที่โดดเด่น; ลองดูว่าฤดูกาลหน้าคุณจะยังเลือกเลขที่มีรูปแบบสมมาตรหรือไม่`,
    alchemist: `เวลาเลือกเฉลี่ย ${avgTimeLabel} เป็นเอกลักษณ์ของบันทึกนี้; รอบหน้าอาจลองเปลี่ยนจังหวะแล้วเทียบผลกับรูปแบบเดิม`,
  };

  const timeAdviceMap = {
    morning: 'มนตรารุ่งอรุณชวนให้คุณเริ่มพิธีด้วยความสดใส',
    noon: 'มนตราเที่ยงวันชวนให้คุณหยุดฟังสัญญาณก่อนเลือกศิลา',
    afternoon: 'มนตรายามบ่ายชวนให้คุณเปิดพื้นที่กับตัวเลือกใหม่',
    evening: 'มนตราสนธยาชวนให้คุณเก็บจังหวะสุดท้ายไว้อย่างสงบนิ่ง',
  };

  const parityForecast = evenPct >= 60
    ? `ลายเซ็นเลขคู่ ${evenPct}% คือธีมประจำตัวเลขของคุณ`
    : oddPct >= 60
      ? `ลายเซ็นเลขคี่ ${oddPct}% คือธีมประจำตัวเลขของคุณ`
      : `สมดุลเลขคู่ ${evenPct}% และเลขคี่ ${oddPct}% คือธีมประจำตัวเลขของคุณ`;

  const forecastText = [
    focusForecastByArchetype[archetypeKey],
    timeAdviceMap[ritual.key],
    parityForecast,
    `เลขเสริมชะตาเชิงสัญลักษณ์ของคุณคือ ${luckyNumber2570}; สร้างจากเลขหลักหน่วย ${favoriteLastDigit} และประวัติ ${recentTrail}.`,
    `คำทำนายฉบับนี้ผูกกับรหัสจารึก ${emp.id} และรูปแบบการเลือกเลขของคุณเท่านั้น ใช้เพื่อความบันเทิง ไม่ใช่การทำนายอนาคตจริง.`,
  ].join(' ');

  const auraAspect = hasRepeats
    ? `ศิลาจำหลักเลขคู่บุญ ${signature.num} • ${ritual.label}`
    : `เส้นทางเลขไม่ซ้ำ ${uniqueCount}/${totalRounds} • เลขหลักหน่วยเด่น ${favoriteLastDigit}`;

  return {
    prophecyText,
    forecastText,
    luckyNumber2570,
    auraAspect,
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
  const totalDrawsInYear = Math.max(rounds.length, totalRounds);
  const participationPct = Math.round((totalRounds / totalDrawsInYear) * 100);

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
  const consistencyScore = Math.min(
    100,
    Math.round(participationPct * 0.65 + (maxStreak / Math.max(1, totalDrawsInYear)) * 35)
  );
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
