import admin from 'firebase-admin';

const RESULTS_COLLECTION = 'draw_results';
const ARCHIVES_COLLECTION = 'round_archives';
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
    archiveId: data.archiveId || '',
    archiveStatus: data.archiveStatus || (data.archiveId ? 'linked' : 'unlinked'),
    firstPrize: data.firstPrize || '',
    note: data.note || '',
    matchedCount: Number.isFinite(data.matchedCount) ? data.matchedCount : null,
    claimedCount: Number.isFinite(data.claimedCount) ? data.claimedCount : null,
    matchedParticipants: Array.isArray(data.matchedParticipants) ? data.matchedParticipants : [],
    createdAt: timestampToIso(data.createdAt),
    updatedAt: timestampToIso(data.updatedAt),
  };
};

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

const enrichResultsFromExplicitArchives = (results, archives) => {
  const archivesById = new Map(archives.map((archive) => [archive.id, archive]));
  const archiveUseCounts = new Map();
  results.forEach((result) => {
    if (result.archiveId) {
      archiveUseCounts.set(result.archiveId, (archiveUseCounts.get(result.archiveId) || 0) + 1);
    }
  });

  return results.map((result) => {
    if (!result.archiveId) {
      return {
        ...result,
        archiveStatus: 'unlinked',
        matchedCount: null,
        claimedCount: null,
        matchedParticipants: [],
      };
    }

    if ((archiveUseCounts.get(result.archiveId) || 0) > 1) {
      return {
        ...result,
        archiveStatus: 'duplicate-link',
        matchedCount: null,
        claimedCount: null,
        matchedParticipants: [],
      };
    }

    const archive = archivesById.get(result.archiveId);
    if (!archive) {
      return {
        ...result,
        archiveStatus: 'missing-archive',
        matchedCount: null,
        claimedCount: null,
        matchedParticipants: [],
      };
    }

    const participants = getOfficialArchiveParticipants(archive);
    const winningNumber = String(result.twoDigit || '').padStart(2, '0');
    const matchedParticipants = participants
      .filter((participant) => participant.number === winningNumber)
      .sort((a, b) => a.name.localeCompare(b.name));

    return {
      ...result,
      archiveStatus: 'linked',
      matchedCount: matchedParticipants.length,
      claimedCount: participants.length,
      matchedParticipants,
    };
  });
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
      const enrichedResults = enrichResultsFromExplicitArchives(rawResults, archives);
      const results = enrichedResults.map((normalized) => {
        if (!isPublicSummary) return normalized;
        return {
          id: normalized.id,
          drawDate: normalized.drawDate,
          twoDigit: normalized.twoDigit,
          archiveId: normalized.archiveId,
          archiveStatus: normalized.archiveStatus,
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
    const archiveId = normalizeText(body.archiveId, 160);

    if (!isValidDrawDate(drawDate) || !isValidTwoDigit(twoDigit) || !isValidFirstPrize(firstPrize) || !archiveId) {
      return res.status(400).json({ error: 'Draw date, two-digit result, and archive selection are required' });
    }

    const resultRef = db.collection(RESULTS_COLLECTION).doc(drawDate);
    const [existing, archiveSnapshot, existingResultsSnapshot] = await Promise.all([
      resultRef.get(),
      db.collection(ARCHIVES_COLLECTION).doc(archiveId).get(),
      db.collection(RESULTS_COLLECTION).get(),
    ]);

    if (!archiveSnapshot.exists) {
      return res.status(400).json({ error: 'Selected archive does not exist' });
    }

    const duplicateArchiveResult = existingResultsSnapshot.docs.find((document) => (
      document.id !== drawDate && document.data().archiveId === archiveId
    ));
    if (duplicateArchiveResult) {
      return res.status(409).json({
        error: 'Archive already linked to another draw result',
        existingDrawDate: duplicateArchiveResult.data().drawDate || duplicateArchiveResult.id,
      });
    }

    const archive = { id: archiveSnapshot.id, ...archiveSnapshot.data() };
    const participants = getOfficialArchiveParticipants(archive);
    const matchedParticipants = participants
      .filter((participant) => participant.number === twoDigit)
      .sort((a, b) => a.name.localeCompare(b.name));

    await resultRef.set({
      drawDate,
      twoDigit,
      archiveId,
      archiveStatus: 'linked',
      firstPrize,
      note,
      matchedCount: matchedParticipants.length,
      claimedCount: participants.length,
      matchedParticipants,
      source: 'manual-admin-explicit-archive',
      createdAt: existing.exists ? existing.data().createdAt || admin.firestore.FieldValue.serverTimestamp() : admin.firestore.FieldValue.serverTimestamp(),
      updatedAt: admin.firestore.FieldValue.serverTimestamp(),
    }, { merge: true });

    const saved = await resultRef.get();
    return res.status(200).json({
      ok: true,
      result: {
        ...normalizeResult(saved),
        archiveStatus: 'linked',
        matchedCount: matchedParticipants.length,
        claimedCount: participants.length,
        matchedParticipants,
      },
    });
  } catch (error) {
    console.error('Draw results error', error);
    return res.status(500).json({ error: 'Server error' });
  }
}
