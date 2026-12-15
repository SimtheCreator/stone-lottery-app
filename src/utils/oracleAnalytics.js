import { normalizeParticipantCode } from '../participantRoster';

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
  if (pick[1] === winning[1]) return 'tail';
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

  const availableResults = [...drawResults]
    .filter((r) => r?.drawDate && /^\d{2}$/.test(String(r.twoDigit || '')))
    .map((r) => ({
      ...r,
      drawMs: new Date(`${r.drawDate}T16:00:00+07:00`).getTime(),
      used: false,
    }));

  return rounds.map((round) => {
    let matchedResult = null;
    if (availableResults.length > 0 && !round.isCurrent) {
      let bestDist = Infinity;
      let bestIdx = -1;
      availableResults.forEach((res, idx) => {
        if (res.used) return;
        const dist = Math.abs(res.drawMs - round.createdAtMs);
        if (dist <= 14 * 24 * 60 * 60 * 1000 && dist < bestDist) {
          bestDist = dist;
          bestIdx = idx;
        }
      });
      if (bestIdx !== -1) {
        availableResults[bestIdx].used = true;
        matchedResult = availableResults[bestIdx];
      }
    }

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
    archetypeKey,
  } = stats;

  const pickedListPreview = history.slice(-4).map((h) => h.pick).join(', ');

  // 1. Opening tailored to repeat vs non-repeat reality
  let opening;
  if (hasRepeats) {
    const repeatSummary = repeatNumbers
      .slice(0, 2)
      .map((r) => `"${r.num}" (${r.count} งวด)`)
      .join(' และ ');
    opening = `ตลอด ${totalRounds} งวดที่คุณร่วมพิธี ศิลาจารึกจับสัญญาณความมั่นคงได้อย่างชัดเจน เพราะคุณปักใจเลือกเลขซ้ำอย่าง ${repeatSummary} สะท้อนตัวตนของคนที่มีหลักยึดในใจ ไม่เปลี่ยนทิศตามกระแสได้ง่ายๆ`;
  } else if (totalRounds === 1) {
    opening = `แม้ในบันทึกปีนี้คุณจะเพิ่งประทับเลข "${latestPick}" ไว้เป็นก้าวแรก (${totalRounds} งวด) แต่ร่องรอยตัวเลขเพียงหนึ่งเดียวนี้ก็เพียงพอให้ศิลาอ่านจังหวะพลังงานเฉพาะตัวของคุณได้แล้ว`;
  } else {
    opening = `ตลอด ${totalRounds} งวดที่ผ่านมา คุณไม่เคยเลือกเลขซ้ำกันเลยแม้แต่ครั้งเดียว (ใช้เลขต่างกันครบ ${uniqueCount} ตัว ตั้งแต่ ${minPick} ถึง ${maxPick} เช่น ${pickedListPreview}) บ่งบอกนิสัยคนช่างสังเกต ชอบเปิดรับสัญญาณใหม่ๆ และไม่ยอมติดกรอบเดิม`;
  }

  // 2. Number pattern & personality trait from parity, range, doubles, and favorite tail digit
  const patternBits = [];
  if (evenPct >= 67) {
    patternBits.push(
      `คุณเทใจให้เลขคู่ถึง ${evenPct}% เผยบุคลิกรักความสมดุล คิดเป็นระบบ และชอบความลงตัวในทุกงาน`
    );
  } else if (oddPct >= 67) {
    patternBits.push(
      `คุณเอนเอียงไปทางเลขคี่ถึง ${oddPct}% สะท้อนสัญชาตญาณไว กล้าตัดสินใจฉับพลัน และมักเชื่อความรู้สึกแรกก่อนใคร`
    );
  } else {
    patternBits.push(
      `สัดส่วนเลขคู่ (${evenPct}%) และเลขคี่ (${oddPct}%) ของคุณสมดุลกันอย่างน่าทึ่ง แสดงถึงคนปรับตัวเก่ง ใช้ทั้งเหตุผลและลางสังหรณ์ควบคู่กัน`
    );
  }

  if (highCount > lowCount * 1.5 && highCount >= 2) {
    patternBits.push(`อีกทั้งชอบพุ่งเป้าไปช่วงเลขสูง (50–99 ถึง ${highCount} งวด) แบบคนใจถึงและมองเป้าหมายใหญ่`);
  } else if (lowCount > highCount * 1.5 && lowCount >= 2) {
    patternBits.push(`มักวางหลักในช่วงเลขต้นกระดาน (00–49 ถึง ${lowCount} งวด) แบบคนที่เริ่มจากฐานมั่นคงก่อนขยายผล`);
  } else if (spread >= 55 && totalRounds >= 3) {
    patternBits.push(`ระยะสวิงตัวเลขกว้างถึง ${spread} แต้ม (${minPick}–${maxPick}) แปลว่าอ่านเกมรอบกระดานตลอด`);
  }

  if (doublesCount >= 1) {
    patternBits.push(
      `แถมยังมีจังหวะดึงดูดเลขเบิ้ล (${doublesList.slice(0, 3).join(', ')}) ที่บ่งบอกมุมรักความสมบูรณ์แบบและสายตาที่จับแพตเทิร์นเก่ง`
    );
  } else if (favoriteLastDigitCount >= 2) {
    patternBits.push(
      `โดยมีเลขลงท้าย "${favoriteLastDigit}" โผล่มาในบันทึกถึง ${favoriteLastDigitCount} ครั้ง ราวกับเป็นรหัสลับประจำตัวที่มือของคุณกดหาโดยไม่รู้ตัว`
    );
  }

  // 3. Timing & consistency fingerprint
  const timingDesc =
    totalRounds >= 2
      ? `จังหวะประจำของคุณคือการเข้ามาลงเลขเฉลี่ยเวลา ${avgTimeLabel} (${ritual.label}) พร้อมสถิติความต่อเนื่องสูงสุด ${maxStreak} งวดติด (${participationPct}% ของ ${totalDrawsInYear} งวด)`
      : `คุณเลือกประทับเลขในช่วงเวลา ${avgTimeLabel} (${ritual.label})`;

  let luckNote = '';
  if (hasDrawResults && (exactCount > 0 || nearCount > 0 || swappedCount > 0)) {
    luckNote = ` และยังมีโมเมนต์ใจเต้นแรง (ตรงเป๊ะ ${exactCount} • เฉียด ${nearCount} • สลับหลัก ${swappedCount}) ที่ยืนยันว่าลางสังหรณ์ของคุณไม่ใช่เรื่องบังเอิญ`;
  }

  const prophecyText = `${opening} ${patternBits.join(' ')} ${timingDesc}${luckNote}`;

  // 4. Personalized 2570 Lucky Number & Forecast (unique per employee's numbers + habits)
  const seed = hashCodeStr(`${emp.id}-${history.map((h) => h.pick).join('')}`);
  const tensFromPattern = highCount >= lowCount
    ? String(5 + (seed % 5))
    : String(seed % 5);
  const luckyNumber2570 = `${tensFromPattern}${favoriteLastDigit}`;

  const timeAdviceMap = {
    morning: 'การลงมือเคลียร์งานสำคัญหรือเปิดโปรเจกต์ใหม่ตั้งแต่ช่วงเช้าตรู่ จะดึงดูดจังหวะทองได้แรงที่สุด',
    noon: 'บทสนทนาหรือไอเดียที่ได้ช่วงพักเที่ยงถึงบ่ายต้น จะกลายเป็นจุดเปลี่ยนสำคัญของงานและโชคลาภ',
    afternoon: 'จังหวะบ่ายคล้อยที่คนอื่นเริ่มล้า คือช่วงที่คุณจะมองเห็นโอกาสที่คนส่วนใหญ่พลาดไป',
    evening: 'ยิ่งเข้าใกล้เดดไลน์หรือช่วงโค้งสุดท้ายของเดือน ไหวพริบในการแก้เกมของคุณจะยิ่งเฉียบคมเป็นพิเศษ',
  };

  const focusForecastByArchetype = {
    sovereign: `ความหนักแน่นที่เคยฝากไว้กับเลข ${signature.num} จะส่งพลังให้โปรเจกต์ระยะยาวในปี 2570 ออกดอกผลเป็นรูปธรรม`,
    seeker: `ความกล้าลองสิ่งใหม่ที่ไม่ซ้ำรอยเดิม (จาก ${firstPick} สู่ ${latestPick}) จะเปิดประตูสู่โอกาสและคอนเนกชันนอกกรอบในปี 2570`,
    timekeeper: `วินัยความสม่ำเสมอระดับ ${maxStreak} งวดติด จะแปรเปลี่ยนเป็นความไว้วางใจระดับสูงและผลตอบแทนที่มั่นคงตลอดปี 2570`,
    striker: `สัญชาตญาณที่เฉียบคมจนเข้าเป้ามาแล้วในปีก่อน จะหนุนให้คุณตัดสินใจเรื่องใหญ่ในปี 2570 ได้แม่นยำกว่าใคร`,
    mirror: `สายตาที่มองเห็นสมมาตรอย่างเลข ${doublesList[0] || latestPick} จะช่วยให้คุณเชื่อมโยงทีมและพาร์ทเนอร์จนเกิดความสำเร็จแบบทวีคูณในปี 2570`,
    alchemist: `ศิลปะการรอจังหวะที่ใช่ก่อนลงมือ จะทำให้คุณพลิกสถานการณ์ยากๆ ในปี 2570 ให้กลายเป็นผลงานเด่นประจำทีม`,
  };

  const parityForecast =
    evenPct >= 60
      ? 'ความนิ่งและการวางแผนเป็นขั้นเป็นตอนจะช่วยรักษาสมดุลทั้งงานและการเงิน'
      : oddPct >= 60
        ? 'ความกล้าตัดสินใจเร็วเมื่อเห็นโอกาสจะพาคุณแซงโค้งคว้าข่าวดีก่อนใคร'
        : 'ความยืดหยุ่นระหว่างแผนหลักกับแผนสำรองจะทำให้คุณรับมือได้ทุกสถานการณ์';

  const forecastText = `${focusForecastByArchetype[archetypeKey]} ${timeAdviceMap[ritual.key]} ${parityForecast} — เลขเสริมพลังงานประจำปี 2570 ของคุณคือ "${luckyNumber2570}" (ต่อยอดจากรหัสลงท้ายเลข ${favoriteLastDigit} ในบันทึกของคุณเอง)`;

  const auraAspect = hasRepeats
    ? `ศิลาจำหลักเลขคู่บุญ ${signature.num} • ${ritual.label}`
    : `สายเปลี่ยนเลขทุกงวด (${uniqueCount}/${totalRounds}) • รหัสท้าย ${favoriteLastDigit}`;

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
  const avgHour = totalRounds ? totalHours / totalRounds : 12;
  const avgTimeLabel = formatAvgHourLabel(avgHour);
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
  const tailCount = history.filter((h) => h.result === 'tail').length;

  const priority = { exact: 4, near: 3, swapped: 2, tail: 1, miss: 0, pending: 0 };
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
    ? exactCount * 22 + nearCount * 10 + swappedCount * 8 + tailCount * 3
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
    tailCount,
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

  return {
    ...baseStats,
    archetypeKey,
    archetype,
    prophecyText: personalized.prophecyText,
    forecastText: personalized.forecastText,
    luckyNumber2570: personalized.luckyNumber2570,
    auraAspect: personalized.auraAspect,
  };
}


