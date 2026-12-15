import admin from 'firebase-admin';

const RESULTS_COLLECTION = 'draw_results';
const SELECTIONS_COLLECTION = 'selections';
const ARCHIVES_COLLECTION = 'round_archives';
const MATCH_WINDOW_MS = 14 * 24 * 60 * 60 * 1000;
const EXCLUDED_PARTICIPANT_CODES = new Set(['IL201']);

let firestoreDb;

const getRequiredEnv = (name) => {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

const getRequestBody = (body) => {
  if (!body) return {};
  if (typeof body === 'string') return JSON.parse(body);
  return body;
};

const getDb = () => {
  if (!admin.apps.length) {
    const serviceAccount = JSON.parse(getRequiredEnv('FIREBASE_ADMIN_CONFIG'));
    admin.initializeApp({ credential: admin.credential.cert(serviceAccount) });
  }

  if (!firestoreDb) {
    firestoreDb = admin.firestore();
  }

  return firestoreDb;
};

const timestampToIso = (value) => {
  if (!value) return null;
  if (typeof value.toDate === 'function') return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (typeof value === 'string') return value;
  return null;
};

const normalizeText = (value, maxLength = 120) => (
  String(value || '').trim().slice(0, maxLength)
);

const isValidDrawDate = (value) => (
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)
);

const isValidTwoDigit = (value) => (
  typeof value === 'string' && /^\d{2}$/.test(value)
);

const isValidFirstPrize = (value) => (
  !value || (typeof value === 'string' && /^\d{6}$/.test(value))
);

const getAdminPassword = (req) => (
  req.headers['x-admin-password'] || req.query?.password || ''
);

const normalizeResult = (document) => {
  const data = document.data();
  return {
    id: document.id,
    drawDate: data.drawDate || document.id,
    twoDigit: data.twoDigit || '',
    firstPrize: data.firstPrize || '',
    note: data.note || '',
    matchedCount: data.matchedCount || 0,
    claimedCount: data.claimedCount || 0,
    matchedParticipants: data.matchedParticipants || [],
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
};

const toMillis = (value) => {
  if (!value) return 0;
  if (typeof value.toMillis === 'function') return value.toMillis();
  if (value instanceof Date) return value.getTime();
  if (typeof value === 'number') return value;
  const parsed = new Date(value).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
};

const drawDateToMillis = (drawDate) => (
  /^\d{4}-\d{2}-\d{2}$/.test(String(drawDate || ''))
    ? new Date(`${drawDate}T16:00:00+07:00`).getTime()
    : 0
);

const getOfficialArchiveParticipants = (archive) => (
  (archive?.participants || [])
    .filter((participant) => {
      const code = String(participant.name || '').trim().toUpperCase();
      return code && !EXCLUDED_PARTICIPANT_CODES.has(code);
    })
    .map((participant) => ({
      name: String(participant.name || '').trim().toUpperCase(),
      number: String(participant.number ?? '').replace(/\D/g, '').slice(-2).padStart(2, '0'),
      timestamp: timestampToIso(participant.timestamp),
    }))
);

const matchResultsToArchives = (results, archives) => {
  const pairs = [];
  results.forEach((result, resultIndex) => {
    const drawMs = drawDateToMillis(result.drawDate);
    if (!drawMs || !/^\d{2}$/.test(String(result.twoDigit || ''))) return;

    archives.forEach((archive, archiveIndex) => {
      const archiveMs = toMillis(archive.createdAt);
      if (!archiveMs) return;
      const distanceMs = Math.abs(drawMs - archiveMs);
      if (distanceMs <= MATCH_WINDOW_MS) {
        pairs.push({
          resultIndex,
          archiveIndex,
          distanceMs,
          archiveAfterDraw: archiveMs >= drawMs,
        });
      }
    });
  });

  // Allocate the closest date pairs first so an older nearby archive cannot
  // consume a result that is much closer to a later archive.
  pairs.sort((a, b) =>
    a.distanceMs - b.distanceMs ||
    Number(b.archiveAfterDraw) - Number(a.archiveAfterDraw) ||
    a.resultIndex - b.resultIndex ||
    a.archiveIndex - b.archiveIndex
  );

  const archiveByResult = new Map();
  const usedArchives = new Set();
  const usedResults = new Set();
  pairs.forEach((pair) => {
    if (usedResults.has(pair.resultIndex) || usedArchives.has(pair.archiveIndex)) return;
    archiveByResult.set(pair.resultIndex, archives[pair.archiveIndex]);
    usedResults.add(pair.resultIndex);
    usedArchives.add(pair.archiveIndex);
  });
  return archiveByResult;
};

const applyArchiveMatches = (results, archives) => {
  const matchedArchives = matchResultsToArchives(results, archives);
  return results.map((result, index) => {
    const archive = matchedArchives.get(index);
    if (!archive) return result;

    const participants = getOfficialArchiveParticipants(archive);
    const matchedParticipants = participants
      .filter((participant) => participant.number === String(result.twoDigit).padStart(2, '0'))
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      ...result,
      claimedCount: participants.length,
      matchedCount: matchedParticipants.length,
      matchedParticipants,
    };
  });
};

