import { EXCLUDED_PARTICIPANT_SET, normalizeParticipantCode } from '../participantRoster';

export const TAROT_ARCHETYPES = {
  beginner: {
    roman: 'I',
    enTitle: 'THE FIRST INSCRIPTION',
    thTitle: 'ผู้เริ่มจารึก',
    element: 'ธาตุดิน • จุดเริ่มต้น',
    symbol: 'stone',
  },
  keeper: {
    roman: 'II',
    enTitle: 'THE NUMBER KEEPER',
    thTitle: 'ผู้พิทักษ์เลขประจำใจ',
    element: 'ธาตุดิน • ความมั่นคง',
    symbol: 'stone',
  },
  double: {
    roman: 'III',
    enTitle: 'THE DOUBLE SEER',
    thTitle: 'นักสะสมเลขเบิ้ล',
    element: 'ธาตุน้ำ • พลังแห่งรูปแบบ',
    symbol: 'mirror',
  },
  explorer: {
    roman: 'IV',
    enTitle: 'THE NUMBER EXPLORER',
    thTitle: 'นักเดินทางเลขใหม่',
    element: 'ธาตุลม • การเปิดรับ',
    symbol: 'compass',
  },
  even: {
    roman: 'V',
    enTitle: 'THE EVEN CHARM',
    thTitle: 'ผู้พิทักษ์เลขคู่',
    element: 'ธาตุทอง • ความเป็นระบบ',
    symbol: 'hourglass',
  },
  odd: {
    roman: 'VI',
    enTitle: 'THE ODD STAR',
    thTitle: 'ผู้ตามรอยเลขคี่',
    element: 'ธาตุไฟ • ความกล้าแตกต่าง',
    symbol: 'sunburst',
  },
  high: {
    roman: 'VII',
    enTitle: 'THE HIGH NUMBER HUNTER',
    thTitle: 'นักตามหาเลขปลายสูง',
    element: 'ธาตุไฟ • พลังมุ่งไปข้างหน้า',
    symbol: 'sunburst',
  },
  low: {
    roman: 'VIII',
    enTitle: 'THE LOW NUMBER KEEPER',
    thTitle: 'ผู้ผูกพันเลขต้น',
    element: 'ธาตุน้ำ • รากฐาน',
    symbol: 'moon',
  },
  balanced: {
    roman: 'IX',
    enTitle: 'THE BALANCED ORACLE',
    thTitle: 'ผู้ถ่วงดุลตัวเลข',
    element: 'ธาตุทอง • ความสมดุล',
    symbol: 'mirror',
  },
  varied: {
    roman: 'X',
    enTitle: 'THE MANY PATHS',
    thTitle: 'นักเลือกหลายจังหวะ',
    element: 'ธาตุลม • ความยืดหยุ่น',
    symbol: 'compass',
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

function formatElapsedDurationLabel(durationMs) {
  if (!Number.isFinite(durationMs) || durationMs < 0) return 'ไม่มีข้อมูลเวลาเปิดลาน';

  const totalSeconds = Math.round(durationMs / 1000);
  if (totalSeconds < 60) return `${totalSeconds} วินาที`;

  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return seconds > 0
    ? `${minutes} นาที ${seconds} วินาที`
    : `${minutes} นาที`;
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

const ORACLE_REPORT_YEAR = 2026;

const getBangkokYear = (timestampMs) => {
  if (!timestampMs) return null;
  const year = new Intl.DateTimeFormat('en-US', {
    timeZone: 'Asia/Bangkok',
    year: 'numeric',
  }).format(new Date(timestampMs));
  return Number(year) || null;
};

export function buildRoundsFromFirebase(selections = {}, archives = [], drawResults = [], gateSettings = {}) {
  const officialDrawDatesByYear = new Map();
  drawResults.forEach((result) => {
    const drawDate = String(result?.drawDate || result?.id || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(drawDate)) return;
    const year = Number(drawDate.slice(0, 4));
    if (!officialDrawDatesByYear.has(year)) officialDrawDatesByYear.set(year, new Set());
    officialDrawDatesByYear.get(year).add(drawDate);
  });
  const officialDrawCountsByYear = Object.fromEntries(
    [...officialDrawDatesByYear.entries()].map(([year, dates]) => [year, dates.size])
  );

  const sortedArchives = [...archives].sort(
    (a, b) => toMillis(a.createdAt) - toMillis(b.createdAt)
  );

  // Only archives containing at least one real participant selection count as
  // an official round. Empty archives or test-only archives (e.g. IL201) must
  // not create artificial gaps in everybody else's streak or lower attendance.
  const rounds = sortedArchives
    .map((archive, archiveIndex) => {
      const roundMs = toMillis(archive.createdAt);
      // A reset archives the round that just ended and opens the next board.
      // Therefore, the preceding archive's createdAt is the next round's start.
      // The first historical archive has no preceding reset timestamp, unless
      // an explicit openedAt was saved with that archive.
      const previousResetMs = archiveIndex > 0
        ? toMillis(sortedArchives[archiveIndex - 1]?.createdAt)
        : 0;
      const openedAtMs = toMillis(archive.openedAt) || previousResetMs;
      const picks = (archive.participants || []).map((p) => {
        const selectedAtMs = toMillis(p.timestamp);
        return {
          code: normalizeParticipantCode(p.name),
          pick: formatPadNumber(p.number),
          timestampMs: selectedAtMs || roundMs,
          selectedAtMs: selectedAtMs || null,
        };
      }).filter((p) => (
        p.code &&
        p.pick &&
        !EXCLUDED_PARTICIPANT_SET.has(p.code)
      ));

      return {
        id: archive.id || `archive-${toMillis(archive.createdAt)}`,
        createdAtMs: roundMs,
        openedAtMs,
        isCurrent: false,
        picks,
      };
    })
    .filter((round) => round.picks.length > 0)
    .map((round, idx) => ({ ...round, roundIndex: idx + 1 }));

  const currentPicks = Object.entries(selections)
    .map(([numKey, data]) => {
      const selectedAtMs = toMillis(data?.timestamp);
      return {
        code: normalizeParticipantCode(data?.name),
        pick: formatPadNumber(data?.number || numKey),
        timestampMs: selectedAtMs || Date.now(),
        selectedAtMs: selectedAtMs || null,
      };
    })
    .filter((p) => (
      p.code &&
      p.pick &&
      !EXCLUDED_PARTICIPANT_SET.has(p.code)
    ));

  if (currentPicks.length > 0) {
    rounds.push({
      roundIndex: rounds.length + 1,
      id: 'current-round',
      createdAtMs: Math.max(...currentPicks.map((p) => p.timestampMs), Date.now()),
      openedAtMs: gateSettings.mode === 'auto' && toMillis(gateSettings.openAt) > 0
        ? toMillis(gateSettings.openAt)
        : sortedArchives.length > 0
          ? toMillis(sortedArchives[sortedArchives.length - 1]?.createdAt)
          : 0,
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
      reportYear: getBangkokYear(round.createdAtMs),
      officialDrawCountsByYear,
    };
  });
}

function determineArchetypeKey(stats) {
  const total = Math.max(0, stats.totalRounds || 0);
  if (total < 4) return 'beginner';

  const repeatedShare = total ? stats.signature.count / total : 0;
  const doubleShare = total ? stats.doublesCount / total : 0;
  const highShare = total ? stats.highCount / total : 0;
  const lowShare = total ? stats.lowCount / total : 0;

  // The Oracle alias is based only on the participant's actual number choices.
  // Prize hits, average selection time and participation rate do not decide it.
  if (stats.signature.count >= 3 && repeatedShare >= 0.25) return 'keeper';
  if (stats.doublesCount >= 2 && doubleShare >= 0.15) return 'double';
  if (stats.uniqueRatio >= 85) return 'explorer';
  if (stats.evenPct >= 70) return 'even';
  if (stats.oddPct >= 70) return 'odd';
  if (highShare >= 0.70) return 'high';
  if (lowShare >= 0.70) return 'low';

  const parityBalanced = stats.evenPct >= 40 && stats.evenPct <= 60;
  const rangeBalanced = highShare >= 0.40 && highShare <= 0.60;
  if (parityBalanced && rangeBalanced) return 'balanced';

  return 'varied';
}

function hashCodeStr(str) {
  let h = 0;
  for (let i = 0; i < str.length; i += 1) {
    h = (h * 31 + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

function getBehaviorInterpretation(stats) {
  const interpretations = {
    beginner: {
      tagline: 'กำลังค้นหาสไตล์ตัวเลขของตัวเอง',
      personality: 'คุณเพิ่งเริ่มทดลองเลือกตัวเลข จึงยังไม่มีรูปแบบเด่นพอให้ฟันธง โหราจารย์มองว่านี่คือช่วงเปิดประตูให้ตัวเองได้ลองหลายทางโดยไม่ต้องรีบจำกัดกรอบ',
      strength: 'เปิดใจเรียนรู้และพร้อมลองสิ่งใหม่',
      caution: 'อย่าเพิ่งตัดสินตัวเองจากประสบการณ์เพียงไม่กี่ครั้ง',
      group: 'explore',
    },
    keeper: {
      tagline: 'มักกลับไปหาเลขที่คุ้นเคย',
      personality: 'คุณมีเลขที่เลือกซ้ำกลับมาอยู่บ่อยครั้ง ลายเซ็นนี้สะท้อนคนที่เมื่อเชื่อมั่นในสิ่งใดแล้วมักให้โอกาสสิ่งนั้นต่อเนื่อง ไม่เปลี่ยนใจเพียงเพราะกระแสชั่วคราว',
      strength: 'หนักแน่น อดทน และต่อยอดสิ่งที่เลือกไว้ได้ดี',
      caution: 'ระวังยึดติดกับทางเดิมจนมองข้ามโอกาสใหม่',
      group: 'steady',
    },
    double: {
      tagline: 'ชอบเลขเบิ้ลและรูปแบบที่สะดุดตา',
      personality: 'คุณมักสะดุดใจกับตัวเลขที่มีรูปแบบชัด โดยเฉพาะเลขเบิ้ล ลายเซ็นนี้ชวนให้นึกถึงคนช่างสังเกต มองเห็นรายละเอียดและจดจำสิ่งที่มีเอกลักษณ์ได้ดี',
      strength: 'ใส่ใจรายละเอียดและมองเห็นรูปแบบที่คนอื่นอาจมองข้าม',
      caution: 'อย่าปล่อยให้ความคุ้นตากลายเป็นเหตุผลเดียวในการตัดสินใจ',
      group: 'pattern',
    },
    explorer: {
      tagline: 'ชอบลองเลขใหม่ ไม่ค่อยเลือกซ้ำ',
      personality: 'คุณเปิดทางเลือกใหม่อยู่เสมอและแทบไม่ย้อนกลับไปใช้เลขเดิม ลายเซ็นนี้สะท้อนคนรักอิสระ ชอบทดลอง และไม่กลัวการเปลี่ยนแปลง',
      strength: 'ยืดหยุ่น กล้าลอง และปรับตัวกับสถานการณ์ใหม่ได้',
      caution: 'ระวังเปลี่ยนทิศทางเร็วเกินไปก่อนเห็นผลของสิ่งที่เริ่มไว้',
      group: 'explore',
    },
    even: {
      tagline: 'เทใจให้เลขคู่เป็นพิเศษ',
      personality: 'ตัวเลขคู่ปรากฏในตัวเลือกของคุณมากกว่าอย่างชัดเจน ในภาษาโหราศาสตร์ นี่คือพลังของคนที่ชอบความเป็นระเบียบ คิดเป็นขั้นตอน และมองหาความแน่นอนก่อนลงมือ',
      strength: 'รอบคอบ มีแบบแผน และจัดลำดับความสำคัญได้ดี',
      caution: 'อย่ารอให้ทุกอย่างพร้อมสมบูรณ์แบบจนพลาดจังหวะดี',
      group: 'focus',
    },
    odd: {
      tagline: 'เทใจให้เลขคี่เป็นพิเศษ',
      personality: 'คุณมักเลือกเลขคี่มากกว่าเลขคู่ ลายเซ็นนี้สะท้อนความเป็นตัวของตัวเอง ชอบตัดสินใจด้วยมุมมองเฉพาะ และไม่จำเป็นต้องเดินตามคนส่วนใหญ่',
      strength: 'มีจุดยืน กล้าคิดต่าง และกล้าตัดสินใจ',
      caution: 'เปิดใจรับมุมมองอื่นบ้าง จะช่วยให้เห็นทางเลือกที่กว้างขึ้น',
      group: 'focus',
    },
    high: {
      tagline: 'ชอบเลือกเลขช่วง 50–99',
      personality: 'คุณมักมองไปที่เลขช่วง 50–99 มากกว่าเลขช่วงต้น ลายเซ็นนี้สะท้อนคนที่ชอบมองภาพใหญ่ ตั้งเป้าหมายสูง และสนใจความท้าทาย',
      strength: 'มีแรงผลักดัน กล้าตั้งเป้าหมาย และมองหาโอกาส',
      caution: 'แบ่งเป้าหมายใหญ่ให้เป็นก้าวเล็ก ๆ เพื่อไม่กดดันตัวเองเกินไป',
      group: 'focus',
    },
    low: {
      tagline: 'ชอบเลือกเลขช่วง 00–49',
      personality: 'คุณมักเลือกเลขช่วง 00–49 มากกว่าเลขปลาย ลายเซ็นนี้สะท้อนคนที่ให้ความสำคัญกับพื้นฐาน ชอบเริ่มจากสิ่งที่จับต้องได้ และค่อย ๆ สร้างความมั่นใจ',
      strength: 'รอบคอบ มองพื้นฐาน และค่อยเป็นค่อยไป',
      caution: 'อย่าประเมินโอกาสของตัวเองต่ำเกินไป กล้าขยับไปลองสิ่งที่ท้าทายขึ้นบ้าง',
      group: 'focus',
    },
    balanced: {
      tagline: 'เลือกเลขอย่างสมดุลหลายรูปแบบ',
      personality: 'คุณกระจายตัวเลือกทั้งเลขคู่–คี่และเลขช่วงต้น–ปลายได้ค่อนข้างสมดุล ลายเซ็นนี้สะท้อนคนที่มองหลายด้าน ไม่ยึดติดกับทางใดทางหนึ่งง่าย ๆ',
      strength: 'ประนีประนอม มองภาพรอบด้าน และรักษาสมดุลได้ดี',
      caution: 'เมื่อถึงเวลาตัดสินใจ อย่าชั่งน้ำหนักนานจนเสียจังหวะ',
      group: 'balance',
    },
    varied: {
      tagline: 'เลือกหลายจังหวะตามความรู้สึกในแต่ละรอบ',
      personality: 'รูปแบบการเลือกของคุณไม่ได้เอนเอียงไปทางใดทางหนึ่งชัดเจน ลายเซ็นนี้สะท้อนคนที่ปรับเปลี่ยนตามสถานการณ์ มีความยืดหยุ่น และไม่ชอบถูกจำกัดด้วยสูตรตายตัว',
      strength: 'ปรับตัวเก่ง มองทางเลือกได้หลากหลาย',
      caution: 'เมื่อมีเป้าหมายสำคัญ ควรเลือกแนวทางหลักให้ชัดแล้วเดินต่อให้สุด',
      group: 'balance',
    },
  };
  return interpretations[stats.archetypeKey] || interpretations.varied;
}

function buildPersonalizedOracle(stats) {
  const {
    history,
    totalRounds,
    avgTimeLabel,
    ritual,
    signature,
    evenPct,
    oddPct,
    highCount,
    lowCount,
    favoriteLastDigit,
    hasDrawResults,
    exactCount,
    nearCount,
    swappedCount,
    oneDigitCount,
    archetype,
  } = stats;

  const behavior = getBehaviorInterpretation(stats);
  const closeCount = nearCount + swappedCount + oneDigitCount;
  const matchedCount = exactCount + closeCount;
  const parityReading = evenPct >= 70
    ? 'เลขคู่โดดเด่น'
    : oddPct >= 70
      ? 'เลขคี่โดดเด่น'
      : 'เลขคู่และเลขคี่ค่อนข้างสมดุล';
  const rangeReading = highCount / Math.max(1, totalRounds) >= 0.70
    ? 'คุณมักเลือกเลขช่วง 50–99'
    : lowCount / Math.max(1, totalRounds) >= 0.70
      ? 'คุณมักเลือกเลขช่วง 00–49'
      : 'คุณกระจายการเลือกทั้งเลขช่วงต้นและช่วงปลาย';
  const repeatReading = signature.count >= 2
    ? `เลขที่คุณหยิบกลับมาเลือกบ่อยคือ ${signature.num}`
    : 'คุณไม่ค่อยย้อนกลับไปเลือกเลขเดิม';
  const resultReading = hasDrawResults
    ? `ด้านผลตัวเลขที่ผ่านมา คุณมีผลตรงเป๊ะ ${exactCount} ครั้ง เฉียด ${nearCount} ครั้ง สลับหลัก ${swappedCount} ครั้ง และถูก 1 หลัก ${oneDigitCount} ครั้ง`
    : '';

  const prophecyParagraphs = [
    `ฉายาของคุณคือ “${archetype.thTitle}”`,
    behavior.personality,
    `จุดเด่นของคุณคือ ${behavior.strength} ส่วนสิ่งที่ควรระวังคือ ${behavior.caution}`,
    `${repeatReading} ${parityReading} และ${rangeReading}`,
    `คุณมักเข้ามาเลือกเลขในช่วง ${ritual.range} โดยมีเวลาเฉลี่ย ${avgTimeLabel}`,
    resultReading,
  ].filter(Boolean);
  const prophecyText = prophecyParagraphs.join('\n\n');

  const historyFingerprint = history.map((item) => item.pick).join('-');
  const luckySeed = hashCodeStr(`${stats.emp.id}-${historyFingerprint}`);
  const highRatio = highCount / Math.max(1, totalRounds);
  const tensFromPattern = highRatio >= 0.5
    ? String(5 + (luckySeed % 5))
    : String(luckySeed % 5);
  const luckyNumber2570 = `${tensFromPattern}${favoriteLastDigit}`;

  const fortuneByGroup = {
    steady: {
      work: ['ดวงงานเด่นจากความสม่ำเสมอ มีเกณฑ์ได้รับความไว้วางใจให้ดูแลงานต่อเนื่อง', 'ใช้ความละเอียดและความรับผิดชอบเป็นจุดแข็ง แต่อย่ารับภาระไว้คนเดียว'],
      finance: ['การเงินเหมาะกับการค่อย ๆ สะสมและวางแผนระยะยาว', 'ตั้งเป้าออมให้ชัดและทบทวนรายจ่ายเป็นระยะ อย่าชะล่าใจกับสิ่งที่คุ้นเคย'],
      love: ['ความรักเด่นที่ความมั่นคงและการกระทำที่สม่ำเสมอ', 'บอกความรู้สึกให้อีกฝ่ายรับรู้บ้าง อย่าคิดว่าความเงียบคือความเข้าใจ'],
      health: ['พลังโดยรวมควรเน้นการรักษาจังหวะชีวิตให้สม่ำเสมอ', 'ระวังทุ่มเทกับหน้าที่จนลืมพัก แบ่งเวลานอนและเวลาส่วนตัวให้ชัด'],
    },
    explore: {
      work: ['ดวงงานเปิดรับโอกาสใหม่ การเรียนรู้ และการเปลี่ยนบทบาท', 'ลองสิ่งใหม่ได้ แต่อย่าลืมปิดงานสำคัญให้จบก่อนเริ่มหลายทาง'],
      finance: ['การเงินมีจังหวะใช้จ่ายเพื่อประสบการณ์หรือสิ่งที่สนใจ', 'กำหนดงบสำหรับการลองสิ่งใหม่และกันเงินออมไว้ก่อนใช้'],
      love: ['ความรักมีโอกาสเกิดจากการพบปะหรือกิจกรรมใหม่ ๆ', 'เปิดใจได้ แต่อย่ารีบตัดสินใครจากความประทับใจครั้งแรก'],
      health: ['พลังชีวิตเหมาะกับการเปลี่ยนกิจวัตรให้สดชื่นขึ้น', 'รักษาเวลาพักให้สม่ำเสมอ แม้ตารางงานหรือกิจกรรมจะเปลี่ยนบ่อย'],
    },
    pattern: {
      work: ['ดวงงานเด่นกับงานที่ต้องสังเกตรายละเอียดและมองหารูปแบบ', 'ใช้ความช่างสังเกตให้เป็นประโยชน์ แต่ตรวจข้อมูลซ้ำก่อนสรุป'],
      finance: ['การเงินควรให้ความสำคัญกับรายละเอียดเล็ก ๆ ที่รวมกันเป็นรายจ่ายก้อนใหญ่', 'ตรวจรายการใช้จ่ายและเงื่อนไขก่อนตัดสินใจ'],
      love: ['ความรักเด่นจากความใส่ใจในรายละเอียดเล็กน้อย', 'อย่าคาดหวังให้อีกฝ่ายอ่านใจ พูดความต้องการให้ชัด'],
      health: ['ควรใส่ใจสัญญาณเล็ก ๆ จากร่างกายและอารมณ์', 'พักสายตา เปลี่ยนอิริยาบถ และขอคำแนะนำจากผู้เชี่ยวชาญเมื่อมีอาการผิดปกติ'],
    },
    focus: {
      work: ['ดวงงานเด่นเมื่อเลือกเป้าหมายชัดและเดินหน้าอย่างมีทิศทาง', 'ใช้ความกล้าตัดสินใจควบคู่กับการรับฟังความเห็นรอบด้าน'],
      finance: ['การเงินไปได้ดีเมื่อกำหนดเป้าหมายและขอบเขตการใช้จ่าย', 'ก่อนตัดสินใจเรื่องเงินก้อน ให้เปรียบเทียบทางเลือกและเผื่อเงินสำรอง'],
      love: ['ความรักต้องอาศัยการเข้าใจความต่างและการสื่อสารตรงไปตรงมา', 'ลดการด่วนสรุป เปิดพื้นที่ให้กันและกันได้อธิบาย'],
      health: ['พลังชีวิตควรรักษาสมดุลระหว่างการมุ่งมั่นกับการพักผ่อน', 'อย่าฝืนร่างกายเพื่อให้ทันเป้าหมาย หากมีอาการผิดปกติให้พบผู้เชี่ยวชาญ'],
    },
    balance: {
      work: ['ดวงงานเด่นด้านการประสานหลายมุมมองและหาทางออกที่ลงตัว', 'เมื่อต้องเลือก ให้กำหนดเกณฑ์สำคัญไว้ก่อน จะช่วยไม่ให้ลังเลนาน'],
      finance: ['การเงินเหมาะกับการแบ่งสัดส่วนให้สมดุลระหว่างใช้ ออม และสำรอง', 'ทบทวนแผนเป็นระยะ แต่อย่าปรับเปลี่ยนบ่อยโดยไม่มีเหตุผล'],
      love: ['ความรักเด่นเมื่อให้และรับอย่างพอดี', 'รักษาพื้นที่ของตัวเองและรับฟังความต้องการของอีกฝ่ายไปพร้อมกัน'],
      health: ['พลังชีวิตเหมาะกับกิจวัตรที่พอดีและทำได้ต่อเนื่อง', 'เลือกวิธีดูแลตัวเองที่เหมาะกับชีวิตจริง ไม่หักโหมตามกระแส'],
    },
  };
  const fortune = fortuneByGroup[behavior.group] || fortuneByGroup.balance;
  const loveCasesByGroup = {
    steady: [
      { key: 'single', label: 'คนโสด', omen: 'มีเกณฑ์พบคนที่ค่อย ๆ เข้ามาและแสดงความจริงใจผ่านการกระทำ', advice: 'อย่ารีบตัดสินจากคำพูดหวาน ๆ ให้เวลากับการดูความสม่ำเสมอ' },
      { key: 'talking', label: 'มีคนคุย', omen: 'ความสัมพันธ์มีโอกาสชัดขึ้นเมื่อทั้งสองฝ่ายรักษาคำพูดและเวลาให้กัน', advice: 'ลองคุยเรื่องความคาดหวังตรง ๆ อย่าปล่อยให้อีกฝ่ายต้องเดาใจ' },
      { key: 'partner', label: 'มีแฟน', omen: 'รักเด่นที่การดูแลกันในเรื่องเล็ก ๆ และความมั่นคงในชีวิตประจำวัน', advice: 'เติมช่วงเวลาพิเศษให้กัน อย่าให้ความเคยชินกลบความใส่ใจ' },
      { key: 'spouse', label: 'มีคู่ครอง', omen: 'ปีนี้เหมาะกับการวางแผนบ้าน ครอบครัว และเป้าหมายระยะยาวร่วมกัน', advice: 'แบ่งหน้าที่และภาระให้สมดุล พร้อมหาเวลาคุยกันโดยไม่ใช่แค่เรื่องงานบ้าน' },
    ],
    explore: [
      { key: 'single', label: 'คนโสด', omen: 'เสน่ห์มาจากการเปิดโลก พบคนใหม่ผ่านกิจกรรมหรือสังคมที่ไม่คุ้นเคย', advice: 'ลองเปิดใจให้คนต่างจากสเปกเดิม แต่ค่อย ๆ เรียนรู้กันก่อนผูกพัน' },
      { key: 'talking', label: 'มีคนคุย', omen: 'ความสัมพันธ์อาจเดินหน้าเร็วเมื่อได้ทำสิ่งใหม่ร่วมกัน', advice: 'สนุกกับการเรียนรู้กัน แต่อย่าเพิ่งตีความความตื่นเต้นว่าเป็นความชัดเจน' },
      { key: 'partner', label: 'มีแฟน', omen: 'รักต้องการประสบการณ์ใหม่เพื่อเติมสีสันและลดความจำเจ', advice: 'ชวนกันทำกิจกรรมหรือเดินทางสั้น ๆ พร้อมรับฟังว่าอีกฝ่ายชอบแบบไหน' },
      { key: 'spouse', label: 'มีคู่ครอง', omen: 'การเปลี่ยนบรรยากาศหรือเริ่มเป้าหมายร่วมกันจะช่วยเติมพลังความสัมพันธ์', advice: 'ลองสร้างธรรมเนียมใหม่ของครอบครัว แต่คุยเรื่องเวลาและงบประมาณให้ลงตัว' },
    ],
    pattern: [
      { key: 'single', label: 'คนโสด', omen: 'คุณอาจสะดุดใจกับคนที่มีรายละเอียดเล็ก ๆ ตรงกับสิ่งที่คุณชอบ', advice: 'มองภาพรวมของนิสัยและการปฏิบัติต่อผู้อื่น ไม่ตัดสินจากจุดที่ถูกใจเพียงอย่างเดียว' },
      { key: 'talking', label: 'มีคนคุย', omen: 'มีโอกาสเห็นความรู้สึกที่แท้จริงผ่านการกระทำเล็ก ๆ ที่เกิดซ้ำ', advice: 'อย่าจับผิดทุกข้อความ ลองถามกันอย่างตรงไปตรงมาเมื่อมีข้อสงสัย' },
      { key: 'partner', label: 'มีแฟน', omen: 'ความใส่ใจในรายละเอียดทำให้รักอบอุ่น แต่ความคาดหวังที่ไม่ได้พูดอาจทำให้เข้าใจผิด', advice: 'บอกสิ่งที่ต้องการอย่างชัดเจน แทนการรอให้อีกฝ่ายสังเกตเอง' },
      { key: 'spouse', label: 'มีคู่ครอง', omen: 'เรื่องเล็กในบ้านจะเป็นกุญแจสำคัญของความเข้าใจในปีนี้', advice: 'คุยเรื่องหน้าที่ การเงิน และเวลาส่วนตัวให้ชัด แบ่งภาระอย่างเป็นธรรม' },
    ],
    focus: [
      { key: 'single', label: 'คนโสด', omen: 'มีโอกาสดึงดูดคนที่ชื่นชมความชัดเจนและความมั่นใจของคุณ', advice: 'ลดความคาดหวังว่าทุกอย่างต้องตรงใจตั้งแต่แรก เปิดโอกาสให้คนได้แสดงตัวตน' },
      { key: 'talking', label: 'มีคนคุย', omen: 'ถึงเวลาตรวจดูว่าความสัมพันธ์กำลังมุ่งไปในทิศทางเดียวกันหรือไม่', advice: 'ถามความตั้งใจอย่างสุภาพ อย่าปล่อยให้ความไม่ชัดเจนยืดเยื้อจนเหนื่อยใจ' },
      { key: 'partner', label: 'มีแฟน', omen: 'ความรักจะมั่นคงเมื่อเป้าหมายของทั้งคู่เดินไปในทิศทางเดียวกัน', advice: 'ตัดสินใจเรื่องสำคัญด้วยการฟังกัน ไม่เอาชนะกันด้วยเหตุผลฝ่ายเดียว' },
      { key: 'spouse', label: 'มีคู่ครอง', omen: 'เหมาะกับการตกลงเป้าหมายครอบครัวและจัดลำดับสิ่งสำคัญร่วมกัน', advice: 'แม้มีภาระมาก ควรแบ่งเวลาคุณภาพให้กันและตัดสินใจเรื่องใหญ่เป็นทีม' },
    ],
    balance: [
      { key: 'single', label: 'คนโสด', omen: 'มีเสน่ห์กับคนที่คุยกันได้หลายเรื่องและเคารพพื้นที่ส่วนตัว', advice: 'เปิดโอกาสให้คนเข้ามา แต่รักษาขอบเขตและความต้องการของตัวเองไว้' },
      { key: 'talking', label: 'มีคนคุย', omen: 'ความสัมพันธ์มีโอกาสพัฒนาเมื่อทั้งคู่ให้และรับอย่างพอดี', advice: 'ค่อย ๆ ปรับความคาดหวังให้ตรงกัน อย่าประคองความสัมพันธ์อยู่ฝ่ายเดียว' },
      { key: 'partner', label: 'มีแฟน', omen: 'ปีนี้เด่นเรื่องการหาจุดสมดุลระหว่างเวลาให้กันกับเวลาส่วนตัว', advice: 'คุยเรื่องที่ไม่ลงตัวตั้งแต่ยังเป็นเรื่องเล็ก และยอมรับความต่างของกันและกัน' },
      { key: 'spouse', label: 'มีคู่ครอง', omen: 'ความสัมพันธ์ราบรื่นขึ้นเมื่อแบ่งเวลา ภาระ และการตัดสินใจร่วมกันอย่างเป็นธรรม', advice: 'อย่าปล่อยให้เรื่องประจำวันกลายเป็นหน้าที่ฝ่ายใดฝ่ายหนึ่ง ชื่นชมและขอบคุณกันให้บ่อยขึ้น' },
    ],
  };
  const loveCases = loveCasesByGroup[behavior.group] || loveCasesByGroup.balance;
  const forecastSections = [
    { key: 'work', icon: '✦', title: 'การงาน', omen: fortune.work[0], advice: fortune.work[1] },
    { key: 'finance', icon: '◈', title: 'การเงิน', omen: fortune.finance[0], advice: fortune.finance[1] },
    { key: 'health', icon: '☾', title: 'สุขภาพและพลังใจ', omen: fortune.health[0], advice: fortune.health[1] },
    { key: 'love', icon: '♡', title: 'ความรัก', omen: fortune.love[0], advice: fortune.love[1], cases: loveCases },
  ];

  const forecastOverviewParagraphs = [
    `ปี 2570 ไพ่ “${archetype.thTitle}” ชวนให้คุณใช้จุดเด่นของตัวเองให้เต็มที่ จุดแข็งของคุณคือ ${behavior.strength}`,
    `สิ่งที่ควรระวังคือ ${behavior.caution} ปีนี้จะก้าวหน้าได้ดีเมื่อคุณใช้ความถนัดควบคู่กับการรู้จังหวะผ่อนหนักผ่อนเบา`,
  ];
  const forecastOverview = forecastOverviewParagraphs.join('\n\n');
  const exportForecastText = `ปี 2570 ไพ่ “${archetype.thTitle}” ชวนให้คุณใช้จุดเด่นด้าน${behavior.strength} ${fortune.work[1]}`;
  const forecastText = [
    forecastOverview,
    ...forecastSections.map((section) => section.cases
      ? `${section.title}: ${section.cases.map((item) => `${item.label}: ${item.omen} ${item.advice}`).join(' ')}`
      : `${section.title}: ${section.omen} ${section.advice}`),
    `เลขเสริมชะตาปี 2570 คือ ${luckyNumber2570}`,
  ].join(' ');

  return {
    prophecyText,
    prophecyParagraphs,
    forecastText,
    forecastOverview,
    forecastOverviewParagraphs,
    exportForecastText,
    forecastSections,
    luckyNumber2570,
    behaviorTagline: behavior.tagline,
    behaviorPersonality: behavior.personality,
    behaviorStrength: behavior.strength,
    behaviorCaution: behavior.caution,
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
    if ((round.reportYear || getBangkokYear(round.createdAtMs)) !== ORACLE_REPORT_YEAR) return;
    const match = round.picks.find((p) => p.code === code);
    if (!match) return;
    const t = formatThaiTime(match.timestampMs);
    const result = classifyHit(match.pick, round.winning);
    const selectedAtMs = toMillis(match.selectedAtMs);
    const openedAtMs = toMillis(round.openedAtMs);
    const elapsedSinceOpenMs = (
      selectedAtMs > 0 &&
      openedAtMs > 0 &&
      selectedAtMs >= openedAtMs
    ) ? selectedAtMs - openedAtMs : null;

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
      openedAtMs: openedAtMs || null,
      selectedAtMs: selectedAtMs || null,
      elapsedSinceOpenMs,
      reportYear: round.reportYear || getBangkokYear(round.createdAtMs),
    });
  });

  if (history.length === 0) return null;

  const totalRounds = history.length;
  const hasJoinedCurrentRound = history.some((item) => item.isCurrent);
  const roundMetadata = rounds.find((round) => round.officialDrawCountsByYear);
  const officialClosedRounds = Number(
    roundMetadata?.officialDrawCountsByYear?.[ORACLE_REPORT_YEAR] || 0
  );
  // The results register is the source of truth for how many official draws
  // took place in 2026. Archive count can be higher when an extra snapshot
  // was saved during reset. Add the open round only after this participant joins.
  const archiveRoundFallback = rounds.filter(
    (round) => !round.isCurrent && (round.reportYear || getBangkokYear(round.createdAtMs)) === ORACLE_REPORT_YEAR
  ).length;
  const completedRounds = officialClosedRounds || archiveRoundFallback;
  const totalDrawsInYear = completedRounds + (hasJoinedCurrentRound ? 1 : 0);
  const participationPct = totalDrawsInYear > 0
    ? Math.min(100, Math.round((totalRounds / totalDrawsInYear) * 100))
    : 0;

  let maxStreak = 0;
  const joinedClosedRounds = history.filter((item) => !item.isCurrent).length;
  if (officialClosedRounds > 0 && joinedClosedRounds === officialClosedRounds) {
    // If the participant has one selection in every official draw date,
    // a stray reset/archive snapshot must not split their genuine streak.
    maxStreak = joinedClosedRounds + (hasJoinedCurrentRound ? 1 : 0);
  } else {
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

  // The historic gate-open event was not recorded reliably. Use each person's
  // average selection clock time instead, and exclude any selection before
  // 09:00 Bangkok time. Only real selection timestamps count; archive/reset
  // timestamps are not valid substitutes for a participant's selection time.
  const afterNineSamples = history.filter((item) => (
    Number.isFinite(item.selectedAtMs)
    && item.selectedAtMs > 0
    && Number.isFinite(item.hour)
    && item.hour >= 9
  ));
  const afterNineAverageHour = afterNineSamples.length > 0
    ? afterNineSamples.reduce((sum, item) => sum + item.hour, 0) / afterNineSamples.length
    : null;
  const afterNineAverageMinutes = afterNineAverageHour !== null
    ? Math.round(afterNineAverageHour * 60)
    : null;
  const afterNineAverageTimeLabel = afterNineAverageHour !== null
    ? formatAvgHourLabel(afterNineAverageHour)
    : 'ไม่มีข้อมูลหลัง 09:00 น.';

  const elapsedSamples = history
    .map((item) => item.elapsedSinceOpenMs)
    .filter((value) => Number.isFinite(value) && value >= 0);
  const fastestElapsedMs = elapsedSamples.length > 0 ? Math.min(...elapsedSamples) : null;
  const fastestElapsedTimeLabel = fastestElapsedMs !== null
    ? formatElapsedDurationLabel(fastestElapsedMs)
    : 'ไม่มีข้อมูลเวลาเปิดลาน';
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
    fastestElapsedMs,
    fastestElapsedTimeLabel,
    fastestElapsedCount: elapsedSamples.length,
    afterNineAverageHour,
    afterNineAverageMinutes,
    afterNineAverageTimeLabel,
    afterNineSampleCount: afterNineSamples.length,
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
    auraAspect: personalized.behaviorTagline,
    behaviorTagline: personalized.behaviorTagline,
    behaviorPersonality: personalized.behaviorPersonality,
    behaviorStrength: personalized.behaviorStrength,
    behaviorCaution: personalized.behaviorCaution,
  };
}


function buildPersonalTitle(stats) {
  return stats.archetype?.thTitle || TAROT_ARCHETYPES[stats.archetypeKey]?.thTitle || 'ผู้เริ่มจารึก';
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

export function buildLeaderboardData(selections = {}, archives = [], drawResults = [], gateSettings = {}) {
  const rounds = buildRoundsFromFirebase(selections, archives, drawResults, gateSettings);
  const participants = listParticipantsWithHistory(rounds);
  const profiles = participants
    .map((p) => computeOracleProfile(p.code, rounds))
    .filter(Boolean);

  const hasDrawResults = profiles.some((p) => p.hasDrawResults);

  const cohortTimeSamples = profiles.reduce((sum, p) => sum + p.totalRounds, 0);
  const cohortAverageHour = cohortTimeSamples > 0
    ? profiles.reduce((sum, p) => sum + p.avgHour * p.totalRounds, 0) / cohortTimeSamples
    : 12;
  const FASTEST_PRIOR_ROUNDS = 3;
  const MIN_FASTEST_ROUNDS = Math.max(
    3,
    Math.ceil(rounds.filter((round) => !round.isCurrent).length * 0.5)
  );

  const scored = profiles.map((p) => {
    const nearMissScore = p.nearCount * 10 + p.swappedCount * 8 + p.oneDigitCount * 3;
    const luckPoints =
      p.exactCount * 35 +
      p.nearCount * 14 +
      p.swappedCount * 12 +
      p.oneDigitCount * 4 +
      p.totalRounds * 3 +
      p.maxStreak * 2;
    const weightedAverageHour = (
      p.avgHour * p.totalRounds +
      cohortAverageHour * FASTEST_PRIOR_ROUNDS
    ) / (p.totalRounds + FASTEST_PRIOR_ROUNDS);
    return {
      ...p,
      nearMissScore,
      luckPoints,
      weightedAverageHour,
      weightedAverageMinutes: Math.round(weightedAverageHour * 60),
      weightedAverageTimeLabel: formatAvgHourLabel(weightedAverageHour),
      fastestAwardEligible: p.totalRounds >= MIN_FASTEST_ROUNDS,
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

  const topFastest = selectTopAwardWinners(
    scored.filter((p) => p.fastestAwardEligible && p.afterNineAverageMinutes !== null),
    {
      // A lower average clock time is faster. The displayed minute is also
      // used as the tie key, so equal displayed averages share the same rank.
      compare: (a, b) =>
        a.afterNineAverageMinutes - b.afterNineAverageMinutes ||
        b.totalRounds - a.totalRounds,
      tieKey: (p) => String(p.afterNineAverageMinutes),
      metric: (p) => `เข้าร่วม ${p.totalRounds} งวด • เวลาเฉลี่ย ${p.afterNineAverageTimeLabel} • คำนวณจาก ${p.afterNineSampleCount} งวด (ไม่นับก่อน 09:00 น.)`,
    }
  );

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
      subtitle: 'เรียงจากเวลาเฉลี่ยที่เลือกเลขเร็วที่สุด โดยไม่นับรายการก่อน 09:00 น.',
      winners: topFastest,
      emptyNote: 'ยังไม่มีข้อมูลเวลาเลือกเลขตั้งแต่ 09:00 น. ที่เพียงพอ',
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
