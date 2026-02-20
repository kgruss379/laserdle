import * as functions from 'firebase-functions';
import * as admin from 'firebase-admin';

admin.initializeApp();
const db = admin.firestore();

interface MirrorLayout {
    x: number;
    y: number;
    rotation: number;
}

interface ScoreData {
    levelId: string;
    totalScore: number;
    mirrorLayout: MirrorLayout[];
    playerName: string;
    submittedAt: admin.firestore.Timestamp;
}

export const submitScore = functions.https.onRequest(async (req, res) => {
    // 1. CORS Headers
    res.set('Access-Control-Allow-Origin', '*');
    if (req.method === 'OPTIONS') {
        res.set('Access-Control-Allow-Methods', 'POST');
        res.set('Access-Control-Allow-Headers', 'Content-Type');
        res.status(204).send('');
        return;
    }

    if (req.method !== 'POST') {
        res.status(405).send('Method Not Allowed');
        return;
    }

    try {
        const data = req.body;

        // 2. Validate Data
        if (!data.levelId || typeof data.totalScore !== 'number' || !Array.isArray(data.mirrorLayout)) {
            res.status(400).send('Invalid request body');
            return;
        }

        const scoreEntry: ScoreData = {
            levelId: data.levelId,
            totalScore: data.totalScore,
            mirrorLayout: data.mirrorLayout,
            playerName: data.playerName || 'Anonymous',
            submittedAt: admin.firestore.Timestamp.now()
        };

        // 3. Save to Firestore
        const docRef = await db.collection('daily_scores').add(scoreEntry);

        res.status(200).json({ success: true, id: docRef.id });
    } catch (error) {
        console.error('Error saving score:', error);
        res.status(500).send('Internal Server Error');
    }
});
