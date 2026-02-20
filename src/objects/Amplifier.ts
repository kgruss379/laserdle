import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class Amplifier implements GridObject {
    type: ObjectType = ObjectType.AMPLIFIER;

    position: Vector;
    rotation: number = 0;

    constructor(position: Vector) {
        this.position = position;
    }

    interact(_position: Vector, direction: Vector, strength: number, color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        // Pass through in same direction, double strength
        return [{
            origin: this.position,
            direction: direction,
            strength: strength + 50,
            color: color
        }];
    }
}