const LEADERBOARD_ALIAS_ROOTS = {
  sovereign: [
    'ผู้พิทักษ์ศิลาคู่บุญ', 'ผู้คุ้มครองเลขศิลา', 'ผู้ครองบัลลังก์ศิลา', 'ผู้รักษาพันธะตัวเลข',
    'ผู้เฝ้าหอคอยแห่งเลข', 'ผู้จารึกคำสัตย์ศิลา', 'ผู้ถือกุญแจแห่งโชค', 'ผู้พิทักษ์รหัสนิรันดร์',
  ],
  seeker: [
    'นักพเนจรแห่งดวงดาว', 'นักสำรวจเส้นทางเลข', 'ผู้ตามหาแสงนำทาง', 'ผู้ค้นพบประตูดารา',
    'นักเดินทางข้ามวงเวท', 'ผู้เปิดแผนที่จักรวาล', 'ผู้ตามรอยประกายฟ้า', 'ผู้บุกเบิกทางช้างเผือก',
  ],
  timekeeper: [
    'ผู้คุมจังหวะแห่งกาล', 'ผู้เฝ้าประตูเวลา', 'ผู้จารึกวงรอบเวลา', 'ผู้ถักทอจังหวะดารา',
    'ผู้รักษาเข็มทิศเวลา', 'ผู้เดินทางแห่งนาฬิกาทอง', 'ผู้คุมประตูรอบพิธี', 'ผู้ผนึกวินาทีทอง',
  ],
  striker: [
    'ผู้จุดประกายโชคชะตา', 'นักล่าประกายดารา', 'ผู้ปลุกพลังแห่งศิลา', 'ผู้ชี้เป้าแห่งจักรวาล',
    'ผู้ยิงแสงสู่เลขนำโชค', 'ผู้ครองเปลวเพลิงดารา', 'ผู้พิชิตวงแหวนทอง', 'ผู้ปลุกดาวแห่งชัยชนะ',
  ],
  mirror: [
    'ผู้สะท้อนชะตาคู่ขนาน', 'ผู้ถอดรหัสเงาสะท้อน', 'ผู้มองเห็นกระจกดารา', 'ผู้ทอสมมาตรแห่งเลข',
    'ผู้ครองกระจกแห่งมนตรา', 'ผู้เรียงรอยเงาจันทร์', 'ผู้ค้นพบเงาแห่งโชค', 'ผู้ผนึกกระจกคู่บุญ',
  ],
  alchemist: [
    'นักแปรธาตุแห่งสนธยา', 'ผู้พลิกผันพลังรัตติกาล', 'นักเล่นแร่แปรเลข', 'ผู้ปรุงมนตราแห่งเวลา',
    'ผู้แปรเปลี่ยนแสงจันทร์', 'ผู้หลอมรวมประกายดาว', 'ผู้เปลี่ยนหมอกเป็นทอง', 'ผู้ปลุกแสงสุดท้าย',
  ],
};

