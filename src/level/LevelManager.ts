export interface LevelData {
    id: string;
    title: string;
    author: string;
    gridData: string; // JSON string of objects
    mirrorLimit: number;
    stats: {
        plays: number;
        wins: number;
    };
    createdAt: number;
}

export class LevelManager {
    private static STORAGE_KEY = 'laserdle_levels';

    static getLevels(): LevelData[] {
        const raw = localStorage.getItem(this.STORAGE_KEY);
        if (!raw) return [];
        try {
            return JSON.parse(raw);
        } catch (e) {
            console.error("Failed to parse levels", e);
            return [];
        }
    }

    static saveLevel(level: LevelData): void {
        const levels = this.getLevels();
        // Update if exists, else properties
        const idx = levels.findIndex(l => l.id === level.id);
        if (idx >= 0) {
            levels[idx] = level;
        } else {
            levels.push(level);
        }
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(levels));
    }

    static deleteLevel(id: string): void {
        const levels = this.getLevels().filter(l => l.id !== id);
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(levels));
    }

    static createId(): string {
        return Math.random().toString(36).substr(2, 9);
    }
}
