# Laser Puzzle Game

A TypeScript-based puzzle game where you manipulate lasers using mirrors, prisms, and more to defeat the Boss!

## How to Play
1.  **Objective**: Maximize your score by hitting the boss. The higher the score, the better.
2.  **Controls**:
    -   **Left Click**: Place selected object.
    -   **Right Click**: Remove an object (Mirrors/Prisms only in Play Mode).
    -   **Click Existing Object**: Rotate (Mirrors) or Change Color (Filters).
3.  **Objects**:
    -   **Mirror**: Reflects laser 90 degrees.
    -   **Prism**: Splits laser into two weaker beams (90 deg).
    -   **Amplifier**: Boosts laser strength (+50).
    -   **Filter**: Changes laser color. Clicking a filter cycles through Red, Green, Blue, and Purple.
    -   **Wall**: Blocks laser (Green laser can pass once).
    -   **Boss**: The target! Hit it with a strong beam to score points.

## Game Mechanics & Colors
The color of the laser matters!
-   **Red / Blue**: Standard behavior. Decays in strength over distance (-2 per tile).
-   **Green (#00ff00)**: Can pass through **1 Wall** without stopping!
-   **Purple (#800080)**: **Gains Strength** as it travels (+2 per tile) instead of decaying. Perfect for long-distance shots at the Boss!

## Editor Mode
-   Check "Editor Mode" to unlock unrestricted placement.
-   Place "Locked" objects (cannot be removed by player in Play Mode).
-   Right-click deletes ANY object.
-   Set Inventory Limits for the player.

## The Solver
Stuck? Click **Solve (Optimal)**!
-   The AI uses an A* pathfinding algorithm to find the shortest path to the boss using your available inventory.
-   It respects walls, limits, and can even rotate the starting laser if it's unlocked!

## Development
### Setup
```bash
npm install
```

### Run Locally
```bash
npm run dev
```

### Build
```bash
npm run build
```
