

export interface ScoreSubmission {
    levelId: string;
    totalScore: number;
    mirrorLayout: { x: number, y: number, rotation: number }[];
    playerName?: string;
}

export class ScoreService {
    // Replace with actual URL
    private static FUNCTION_URL = 'https://us-central1-YOUR-PROJECT.cloudfunctions.net/submitScore';

    static async submitScore(submission: ScoreSubmission): Promise<boolean> {
        try {
            const response = await fetch(this.FUNCTION_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify(submission),
            });

            if (!response.ok) {
                console.error(`Score submission failed: ${response.statusText}`);
                return false;
            }

            const result = await response.json();
            console.log('Score submitted successfully:', result);
            return true;
        } catch (error) {
            console.error('Error submitting score:', error);
            return false;
        }
    }
}
