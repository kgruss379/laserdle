import { Vector } from './Vector';

export const ObjectType = {
    MIRROR: 'MIRROR',
    PRISM: 'PRISM',
    LASER: 'LASER',
    WALL: 'WALL',
    AMPLIFIER: 'AMPLIFIER',
    BOSS: 'BOSS',
    FILTER: 'FILTER',
} as const;

export type ObjectType = typeof ObjectType[keyof typeof ObjectType];

export interface GridObject {
    type: ObjectType;
    position: Vector; // Grid coordinates (Top-left for multi-cell)
    rotation: number;
    direction?: Vector;
    color?: string; // Hex code or name. Default 'red'.
    locked?: boolean; // If true, cannot be moved or deleted by player

    // Method to handle laser interaction
    // Returns an array of outgoing vectors
    interact(incomingVector: Vector, incomingDirection: Vector, strength: number, color: string): { origin: Vector, direction: Vector, strength: number, color: string }[];
}
