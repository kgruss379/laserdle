import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class Mirror implements GridObject {
    type: ObjectType = ObjectType.MIRROR;

    position: Vector;
    rotation: number; // 45 or 135
    locked: boolean = false;

    constructor(position: Vector, rotation: number) {
        this.position = position;
        this.rotation = rotation;
    }

    getNormal(): Vector {
        if (this.rotation === 45) return new Vector(-1, -1).normalize();
        else return new Vector(-1, 1).normalize();
    }

    interact(_position: Vector, direction: Vector, strength: number, color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        const normal = this.getNormal();
        const dot = direction.dot(normal);

        const reflect = direction.sub(normal.mult(2 * dot));

        // Clean up precision
        if (Math.abs(reflect.x) < 1e-10) reflect.x = 0;
        if (Math.abs(reflect.y) < 1e-10) reflect.y = 0;
        if (Math.abs(reflect.x - 1) < 1e-10) reflect.x = 1;
        if (Math.abs(reflect.y - 1) < 1e-10) reflect.y = 1;
        if (Math.abs(reflect.x + 1) < 1e-10) reflect.x = -1;
        if (Math.abs(reflect.y + 1) < 1e-10) reflect.y = -1;

        // Reflect
        return [{
            origin: this.position,
            direction: reflect,
            strength: strength,
            color: color
        }];
    }
}
