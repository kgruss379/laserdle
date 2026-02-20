import { Grid } from './engine/Grid';
import { Laser } from './engine/Laser';
import { Vector } from './engine/Vector';
import type { GridObject } from './engine/Object';
import { ObjectType } from './engine/Object';
import { Mirror } from './objects/Mirror';
import { Prism } from './objects/Prism';
import { LaserEmitter } from './objects/LaserEmitter';
import { Wall } from './objects/Wall';
import { Amplifier } from './objects/Amplifier';
import { Boss } from './objects/Boss';
import { Filter } from './objects/Filter';
import { Solver } from './engine/Solver';
import { LevelManager } from './level/LevelManager';
import type { LevelData } from './level/LevelManager';
import { ScoreService } from './services/ScoreService';

// --- Global State ---
const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
const ctx = canvas.getContext('2d')!;
const scoreDisplay = document.getElementById('score-display')!;
const bgCanvas = document.getElementById('bgCanvas') as HTMLCanvasElement;
const bgCtx = bgCanvas.getContext('2d')!;

// Game Constants
const GRID_SIZE = 20;
const CELL_SIZE = 30; // pixels

canvas.width = GRID_SIZE * CELL_SIZE;
canvas.height = GRID_SIZE * CELL_SIZE;

let grid = new Grid();
let currentLevel: LevelData | null = null;
let gameMode: 'EDITOR' | 'PLAYER' = 'EDITOR';
let selectedTool: ObjectType | 'DELETE' | 'NONE' = 'NONE';
const inventory = { [ObjectType.MIRROR]: 0 }; // Initialize 0

// --- View Management ---

function switchView(view: 'BROWSER' | 'GAME') {
  const browser = document.getElementById('view-browser')!;
  const game = document.getElementById('view-game')!;

  if (view === 'BROWSER') {
    browser.classList.remove('hidden');
    game.classList.add('hidden');
    renderBrowser();
  } else {
    browser.classList.add('hidden');
    game.classList.remove('hidden');
  }
}

function setGameMode(mode: 'EDITOR' | 'PLAYER') {
  gameMode = mode;
  const editorUI = document.getElementById('editor-ui')!;
  const playerUI = document.getElementById('player-ui')!;
  const chkEditor = document.getElementById('chk-editor-mode') as HTMLInputElement;

  if (mode === 'EDITOR') {
    editorUI.classList.remove('hidden');
    playerUI.classList.add('hidden');
    chkEditor.checked = true;
    document.getElementById('btn-player-solve')?.classList.add('hidden'); // Ensure hidden
    // In editor, inventory is unlimited (handled by logic), but display infinity?
  } else {
    editorUI.classList.add('hidden');
    playerUI.classList.remove('hidden');
    chkEditor.checked = false;
    // Reset inventory to level limit
    if (currentLevel) {
      inventory[ObjectType.MIRROR] = currentLevel.mirrorLimit;
    }
    // Ensure "Mirror" button is active
    document.getElementById('btn-player-mirror')?.classList.add('active');
  }
  updateUI();
}

// --- Browser Logic ---

function renderBrowser() {
  const container = document.getElementById('level-grid')!;
  container.innerHTML = '';

  const levels = LevelManager.getLevels();

  if (levels.length === 0) {
    container.innerHTML = '<div style="color:#888; text-align:center; grid-column:1/-1;">No levels found. Create one!</div>';
    return;
  }

  levels.forEach(level => {
    const card = document.createElement('div');
    card.className = 'level-card';
    card.innerHTML = `
            <h3>${level.title}</h3>
            <p>by ${level.author}</p>
            <div class="level-stats">
                Limit: ${level.mirrorLimit} Mirrors<br>
                Plays: ${level.stats.plays} | Wins: ${level.stats.wins}
            </div>
            <div class="level-actions" style="margin-top:10px; display:flex; gap:10px;">
                <button class="btn-play" style="flex:1; background:#4a4;">▶ Play</button>
                <button class="btn-edit" style="flex:1; background:#44a;">✏️ Edit</button>
            </div>
        `;

    // Bind specific buttons
    const btnPlay = card.querySelector('.btn-play');
    const btnEdit = card.querySelector('.btn-edit');

    btnPlay?.addEventListener('click', (e) => {
      e.stopPropagation();
      loadLevel(level, 'PLAYER');
    });

    btnEdit?.addEventListener('click', (e) => {
      e.stopPropagation();
      loadLevel(level, 'EDITOR');
    });

    container.appendChild(card);
  });
}

