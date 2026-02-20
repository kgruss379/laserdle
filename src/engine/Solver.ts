import { Grid } from './Grid';
import { Vector } from './Vector';
import { ObjectType } from './Object';



export class Solver {
    static solve(grid: Grid, inventory: { [key: string]: number }): { x: number, y: number, type: ObjectType, rotation?: number }[] | null {
        console.log("Solver (Multi-Laser Optimized) started...");

        // Find ALL Emitters
        const beams: BeamCursor[] = [];
        for (const obj of grid.objects.values()) {
            if (obj.type === ObjectType.LASER && obj.direction) {
                beams.push({
                    x: obj.position.x,
                    y: obj.position.y,
                    dirX: obj.direction.x,
                    dirY: obj.direction.y,
                    strength: 100,
                    color: (obj as any).color || '#ff0000',
                    wallsPassed: 0,
                    active: true,
                    id: beams.length // Unique ID for cache
                });
                // Single-Laser Only: Stop after finding the first one
                break;
            }
        }

        // Find Bosses (Targets)
        const bosses: { x: number, y: number }[] = [];
        for (const obj of grid.objects.values()) {
            if (obj.type === ObjectType.BOSS) {
                bosses.push({ x: obj.position.x, y: obj.position.y });
            }
        }

        const initialState: MultiSolveState = {
            beams: beams,
            mirrorsLeft: inventory[ObjectType.MIRROR] || 0,
            totalScore: 0,
            g: 0,
            actions: []
        };

        const queue: MultiSolveState[] = [initialState];

        // Cache: Key -> TotalScore
        const stateCache = new Map<string, number>();

        let maxScore = -1;
        let bestState: MultiSolveState | null = null;
        let iterations = 0;

        const MAX_ITERATIONS = 200000;

        while (queue.length > 0) {
            iterations++;
            if (iterations > MAX_ITERATIONS) {
                console.log("Solver: Hit Max Iterations");
                break;
            }

            // Sort by (g + h) ASC (Standard A*) for exploration
            // Sort by TotalScore DESC (Greedy)
            queue.sort((a, b) => {
                if (b.totalScore !== a.totalScore) return b.totalScore - a.totalScore;
                return a.g - b.g; // Tie-break with shorter path
            });

            const current = queue.shift()!;

            // 1. Check if all beams are done
            const activeBeams = current.beams.filter(b => b.active);
            if (activeBeams.length === 0) {
                if (current.totalScore > maxScore) {
                    maxScore = current.totalScore;
                    bestState = current;
                    // console.log(`Solver: New Max Score: ${maxScore} (Mirrors: ${current.mirrorsLeft})`);
                }
                continue;
            }

            // 2. Cache Check
            const sortedBeams = [...activeBeams].sort((a, b) => (a.x - b.x) || (a.y - b.y));
            const key = `${current.mirrorsLeft}|` + sortedBeams.map(b => `${b.x},${b.y},${b.dirX},${b.dirY},${b.strength},${b.color}`).join('|');

            if (stateCache.has(key)) {
                if (stateCache.get(key)! >= current.totalScore) {
                    continue; // Dominated
                }
            }
            stateCache.set(key, current.totalScore);

            // 3. Collect Decision Points
            const decisionSites: { x: number, y: number }[] = [];
            const nextBeams = current.beams.map(b => ({ ...b }));

            let accumulatedScore = current.totalScore;

            // Pre-calculate next moves / physics for this step
            for (let i = 0; i < nextBeams.length; i++) {
                const b = nextBeams[i];
                if (!b.active) continue;

                b.x += b.dirX;
                b.y += b.dirY;

                if (!grid.isValid(b.x, b.y)) {
                    b.active = false;
                    continue;
                }

                const obj = grid.getObjectAt(b.x, b.y);
                const virtualObj = current.actions.find(a => a.x === b.x && a.y === b.y);

                let effectiveType = obj ? obj.type : (virtualObj ? virtualObj.type : null);

                if (effectiveType === ObjectType.BOSS) {
                    let stepScore = b.strength;
                    if (b.color === '#800080') stepScore += 2; else stepScore -= 2;
                    if (stepScore > 0) accumulatedScore += stepScore;
                    b.active = false;
                    continue;
                }

                if (!effectiveType && current.mirrorsLeft > 0) {
                    // Check if unique site
                    if (!decisionSites.some(s => s.x === b.x && s.y === b.y)) {
                        decisionSites.push({ x: b.x, y: b.y });
                    }
                }
            }

            if (decisionSites.length === 0) {
                // No decisions, just evolve physics
                for (const b of nextBeams) {
                    if (!b.active) continue;

                    const obj = grid.getObjectAt(b.x, b.y);
                    const virtualObj = current.actions.find(a => a.x === b.x && a.y === b.y);
                    const effectiveType = obj ? obj.type : (virtualObj ? virtualObj.type : null);
                    const effectiveRot = obj ? (obj as any).rotation : (virtualObj ? virtualObj.rotation : null);

                    if (effectiveType === ObjectType.MIRROR || effectiveType === ObjectType.PRISM) {
                        const rotation = effectiveRot || 0;
                        const normal = rotation === 45 ? new Vector(-1, -1).normalize() : new Vector(-1, 1).normalize();
                        const d = new Vector(b.dirX, b.dirY);
                        const dot = d.dot(normal);
                        const r = d.sub(normal.mult(2 * dot));
                        // Clean
                        if (Math.abs(r.x) < 0.01) r.x = 0; if (Math.abs(r.x) > 0.9) r.x = Math.sign(r.x);
                        if (Math.abs(r.y) < 0.01) r.y = 0; if (Math.abs(r.y) > 0.9) r.y = Math.sign(r.y);

                        b.dirX = r.x;
                        b.dirY = r.y;

                        if (effectiveType === ObjectType.PRISM) {
                            b.strength /= 2;
                        } else {
                            b.strength -= 2;
                        }
                    } else if (effectiveType === ObjectType.WALL) {
                        if (b.color === '#00ff00' && b.wallsPassed < 1) {
                            b.wallsPassed++;
                            b.strength -= 2;
                        } else {
                            b.active = false;
                        }
                    } else {
                        if (b.color === '#800080') b.strength += 2; else b.strength -= 2;
                        if (effectiveType === ObjectType.AMPLIFIER) b.strength += 50;
                        if (effectiveType === ObjectType.FILTER) b.color = (obj as any).color;
                    }

                    if (b.strength <= 0) b.active = false;
                }

                queue.push({
                    beams: nextBeams,
                    mirrorsLeft: current.mirrorsLeft,
                    totalScore: accumulatedScore,
                    g: current.g + 1,
                    actions: current.actions
                });
            } else {
                // Branching
                const site = decisionSites[0];

                const makeBranch = (action: { x: number, y: number, type: ObjectType, rotation: number } | null) => {
                    const branchBeams = current.beams.map(b => ({ ...b }));
                    let branchScore = current.totalScore;

                    const nextActions = action ? [...current.actions, action] : current.actions;
                    const mirrorsLeft = action ? current.mirrorsLeft - 1 : current.mirrorsLeft;

                    for (const b of branchBeams) {
                        if (!b.active) continue;
                        b.x += b.dirX; b.y += b.dirY;
                        if (!grid.isValid(b.x, b.y)) { b.active = false; continue; }

                        const realObj = grid.getObjectAt(b.x, b.y);
                        const virtObj = nextActions.find(a => a.x === b.x && a.y === b.y);

                        let type = realObj ? realObj.type : (virtObj ? virtObj.type : null);
                        let rot = realObj ? (realObj as any).rotation : (virtObj ? virtObj.rotation : null);

                        if (type === ObjectType.BOSS) {
                            let s = b.strength;
                            if (b.color === '#800080') s += 2; else s -= 2;
                            if (s > 0) branchScore += s;
                            b.active = false;
                            continue;
                        }

                        if (type === ObjectType.MIRROR || type === ObjectType.PRISM) {
                            const rotation = rot || 0;
                            const normal = rotation === 45 ? new Vector(-1, -1).normalize() : new Vector(-1, 1).normalize();
                            const d = new Vector(b.dirX, b.dirY);
                            const dot = d.dot(normal);
                            const r = d.sub(normal.mult(2 * dot));
                            if (Math.abs(r.x) < 0.01) r.x = 0; if (Math.abs(r.x) > 0.9) r.x = Math.sign(r.x);
                            if (Math.abs(r.y) < 0.01) r.y = 0; if (Math.abs(r.y) > 0.9) r.y = Math.sign(r.y);
                            b.dirX = r.x; b.dirY = r.y;
                            if (type === ObjectType.PRISM) b.strength /= 2; else b.strength -= 2;
                        } else if (type === ObjectType.WALL) {
                            if (b.color === '#00ff00' && b.wallsPassed < 1) { b.wallsPassed++; b.strength -= 2; }
                            else b.active = false;
                        } else {
                            if (b.color === '#800080') b.strength += 2; else b.strength -= 2;
                            if (type === ObjectType.AMPLIFIER) b.strength += 50;
                            if (type === ObjectType.FILTER) b.color = (realObj as any).color;
                        }
                        if (b.strength <= 0) b.active = false;
                    }

                    queue.push({
                        beams: branchBeams,
                        mirrorsLeft: mirrorsLeft,
                        totalScore: branchScore,
                        g: current.g + 1,
                        actions: nextActions
                    });
                };

                // Options
                makeBranch(null);

                const isOccupied = current.actions.some(a => a.x === site.x && a.y === site.y);
                if (current.mirrorsLeft > 0 && !isOccupied) {
                    makeBranch({ x: site.x, y: site.y, type: ObjectType.MIRROR, rotation: 45 });
                    makeBranch({ x: site.x, y: site.y, type: ObjectType.MIRROR, rotation: 135 });
                }
            }
        }

        console.log(`Solver finished. Iterations: ${iterations}, Max Score: ${maxScore}`);
        return bestState ? bestState.actions : null;
    }
}

interface BeamCursor {
    x: number; y: number;
    dirX: number; dirY: number;
    strength: number; color: string;
    wallsPassed: number;
    active: boolean;
    id: number;
}

interface MultiSolveState {
    beams: BeamCursor[];
    mirrorsLeft: number;
    totalScore: number;
    g: number;
    actions: { x: number, y: number, type: ObjectType, rotation?: number }[];
}
