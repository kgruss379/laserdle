import { Grid } from './Grid';
import { Vector } from './Vector';

import { ObjectType } from './Object';

export interface LaserSegment {
    start: Vector;
    end: Vector;
    strength: number;
    color: string;
}

interface Beam {
    start: Vector;
    direction: Vector;
    strength: number;
    color: string;
    wallsPassed: number;
}

export class Laser {
    origin: Vector;
    direction: Vector;
    color: string;

    constructor(origin: Vector, direction: Vector, color: string = '#ff0000') {
        this.origin = origin;
        this.direction = direction;
        this.color = color;
    }

    calculatePath(grid: Grid): LaserSegment[] {
        const segments: LaserSegment[] = [];
        const queue: Beam[] = [{ start: this.origin, direction: this.direction, strength: 100.0, color: this.color, wallsPassed: 0 }];

        // To prevent infinite loops with mirrors facing each other
        let totalSegments = 0;
        const MAX_SEGMENTS = 1000;

        while (queue.length > 0 && totalSegments < MAX_SEGMENTS) {
            const beam = queue.shift()!;
            let currentPos = beam.start.clone();
            let currentDir = beam.direction.clone();
            let currentStrength = beam.strength;
            let currentColor = beam.color;
            let currentWallsPassed = beam.wallsPassed;

            // Raycast loop for this beam
            let hit = false;
            let hitPos = currentPos.clone();

            let stepCount = 0;
            const MAX_STEPS = 100;

            while (stepCount < MAX_STEPS) {
                // Decay logic: -2 per tile
                // check if strength is <= 0, if so, stop beam?
                if (currentStrength <= 0) {
                    break;
                }

                stepCount++;
                const nextPos = hitPos.add(currentDir);

                // Apply decay/gain for traveling this tile
                if (currentColor === '#800080') {
                    currentStrength += 2;
                } else {
                    currentStrength -= 2;
                }

                if (currentStrength <= 0) currentStrength = 0;

                if (!grid.isValid(nextPos.x, nextPos.y)) {
                    // Hit wall (Bounds)
                    segments.push({ start: currentPos, end: nextPos, strength: currentStrength, color: currentColor });
                    totalSegments++;
                    hit = true;
                    break;
                }

                const obj = grid.getObjectAt(nextPos.x, nextPos.y);
                if (obj) {
                    if (obj.type === ObjectType.WALL && currentColor === '#00ff00' && currentWallsPassed < 1) {
                        // Green Laser Logic: Pass through
                        currentWallsPassed++;
                        // Just continue, but ensure we don't break
                        // The Advance logic below will handle the segment push and position update
                    } else {
                        // Hit object (Stop & Interact)
                        console.log(`Laser hit ${obj.type} at ${nextPos.x},${nextPos.y}`);
                        segments.push({ start: currentPos, end: nextPos, strength: currentStrength, color: currentColor });
                        totalSegments++;

                        if (currentStrength > 0) {
                            const newBeams = obj.interact(nextPos, currentDir, currentStrength, currentColor);
                            for (const nb of newBeams) {
                                if (totalSegments < MAX_SEGMENTS) {
                                    queue.push({ start: nb.origin, direction: nb.direction, strength: nb.strength, color: nb.color, wallsPassed: currentWallsPassed });
                                }
                            }
                        }
                        hit = true;
                        break;
                    }
                }

                hitPos = nextPos;

                segments.push({ start: currentPos, end: nextPos, strength: currentStrength, color: currentColor });
                totalSegments++;
                currentPos = nextPos;

                if (!hit) {
                    // Loop finished without hit
                }
            }
        }

        return segments;
    }
}