function loadLevel(level: LevelData, mode: 'PLAYER' | 'EDITOR') {
  currentLevel = level;
  // Deserialize grid
  grid = Grid.deserialize(level.gridData);

  // Switch to Mode
  switchView('GAME');
  setGameMode(mode);

  document.getElementById('game-title')!.innerHTML = `<h1>${level.title}</h1><div id="level-info">by ${level.author} (${mode})</div>`;

  // Reset Inventory
  if (mode === 'PLAYER') {
    inventory[ObjectType.MIRROR] = level.mirrorLimit;

    // Increment Play Count only for PLAYERS
    level.stats.plays++;
    LevelManager.saveLevel(level);
  } else {
    // EDITOR mode: Unlimited (or 0 but ignored by logic)
    inventory[ObjectType.MIRROR] = 0;
  }

  updateUI();
}

function createNewLevel() {
  currentLevel = null;
  grid = new Grid();
  // Default objects
  grid.placeObject(new LaserEmitter(new Vector(0, 0), new Vector(1, 0)));

  switchView('GAME');
  setGameMode('EDITOR');

  document.getElementById('game-title')!.innerHTML = `<h1>New Level</h1><div id="level-info">Level Editor</div>`;
  updateUI();
}

// --- Editor Logic ---

function publishLevel() {
  // 1. Serialize Grid
  const gridData = grid.serialize();

  // 2. Prompt for Metadata
  const title = prompt("Enter Level Title:", "My Laser Level");
  if (!title) return;

  const author = prompt("Enter Author Name:", "Anonymous");
  if (!author) return;

  const limitInput = document.getElementById('input-limit-mirror') as HTMLInputElement;
  const limit = parseInt(limitInput.value) || 5;

  const newLevel: LevelData = {
    id: LevelManager.createId(),
    title: title,
    author: author,
    gridData: gridData,
    mirrorLimit: limit,
    stats: { plays: 0, wins: 0 },
    createdAt: Date.now()
  };

  LevelManager.saveLevel(newLevel);
  alert(`Level "${title}" published!`);
  switchView('BROWSER');
}

// --- Player Logic ---

// --- Player Logic ---
// Win condition handled in UI submit for now


// --- Interaction Logic ---

// UI Setup
const buttons = {
  'btn-mirror': ObjectType.MIRROR,
  'btn-prism': ObjectType.PRISM,
  'btn-amplifier': ObjectType.AMPLIFIER,
  'btn-filter': ObjectType.FILTER,
  'btn-laser': ObjectType.LASER,
  'btn-wall': ObjectType.WALL,
  'btn-boss': ObjectType.BOSS,
  'btn-delete': 'DELETE',
  // Player Buttons
  'btn-player-reset': 'RESET',
  'btn-player-submit': 'SUBMIT',
  'btn-player-mirror': ObjectType.MIRROR // Add binding for visual feedback
};

