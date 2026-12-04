// Firebase Cloud Function behind /api/guide (see the rewrite in firebase.json).
// The Gemini key is a Secret Manager secret: firebase functions:secrets:set GEMINI_API_KEY
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';
import { answer } from './guide.js';

const GEMINI_API_KEY = defineSecret('GEMINI_API_KEY');

export const guide = onRequest(
  { region: 'europe-west1', secrets: [GEMINI_API_KEY], maxInstances: 5, timeoutSeconds: 60, memory: '256MiB' },
  async (req, res) => {
    if (req.method !== 'POST') {
      res.status(405).json({ error: 'Méthode non autorisée (POST attendu).' });
      return;
    }
    const ip = (req.headers['x-forwarded-for'] || req.ip || '').toString().split(',')[0].trim();
    const out = await answer(req.body, { apiKey: GEMINI_API_KEY.value(), ip });
    res.status(out.status).json(out.body);
  },
);