const LEADERBOARD_ALIAS_AURAS = [
  'ดาวเหนือ', 'จันทรา', 'สุริยัน', 'รุ่งอรุณ', 'รัตติกาล', 'หมอกเงิน', 'วงแหวนทอง', 'ดาวหาง',
  'สายลม', 'เปลวเพลิง', 'คลื่นอาคม', 'ประตูมิติ', 'อุกกาบาต', 'นภาไพศาล', 'ห้วงเวลา', 'แสงสนธยา',
];

function addUniqueLeaderboardAliases(rankings) {
  const usedTitles = new Set();
  const titleByCode = new Map();

  [...rankings]
    .sort((a, b) => a.emp.id.localeCompare(b.emp.id))
    .forEach((player) => {
      const roots = LEADERBOARD_ALIAS_ROOTS[player.archetypeKey] || ['จอมเวทผู้ครองศิลา'];
      const combinations = roots.length * LEADERBOARD_ALIAS_AURAS.length;
      const start = hashCodeStr(player.emp.id) % combinations;
      let selectedTitle = '';

      for (let offset = 0; offset < combinations; offset += 1) {
        const variantIndex = (start + offset) % combinations;
        const root = roots[variantIndex % roots.length];
        const aura = LEADERBOARD_ALIAS_AURAS[Math.floor(variantIndex / roots.length)];
        const candidate = `${root}แห่ง${aura}`;

        if (!usedTitles.has(candidate)) {
          selectedTitle = candidate;
          break;
        }
      }

      if (!selectedTitle) {
        selectedTitle = `${roots[0]}แห่งรหัสอาคม ${player.emp.id}`;
      }

      usedTitles.add(selectedTitle);
      titleByCode.set(player.emp.id, selectedTitle);
    });

  return rankings.map((player) => ({
    ...player,
    leaderboardTitle: titleByCode.get(player.emp.id),
  }));
}

