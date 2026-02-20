import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class LaserEmitter implements GridObject {
    type: ObjectType = ObjectType.LASER;

    position: Vector;
    rotation: number;
    direction: Vector;
    color: string;

    constructor(position: Vector, direction: Vector, color: string = '#ff0000') {
        this.position = position;
        this.direction = direction;
        this.color = color;

        // Map direction to rotation for visualization
        if (direction.x === 1) this.rotation = 0;
        else if (direction.y === 1) this.rotation = 90;
        else if (direction.x === -1) this.rotation = 180;
        else if (direction.y === -1) this.rotation = 270;
        else this.rotation = 0;
    }

    interact(position: Vector, direction: Vector, strength: number, color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        // Emitters are transparent to other lasers
        return [{ origin: position, direction: direction, strength: strength, color: color }];
    }
}
