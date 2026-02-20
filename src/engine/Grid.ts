import type { GridObject } from './Object';
import { ObjectType } from './Object';
import { Vector } from './Vector';
import { Mirror } from '../objects/Mirror';
import { Prism } from '../objects/Prism';
import { Wall } from '../objects/Wall';
import { LaserEmitter } from '../objects/LaserEmitter';
import { Amplifier } from '../objects/Amplifier';
import { Boss } from '../objects/Boss';
import { Filter } from '../objects/Filter';


export class Grid {
    width: number = 20;
    height: number = 20;
    objects: Map<string, GridObject> = new Map();

    constructor() { }

    // Convert x, y to a string key "x,y"
    private getKey(x: number, y: number): string {
        return `${Math.round(x)},${Math.round(y)}`;
    }

    isValid(x: number, y: number): boolean {
        return x >= 0 && x < this.width && y >= 0 && y < this.height;
    }

    // Place an object at specific grid coordinates
    placeObject(obj: GridObject): boolean {
        let w = 1;
        let h = 1;

        // Check for specific multi-cell objects or property
        if (obj.type === 'BOSS') {
            w = 2;
            h = 2;
        }

        // 1. Check bounds and overlap
        for (let dx = 0; dx < w; dx++) {
            for (let dy = 0; dy < h; dy++) {
                const x = obj.position.x + dx;
                const y = obj.position.y + dy;

                if (!this.isValid(x, y)) {
                    console.warn(`Grid: Placement out of bounds at ${x},${y}`);
                    return false;
                }
                if (this.getObjectAt(x, y)) {
                    console.warn(`Grid: Placement overlap at ${x},${y}`);
                    return false;
                }
            }
        }

        // 2. Place object references
        for (let dx = 0; dx < w; dx++) {
            for (let dy = 0; dy < h; dy++) {
                const x = obj.position.x + dx;
                const y = obj.position.y + dy;
                this.objects.set(this.getKey(x, y), obj);
            }
        }

        console.log(`Grid: Placed ${obj.type} at ${obj.position.x},${obj.position.y} (Size ${w}x${h})`);
        return true;
    }

    // Get object at specific grid coordinates
    getObjectAt(x: number, y: number): GridObject | undefined {
        const key = this.getKey(x, y);
        const obj = this.objects.get(key);
        return obj;
    }

    serialize(): string {
        const uniqueObjects = new Set<GridObject>();
        for (const obj of this.objects.values()) {
            uniqueObjects.add(obj);
        }

        const data = Array.from(uniqueObjects).map(obj => ({
            type: obj.type,
            x: obj.position.x,
            y: obj.position.y,
            rotation: obj.rotation,
            direction: obj.direction ? { x: obj.direction.x, y: obj.direction.y } : undefined,
            color: (obj as any).color,
            locked: (obj as any).locked
        }));

        return JSON.stringify(data);
    }

    static deserialize(json: string): Grid {
        const grid = new Grid();
        try {
            const data = JSON.parse(json);
            for (const item of data) {
                let obj: GridObject | null = null;
                const pos = new Vector(item.x, item.y);

                switch (item.type) {
                    case ObjectType.MIRROR:
                        obj = new Mirror(pos, item.rotation);
                        break;
                    case ObjectType.PRISM:
                        obj = new Prism(pos, item.rotation);
                        break;
                    case ObjectType.WALL:
                        obj = new Wall(pos);
                        break;
                    case ObjectType.LASER:
                        const dir = item.direction ? new Vector(item.direction.x, item.direction.y) : new Vector(1, 0);
                        obj = new LaserEmitter(pos, dir);
                        break;
                    case ObjectType.AMPLIFIER:
                        obj = new Amplifier(pos);
                        break;
                    case ObjectType.BOSS:
                        obj = new Boss(pos);
                        break;
                    case ObjectType.FILTER:
                        obj = new Filter(pos);
                        if (item.color) (obj as Filter).color = item.color;
                        break;
                }

                if (obj) {
                    if (item.locked) obj.locked = true;
                    // Restore other properties if needed
                    if (item.color && item.type !== ObjectType.FILTER) (obj as any).color = item.color;

                    grid.placeObject(obj);
                }
            }
        } catch (e) {
            console.error("Failed to deserialize grid", e);
        }
        return grid;
    }
}