function selectTopAwardWinners(candidates, { compare, tieKey, metric }) {
  const sorted = [...candidates].sort(
    (a, b) => compare(a, b) || a.emp.id.localeCompare(b.emp.id)
  );
  if (sorted.length === 0) return [];

  const cutoff = sorted[Math.min(2, sorted.length - 1)];
  const cutoffKey = tieKey(cutoff);
  const selected = sorted.filter(
    (player, index) => index < 3 || tieKey(player) === cutoffKey
  );

  let previousKey = null;
  let currentRank = 0;

  return selected.map((player, index) => {
    const currentKey = tieKey(player);
    if (index === 0 || currentKey !== previousKey) {
      currentRank = index + 1;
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
    const nearMissScore = p.nearCount * 10 + p.swappedCount * 8 + p.tailCount * 3;
    const luckPoints =
      p.exactCount * 35 +
      p.nearCount * 14 +
      p.swappedCount * 12 +
      p.tailCount * 4 +
      p.totalRounds * 3 +
      p.maxStreak * 2;
    return {
      ...p,
      nearMissScore,
      luckPoints,
    };
  });

  const sortedRankings = [...scored].sort(
    (a, b) =>
      b.luckPoints - a.luckPoints ||
      b.exactCount - a.exactCount ||
      b.nearCount - a.nearCount ||
      b.totalRounds - a.totalRounds ||
      a.emp.id.localeCompare(b.emp.id)
  );
  const rankings = addUniqueLeaderboardAliases(sortedRankings);

  const topPrecision = selectTopAwardWinners(
    scored.filter((p) => p.exactCount > 0 || p.nearCount > 0 || p.swappedCount > 0),
    {
      compare: (a, b) =>
        b.exactCount - a.exactCount ||
        b.nearCount - a.nearCount ||
        b.swappedCount - a.swappedCount ||
        b.totalRounds - a.totalRounds,
      tieKey: (p) => [p.exactCount, p.nearCount, p.swappedCount].join(':'),
      metric: (p) => `ตรงเป๊ะ ${p.exactCount} • เฉียด ${p.nearCount}`,
    }
  );

  const topHeartbreak = selectTopAwardWinners(
    scored.filter((p) => p.nearMissScore > 0),
    {
      compare: (a, b) =>
        Number(a.exactCount > 0) - Number(b.exactCount > 0) ||
        b.nearMissScore - a.nearMissScore ||
        b.nearCount - a.nearCount ||
        b.swappedCount - a.swappedCount ||
        b.totalRounds - a.totalRounds,
      tieKey: (p) => [
        p.exactCount > 0 ? 1 : 0,
        p.nearMissScore,
        p.nearCount,
        p.swappedCount,
      ].join(':'),
      metric: (p) => `เฉียด ${p.nearCount} • สลับหลัก ${p.swappedCount} • ท้าย ${p.tailCount}`,
    }
  );

  const topStreak = selectTopAwardWinners(scored, {
    compare: (a, b) => b.maxStreak - a.maxStreak || b.totalRounds - a.totalRounds,
    tieKey: (p) => String(p.maxStreak),
    metric: (p) => `${p.maxStreak} งวดติด (${p.totalRounds} งวด)`,
  });

  const topLoyal = selectTopAwardWinners(
    scored.filter((p) => p.hasRepeats),
    {
      compare: (a, b) =>
        b.signature.count - a.signature.count ||
        b.totalRounds - a.totalRounds,
      tieKey: (p) => String(p.signature.count),
      metric: (p) => `เลข ${p.signature.num} (${p.signature.count} งวด)`,
    }
  );

  const topExplorer = selectTopAwardWinners(scored, {
    compare: (a, b) =>
      b.uniqueCount - a.uniqueCount ||
      b.uniqueRatio - a.uniqueRatio ||
      b.totalRounds - a.totalRounds,
    tieKey: (p) => String(p.uniqueCount),
    metric: (p) => `${p.uniqueCount} เลขไม่ซ้ำ (${p.uniqueRatio}%)`,
  });

  const topLateClutch = selectTopAwardWinners(scored, {
    compare: (a, b) => b.avgHour - a.avgHour || b.totalRounds - a.totalRounds,
    tieKey: (p) => String(Math.round(p.avgHour * 60)),
    metric: (p) => `เฉลี่ย ${p.avgTimeLabel}`,
  });

  const awards = [
    {
      id: 'heartbreak',
      icon: '💔',
      title: 'ราชาแห่งความน่าเสียดาย',
      subtitle: 'ลุ้นเฉียด 1 แต้ม / สลับหลัก / ตรงท้ายบ่อยที่สุด',
      winners: topHeartbreak,
      emptyNote: hasDrawResults ? 'ยังไม่มีผู้เฉียดในผลงวดที่บันทึก' : 'รอเชื่อมผลงวดที่ประกาศแล้ว',
    },
    {
      id: 'precision',
      icon: '🎯',
      title: 'เจ้าแห่งความแม่นยำ',
      subtitle: 'ฟาดตรงเป๊ะและเข้าเป้าใกล้เคียงที่สุด',
      winners: topPrecision,
      emptyNote: hasDrawResults ? 'ยังไม่มีผู้ตรงเลขในผลงวดที่บันทึก' : 'รอเชื่อมผลงวดที่ประกาศแล้ว',
    },
    {
      id: 'streak',
      icon: '🔥',
      title: 'ผู้ไม่เคยขาดพิธี',
      subtitle: 'Streak ลงเลขต่อเนื่องยาวนานที่สุด',
      winners: topStreak,
      emptyNote: 'ยังไม่มีข้อมูล',
    },
    {
      id: 'loyal',
      icon: '🗿',
      title: 'ผู้ศรัทธาเลขคู่บุญ',
      subtitle: 'ปักหลักย้ำเลขเดิมซ้ำมากที่สุด',
      winners: topLoyal,
      emptyNote: 'ยังไม่มีใครเลือกเลขซ้ำเลย',
    },
    {
      id: 'explorer',
      icon: '🌌',
      title: 'นักสำรวจไร้กรอบ',
      subtitle: 'เปลี่ยนเลขไม่ซ้ำมากที่สุดตลอดปี',
      winners: topExplorer,
      emptyNote: 'ยังไม่มีข้อมูล',
    },
    {
      id: 'clutch',
      icon: '🌙',
      title: 'สายปาดโค้งสุดท้าย',
      subtitle: 'เวลาเฉลี่ยในการลงเลขท้ายวันที่สุด',
      winners: topLateClutch,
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
