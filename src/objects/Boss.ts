import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class Boss implements GridObject {
    type: ObjectType = ObjectType.BOSS;

    position: Vector; // Top-left coordinate
    rotation: number = 0;
    color: string = '#800080'; // Purple boss

    constructor(position: Vector) {
        this.position = position;
    }

    // Boss is 2x2
    get width(): number { return 2; }
    get height(): number { return 2; }

    interact(_position: Vector, _direction: Vector, _strength: number, _color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        // Absorbs laser
        return [];
    }
}