const readCurrentSelections = async (db) => {
  const snapshot = await db.collection(SELECTIONS_COLLECTION).get();
  return snapshot.docs
    .map((document) => ({
      id: document.id,
      name: document.data().name || '',
      number: document.data().number || document.id,
      timestamp: timestampToIso(document.data().timestamp),
    }))
    .filter((selection) => String(selection.name).trim().toUpperCase() !== 'IL201');
};

export default async function handler(req, res) {
  if (req.method !== 'GET' && req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    const resetPassword = getRequiredEnv('RESET_PASSWORD');
    const db = getDb();

    if (req.method === 'GET') {
      const isPublicSummary = req.query?.public === '1' || req.query?.public === 'true';

      if (!isPublicSummary && getAdminPassword(req) !== resetPassword) {
        return res.status(401).json({ error: 'Invalid admin password' });
      }

      const snapshot = await db.collection(RESULTS_COLLECTION)
        .orderBy('drawDate', 'desc')
        .limit(50)
        .get();
      const rawResults = snapshot.docs.map(normalizeResult);
      const archiveSnapshot = await db.collection(ARCHIVES_COLLECTION).get();
      const archives = archiveSnapshot.docs.map((document) => ({
        id: document.id,
        ...document.data(),
      }));
      const enrichedResults = applyArchiveMatches(rawResults, archives);
      const results = enrichedResults.map((normalized) => {
        if (!isPublicSummary) return normalized;
        return {
          id: normalized.id,
          drawDate: normalized.drawDate,
          twoDigit: normalized.twoDigit,
          firstPrize: normalized.firstPrize,
          note: normalized.note,
        };
      });

      return res.status(200).json({
        ok: true,
        serverNow: new Date().toISOString(),
        results,
      });
    }

    let body;
    try {
      body = getRequestBody(req.body);
    } catch (error) {
      console.error('Invalid draw result request body', error);
      return res.status(400).json({ error: 'Invalid request body' });
    }

    if (body.password !== resetPassword) {
      return res.status(401).json({ error: 'Invalid admin password' });
    }

    const drawDate = normalizeText(body.drawDate, 10);
    const twoDigit = normalizeText(body.twoDigit, 2);
    const firstPrize = normalizeText(body.firstPrize, 6);
    const note = normalizeText(body.note, 200);

    if (!isValidDrawDate(drawDate) || !isValidTwoDigit(twoDigit) || !isValidFirstPrize(firstPrize)) {
      return res.status(400).json({ error: 'Invalid draw result' });
    }

    const resultRef = db.collection(RESULTS_COLLECTION).doc(drawDate);
    const existing = await resultRef.get();
    const [archiveSnapshot, existingResultsSnapshot] = await Promise.all([
      db.collection(ARCHIVES_COLLECTION).get(),
      db.collection(RESULTS_COLLECTION).get(),
    ]);
    const archives = archiveSnapshot.docs.map((document) => ({
      id: document.id,
      ...document.data(),
    }));
    const resultsForMatching = existingResultsSnapshot.docs
      .map(normalizeResult)
      .filter((result) => result.drawDate !== drawDate);
    resultsForMatching.push({ drawDate, twoDigit });
    const enrichedResultsForMatching = applyArchiveMatches(resultsForMatching, archives);
    const archivedResult = enrichedResultsForMatching.find((result) => result.drawDate === drawDate);

    const currentSelections = archivedResult
      ? []
      : await readCurrentSelections(db);
    const matchedParticipants = archivedResult
      ? archivedResult.matchedParticipants
      : currentSelections
        .filter((selection) => String(selection.number).padStart(2, '0') === twoDigit)
        .map((selection) => ({
          name: selection.name,
          number: String(selection.number).padStart(2, '0'),
          timestamp: selection.timestamp,
        }))
        .sort((a, b) => String(a.name).localeCompare(String(b.name)));
    const claimedCount = archivedResult
      ? archivedResult.claimedCount
      : currentSelections.length;

    await resultRef.set({
      drawDate,
      twoDigit,
      firstPrize,
      note,
      matchedCount: matchedParticipants.length,
      claimedCount,
      matchedParticipants,
      source: archivedResult ? 'manual-admin-archive' : 'manual-admin',
      createdAt: existing.exists ? existing.data().createdAt || admin.firestore.FieldValue.serverTimestamp() : admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    const saved = await resultRef.get();
    return res.status(200).json({
      ok: true,
      result: normalizeResult(saved),
    });
  } catch (error) {
    console.error('Draw results error', error);
    return res.status(500).json({ error: 'Server error' });
  }
}
