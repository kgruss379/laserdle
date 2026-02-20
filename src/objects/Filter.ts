import type { GridObject } from '../engine/Object';
import { ObjectType } from '../engine/Object';
import { Vector } from '../engine/Vector';

export class Filter implements GridObject {
    type: ObjectType = ObjectType.FILTER;

    position: Vector;
    rotation: number = 0;
    color: string;

    // Available colors to cycle through
    static COLORS = ['#00ff00', '#ffff00', '#ff0000', '#ff00ff', '#00ffff'];

    constructor(position: Vector, color: string = '#0000ff') {
        this.position = position;
        this.color = color;
    }

    interact(_position: Vector, direction: Vector, strength: number, _color: string): { origin: Vector, direction: Vector, strength: number, color: string }[] {
        // Pass through in same direction, same strength, BUT change color to Filter's color
        return [{
            origin: this.position,
            direction: direction,
            strength: strength,
            color: this.color
        }];
    }

    cycleColor() {
        const currentIndex = Filter.COLORS.indexOf(this.color);
        const nextIndex = (currentIndex + 1) % Filter.COLORS.length;
        this.color = Filter.COLORS[nextIndex];
    }
}