// Bind Toolbar
for (const [id, tool] of Object.entries(buttons)) {
  const btn = document.getElementById(id);
  if (btn) {
    btn.addEventListener('click', (e) => {
      if (tool === 'RESET') {
        resetMirrors();
      } else if (tool === 'SUBMIT') {
        const score = parseInt(scoreDisplay.innerText.replace('Score: ', '')) || 0;

        // Simple alert for now
        alert(`Level Complete! Score: ${score}`);

        if (currentLevel) {
          // 1. Update Local Stats
          currentLevel.stats.wins++;
          LevelManager.saveLevel(currentLevel);

          // 2. Submit to Cloud
          const mirrorLayout = [];
          for (const obj of grid.objects.values()) {
            if (obj.type === ObjectType.MIRROR) {
              mirrorLayout.push({ x: obj.position.x, y: obj.position.y, rotation: obj.rotation });
            }
          }

          ScoreService.submitScore({
            levelId: currentLevel.id,
            totalScore: score,
            mirrorLayout: mirrorLayout,
            playerName: 'Player1' // Hardcoded for now, could prompt
          }).then(success => {
            if (success) console.log("Score uploaded!");
          });

          // Reveal Optimal Button
          document.getElementById('btn-player-solve')?.classList.remove('hidden');
        }
        // Don't switch view immediately if we want them to see the button? 
        // User request: "available ... after they submit".
        // If we switch to browser, they can't see it.
        // Let's stay on Game View? Or maybe the user meant "next time they play"?
        // "The player shouldn't be able to see the optimal button until after they submit their guess" implies immediate feedback.
        // So I should REMOVE `switchView('BROWSER')` for now, or maybe make it an option?
        // Existing behavior was to switch to browser. I will change it to stay, but alert first.
        // Actually, if I remove switchView, they stay on the screen.
        // Let's remove switchView('BROWSER') from here so they can see the button.
        // switchView('BROWSER'); 
      } else {
        selectedTool = tool as any;
        // Highlight active tool
        document.querySelectorAll('#editor-ui button').forEach(b => b.classList.remove('active'));
        if (gameMode === 'EDITOR') (e.target as HTMLElement).classList.add('active');
      }
    });
  }
}

// Editor Controls
document.getElementById('btn-create-level')?.addEventListener('click', createNewLevel);
document.getElementById('nav-browser')?.addEventListener('click', () => switchView('BROWSER'));
document.getElementById('nav-editor')?.addEventListener('click', createNewLevel);
document.getElementById('nav-return')?.addEventListener('click', () => switchView('GAME')); // Close menu
document.getElementById('btn-publish')?.addEventListener('click', publishLevel);
document.getElementById('btn-menu')?.addEventListener('click', () => {
  // Toggle Menu
  /* Simple alert or verify nav implementation */
  switchView('BROWSER'); // Shortcut for now
});

function solveLevel() {
  console.log("Solving...");
  // Create temporary inventory for solver
  const tempInventory = { ...inventory };

  if (gameMode === 'EDITOR') {
    tempInventory[ObjectType.MIRROR] = 999;
  } else if (currentLevel) {
    // In player mode, use the level limit
    tempInventory[ObjectType.MIRROR] = currentLevel.mirrorLimit;
  }

  const solution = Solver.solve(grid, tempInventory);
  if (solution) {
    if (gameMode === 'PLAYER') {
      // Visualize for player
      if (confirm(`Solution found with ${solution.length} steps! Apply it?`)) {
        resetMirrors(); // Clear player stuff
        for (const action of solution) {
          if (action.type === ObjectType.MIRROR) {
            const m = new Mirror(new Vector(action.x, action.y), action.rotation || 0);
            m.locked = false; // It's a "player" object essentially
            grid.placeObject(m);
          }
        }
        updateUI();
      }
    } else {
      alert(`Solution found with ${solution.length} steps!`);
    }
  } else {
    alert('No solution found.');
  }
}
document.getElementById('btn-solve')?.addEventListener('click', solveLevel);
document.getElementById('btn-player-solve')?.addEventListener('click', solveLevel);

// Randomize
document.getElementById('btn-randomize')?.addEventListener('click', () => {
  if (gameMode !== 'EDITOR') return;
  grid.objects.clear();
  grid.placeObject(new LaserEmitter(new Vector(0, 0), new Vector(1, 0)));
  for (let i = 0; i < 10; i++) {
    const x = Math.floor(Math.random() * GRID_SIZE);
    const y = Math.floor(Math.random() * GRID_SIZE);
    if (!grid.getObjectAt(x, y)) grid.placeObject(new Wall(new Vector(x, y)));
  }
});

