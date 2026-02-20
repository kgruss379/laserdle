import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class Wall implements GridObject {
    type: ObjectType = ObjectType.WALL;

    position: Vector;
    rotation: number = 0;

    constructor(position: Vector) {
        this.position = position;
    }

    interact(_position: Vector, _direction: Vector, _strength: number, _color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        // Walls absorb light, so return empty array
        return [];
    }
}