// Reset
function resetMirrors() {
  // Remove all UNLOCKED mirrors
  for (const [key, obj] of grid.objects.entries()) {
    if (!obj.locked && (obj.type === ObjectType.MIRROR || obj.type === ObjectType.PRISM)) {
      grid.objects.delete(key);
      if (obj.type === ObjectType.MIRROR) inventory[ObjectType.MIRROR]++;
    }
  }
  updateUI();
}

document.getElementById('btn-reset')?.addEventListener('click', resetMirrors); // Editor reset

// Mouse Interaction
canvas.addEventListener('mousedown', (e) => {
  if (e.button !== 0) return;

  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / CELL_SIZE);
  const y = Math.floor((e.clientY - rect.top) / CELL_SIZE);

  if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;

  const existing = grid.getObjectAt(x, y);

  if (gameMode === 'PLAYER') {
    // Player Interaction: Place Mirror / Rotate Mirror / Delete Mirror
    // Simplified Logic: 
    // - Click Empty -> Place Mirror (if available)
    // - Click Mirror -> Rotate
    // - Right Click -> Delete (handled elsewhere)

    if (!existing) {
      if (inventory[ObjectType.MIRROR] > 0) {
        const m = new Mirror(new Vector(x, y), 135);
        m.locked = false; // Player placed
        if (grid.placeObject(m)) {
          inventory[ObjectType.MIRROR]--;
        }
      }
    } else if (existing.type === ObjectType.MIRROR && !existing.locked) {
      existing.rotation = existing.rotation === 45 ? 135 : 45;
    }
  } else {
    // EDITOR INTERACTION
    if (selectedTool === 'DELETE') {
      if (existing) {
        // Remove all references
        const toRemove = existing;
        for (const [key, obj] of grid.objects.entries()) {
          if (obj === toRemove) grid.objects.delete(key);
        }
      }
    } else if (selectedTool !== 'NONE') {
      if (existing) {
        // Interact / Rotate
        if (existing.type === ObjectType.MIRROR) existing.rotation = existing.rotation === 45 ? 135 : 45;
        else if (existing.type === ObjectType.FILTER) (existing as Filter).cycleColor();
        else if (existing.type === ObjectType.LASER && existing.direction) {
          // Rotate Laser
          const newX = -existing.direction.y;
          const newY = existing.direction.x;
          existing.direction = new Vector(newX, newY);
        }
      } else {
        // Place
        let newObj: GridObject | null = null;
        const pos = new Vector(x, y);
        switch (selectedTool) {
          case ObjectType.MIRROR: newObj = new Mirror(pos, 135); break;
          case ObjectType.PRISM: newObj = new Prism(pos, 135); break;
          case ObjectType.AMPLIFIER: newObj = new Amplifier(pos); break;
          case ObjectType.FILTER: newObj = new Filter(pos); break;
          case ObjectType.LASER: newObj = new LaserEmitter(pos, new Vector(1, 0)); break;
          case ObjectType.WALL: newObj = new Wall(pos); break;
          case ObjectType.BOSS: newObj = new Boss(pos); break;
        }

        if (newObj) {
          newObj.locked = true; // Editor placed objects are LOCKED by default for the player
          grid.placeObject(newObj);
        }
      }
    }
  }
  updateUI();
});

// Right Click (Remove)
canvas.addEventListener('contextmenu', (e) => {
  e.preventDefault();
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor((e.clientX - rect.left) / CELL_SIZE);
  const y = Math.floor((e.clientY - rect.top) / CELL_SIZE);

  if (x < 0 || x >= GRID_SIZE || y < 0 || y >= GRID_SIZE) return;

  const existing = grid.getObjectAt(x, y);
  if (!existing) return;

  if (gameMode === 'PLAYER') {
    if (!existing.locked && existing.type === ObjectType.MIRROR) {
      // Remove
      const toRemove = existing;
      for (const [key, obj] of grid.objects.entries()) {
        if (obj === toRemove) grid.objects.delete(key);
      }
      inventory[ObjectType.MIRROR]++;
    }
  } else {
    // Editor right click -> delete
    const toRemove = existing;
    for (const [key, obj] of grid.objects.entries()) {
      if (obj === toRemove) grid.objects.delete(key);
    }
  }
  updateUI();
});

// --- Rendering Loop ---

function render() {
  // Clear
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, canvas.width, canvas.height); // Opaque background hides bgCanvas particles behind it

  // Grid
  ctx.strokeStyle = '#333';
  ctx.lineWidth = 1;
  for (let i = 0; i <= GRID_SIZE; i++) {
    ctx.beginPath(); ctx.moveTo(i * CELL_SIZE, 0); ctx.lineTo(i * CELL_SIZE, canvas.height); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i * CELL_SIZE); ctx.lineTo(canvas.width, i * CELL_SIZE); ctx.stroke();
  }

  // Objects
  const drawn = new Set<GridObject>();
  // Collect lasers
  const activeLasers: Laser[] = [];
  const uniqueLasers = new Set<GridObject>();
  for (const obj of grid.objects.values()) {
    if (obj.type === ObjectType.LASER && !uniqueLasers.has(obj)) {
      uniqueLasers.add(obj);
      if (obj.direction) {
        activeLasers.push(new Laser(obj.position, obj.direction, obj.color));
      }
    }
  }

  // Draw Objects
  for (const obj of grid.objects.values()) {
    if (drawn.has(obj)) continue;
    drawn.add(obj);

    const cx = obj.position.x * CELL_SIZE + CELL_SIZE / 2;
    const cy = obj.position.y * CELL_SIZE + CELL_SIZE / 2;
    ctx.save();

    if (obj.type === ObjectType.BOSS) {
      const bx = obj.position.x * CELL_SIZE;
      const by = obj.position.y * CELL_SIZE;
      ctx.fillStyle = obj.color || '#800080';
      ctx.fillRect(bx + 2, by + 2, (2 * CELL_SIZE) - 4, (2 * CELL_SIZE) - 4);
      ctx.fillStyle = '#ff00ff';
      ctx.beginPath();
      ctx.arc(bx + CELL_SIZE, by + CELL_SIZE, CELL_SIZE * 0.6, 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.translate(cx, cy);
      if (obj.type === ObjectType.LASER) {
        ctx.fillStyle = obj.color || '#f00';
        ctx.beginPath(); ctx.arc(0, 0, 8, 0, Math.PI * 2); ctx.fill();
        if (obj.direction) {
          ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
          ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(obj.direction.x * 12, obj.direction.y * 12); ctx.stroke();
        }
      } else if (obj.type === ObjectType.WALL) {
        ctx.fillStyle = '#666'; ctx.fillRect(-CELL_SIZE / 2 + 2, -CELL_SIZE / 2 + 2, CELL_SIZE - 4, CELL_SIZE - 4);
      } else if (obj.type === ObjectType.AMPLIFIER) {
        ctx.fillStyle = '#4a4'; ctx.beginPath(); ctx.arc(0, 0, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#efe'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, -6); ctx.lineTo(0, 6); ctx.moveTo(-6, 0); ctx.lineTo(6, 0); ctx.stroke();
      } else if (obj.type === ObjectType.FILTER) {
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.strokeRect(-CELL_SIZE / 2 + 4, -CELL_SIZE / 2 + 4, CELL_SIZE - 8, CELL_SIZE - 8);
        ctx.fillStyle = obj.color || '#00f'; ctx.globalAlpha = 0.5; ctx.fillRect(-CELL_SIZE / 2 + 4, -CELL_SIZE / 2 + 4, CELL_SIZE - 8, CELL_SIZE - 8);
      } else if (obj.type === ObjectType.MIRROR || obj.type === ObjectType.PRISM) {
        const color = obj.type === ObjectType.MIRROR ? '#aaf' : '#faa';
        ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.beginPath();
        if (obj.rotation === 45) { ctx.moveTo(-10, 10); ctx.lineTo(10, -10); }
        else if (obj.rotation === 135) { ctx.moveTo(-10, -10); ctx.lineTo(10, 10); }
        else if (obj.rotation === 0 || obj.rotation === 180) { ctx.moveTo(0, -10); ctx.lineTo(0, 10); }
        else { ctx.moveTo(-10, 0); ctx.lineTo(10, 0); }
        ctx.stroke();
      }
    }
    ctx.restore();
  }

  // Draw Lasers
  let currentScore = 0;
  ctx.shadowBlur = 10;
  for (const laser of activeLasers) {
    const segments = laser.calculatePath(grid);
    for (const seg of segments) {
      const sx = seg.start.x * CELL_SIZE + CELL_SIZE / 2;
      const sy = seg.start.y * CELL_SIZE + CELL_SIZE / 2;
      const ex = seg.end.x * CELL_SIZE + CELL_SIZE / 2;
      const ey = seg.end.y * CELL_SIZE + CELL_SIZE / 2;

      ctx.strokeStyle = seg.color || '#f00';
      ctx.shadowColor = seg.color || '#f00';
      ctx.lineWidth = Math.max(1, seg.strength / 20);
      ctx.lineCap = 'round';

      ctx.beginPath();
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();

      // Scoring
      if (grid.isValid(seg.end.x, seg.end.y)) {
        const hitObj = grid.getObjectAt(seg.end.x, seg.end.y);
        if (hitObj && hitObj.type === ObjectType.BOSS) {
          currentScore += seg.strength;
        }
      }
    }
  }
  ctx.shadowBlur = 0;

  if (scoreDisplay) scoreDisplay.innerText = `Score: ${Math.floor(currentScore)}`;
  requestAnimationFrame(render);
}

function updateUI() {
  // Inventory Display
  const pCount = document.getElementById('player-mirror-count');
  if (pCount) {
    if (currentLevel) {
      pCount.innerText = `${inventory[ObjectType.MIRROR]} / ${currentLevel.mirrorLimit}`;
    } else {
      pCount.innerText = `${inventory[ObjectType.MIRROR]}`;
    }
  }
}

// Background
// Particle System on Background Canvas
function resizeBg() {
  bgCanvas.width = window.innerWidth;
  bgCanvas.height = window.innerHeight;
}
window.addEventListener('resize', resizeBg);
resizeBg();

interface Particle { x: number; y: number; vx: number; vy: number; size: number; alpha: number; }
const particles: Particle[] = [];
for (let i = 0; i < 150; i++) {
  particles.push({
    x: Math.random() * window.innerWidth,
    y: Math.random() * window.innerHeight,
    vx: (Math.random() - 0.5) * 0.5,
    vy: (Math.random() - 0.5) * 0.5,
    size: Math.random() * 2.2 + 1,
    alpha: Math.random() * 0.4 + 0.1
  });
}
function renderBackground() {
  bgCtx.clearRect(0, 0, bgCanvas.width, bgCanvas.height);
  for (const p of particles) {
    p.x += p.vx; p.y += p.vy;
    if (p.x < 0) p.x = bgCanvas.width; if (p.x > bgCanvas.width) p.x = 0;
    if (p.y < 0) p.y = bgCanvas.height; if (p.y > bgCanvas.height) p.y = 0;
    bgCtx.fillStyle = `rgba(100, 100, 255, ${p.alpha})`;
    bgCtx.beginPath(); bgCtx.arc(p.x, p.y, p.size, 0, Math.PI * 2); bgCtx.fill();
  }
  requestAnimationFrame(renderBackground);
}


// --- Initialize ---
renderBackground();
render();
switchView('BROWSER');
createNewLevel(); // Init logic for editor default? Actually start at browser.
