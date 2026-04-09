const canvas = document.getElementById('gameCanvas');
// Set the internal drawing buffer to 800×600.
// CSS (display) sizing is handled by style.css; JS game logic uses these coords.
canvas.width = 800;
canvas.height = 600;
const ctx = canvas.getContext('2d');


// --- SOUND MANAGER (Web Audio API) ---
class SoundManager {
    constructor() {
        this.ctx = new (window.AudioContext || window.webkitAudioContext)();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = 0.3; // Lower volume
        this.masterGain.connect(this.ctx.destination);
    }

    resume() {
        if (this.ctx.state === 'suspended') this.ctx.resume();
    }

    playTone(freq, type, duration) {
        this.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(1, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + duration);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + duration);
    }

    playShoot() {
        this.resume();
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'square';
        osc.frequency.setValueAtTime(800, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.1);
        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.1);
        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start();
        osc.stop(this.ctx.currentTime + 0.1);
    }

    playExplosion() {
        this.resume();
        const bufferSize = this.ctx.sampleRate * 0.5; // 0.5 seconds
        const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
        }
        const noise = this.ctx.createBufferSource();
        noise.buffer = buffer;
        const gain = this.ctx.createGain();
        gain.gain.setValueAtTime(0.5, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.01, this.ctx.currentTime + 0.5);
        noise.connect(gain);
        gain.connect(this.masterGain);
        noise.start();
    }

    playScore() {
        this.playTone(600, 'sine', 0.1);
        setTimeout(() => this.playTone(900, 'sine', 0.1), 100);
    }

    playHit() {
        this.playTone(400, 'triangle', 0.05);
    }

    playBounce() {
        this.playTone(300, 'square', 0.05);
    }

    // --- DISTINCT GAME SOUNDS ---
    playPaddleHit() {
        this.playTone(450, 'square', 0.05);
    }

    playWallBounce() {
        this.playTone(250, 'triangle', 0.05);
    }

    playBrickBreak() {
        this.playTone(150, 'sawtooth', 0.1);
        setTimeout(() => this.playTone(100, 'sawtooth', 0.1), 50);
    }

    playSnakeEat() {
        this.playTone(600, 'sine', 0.1);
        setTimeout(() => this.playTone(800, 'sine', 0.1), 100);
    }

    playTetrisRotate() {
        this.playTone(500, 'square', 0.02);
    }

    playTetrisDrop() {
        this.playTone(150, 'square', 0.1);
    }

    playTetrisClear() {
        this.playTone(400, 'sine', 0.1);
        setTimeout(() => this.playTone(500, 'sine', 0.1), 100);
        setTimeout(() => this.playTone(600, 'sine', 0.1), 200);
        setTimeout(() => this.playTone(800, 'sine', 0.2), 300);
    }

    playUiHover() {
        this.playTone(800, 'sine', 0.03);
    }

    playUiClick() {
        this.playTone(1200, 'sine', 0.05);
        setTimeout(() => this.playTone(600, 'sine', 0.05), 50);
    }

    playGameOver() {
        this.playTone(500, 'sawtooth', 0.2);
        setTimeout(() => this.playTone(400, 'sawtooth', 0.2), 200);
        setTimeout(() => this.playTone(300, 'sawtooth', 0.2), 400);
        setTimeout(() => this.playTone(200, 'sawtooth', 0.4), 600);
    }
}

const audio = new SoundManager();

// --- VISUAL EFFECTS ---
function shakeScreen(intensity = 5) {
    const board = document.getElementById('gameBoard');
    board.style.transform = `translate(${Math.random() * intensity - intensity / 2}px, ${Math.random() * intensity - intensity / 2}px) rotateX(25deg)`;
    setTimeout(() => {
        board.style.transform = 'rotateX(25deg)';
    }, 50);
}

// Background Stars
const stars = [];
for (let i = 0; i < 100; i++) {
    stars.push({
        x: Math.random() * canvas.width,
        y: Math.random() * canvas.height,
        size: Math.random() * 2,
        speed: Math.random() * 0.5 + 0.1
    });
}

// UI Elements
const ui = {
    hud: document.getElementById('hud'),
    mainMenu: document.getElementById('mainMenu'),
    startScreen: document.getElementById('startScreen'),
    gameOverScreen: document.getElementById('gameOverScreen'),
    victoryScreen: document.getElementById('victoryScreen'),
    score: document.getElementById('score'),
    lives: document.getElementById('lives'),
    level: document.getElementById('level'),
    finalScore: document.getElementById('finalScore'),
    victoryScore: document.getElementById('victoryScore'),
    gameTitle: document.getElementById('gameTitle'),
    hudMenuBtn: document.getElementById('hudMenuBtn')
};

const GAME_MODES = {
    MENU: 'MENU',
    BREAKOUT: 'BREAKOUT',
    PONG: 'PONG',
    SNAKE: 'SNAKE',
    SPACE: 'SPACE',
    TETRIS: 'TETRIS'
};

let currentMode = GAME_MODES.MENU;
let isPlaying = false;
let animationId;
let particles = [];

// --- COMMON INPUT HANDLING ---
const keys = {};

document.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].indexOf(e.code) > -1) {
        e.preventDefault();
    }
    keys[e.code] = true;
});
document.addEventListener('keyup', (e) => keys[e.code] = false);

document.addEventListener('mousemove', (e) => {
    if (isPlaying) {
        if (currentMode === GAME_MODES.BREAKOUT) Breakout.mouseMove(e);
        if (currentMode === GAME_MODES.PONG) Pong.mouseMove(e);
    }
});

document.addEventListener('mousedown', () => {
    if (currentMode === GAME_MODES.SPACE && isPlaying) {
        SpaceInvaders.shooting = true;
    }
});

document.addEventListener('mouseup', () => {
    if (currentMode === GAME_MODES.SPACE && isPlaying) {
        SpaceInvaders.shooting = false;
    }
});

document.addEventListener('click', (e) => {
    // Prevent starting game if clicking a button
    if (e.target.tagName !== 'BUTTON' && !isPlaying && ui.startScreen.classList.contains('hidden') === false) {
        startGameLoop();
    }
});

// Menu Buttons
const menuButtons = document.querySelectorAll('button');
menuButtons.forEach(btn => {
    btn.addEventListener('mouseenter', () => audio.playUiHover());
    btn.addEventListener('click', () => audio.playUiClick());
});

document.getElementById('btn-breakout').addEventListener('click', () => switchGame(GAME_MODES.BREAKOUT));
document.getElementById('btn-pong').addEventListener('click', () => switchGame(GAME_MODES.PONG));
document.getElementById('btn-snake').addEventListener('click', () => switchGame(GAME_MODES.SNAKE));
document.getElementById('btn-space').addEventListener('click', () => switchGame(GAME_MODES.SPACE));
document.getElementById('btn-tetris').addEventListener('click', () => switchGame(GAME_MODES.TETRIS));

document.getElementById('menuBtn').addEventListener('click', goToMenu);
document.getElementById('victoryMenuBtn').addEventListener('click', goToMenu);
// New HUD Exit Button
ui.hudMenuBtn.addEventListener('click', (e) => {
    e.stopPropagation(); // Prevent game interaction
    audio.playUiClick();
    goToMenu();
});
ui.hudMenuBtn.addEventListener('mouseenter', () => audio.playUiHover());

document.getElementById('restartBtn').addEventListener('click', () => {
    resetCurrentGame();
    showStartScreen();
});

document.getElementById('nextLevelBtn').addEventListener('click', () => {
    if (currentMode === GAME_MODES.BREAKOUT) Breakout.nextLevel();
    else if (currentMode === GAME_MODES.PONG) Pong.nextLevel();
    else if (currentMode === GAME_MODES.SNAKE) Snake.nextLevel();
    else if (currentMode === GAME_MODES.SPACE) SpaceInvaders.nextLevel();
    else if (currentMode === GAME_MODES.TETRIS) Tetris.init();

    showStartScreen();
});

function switchGame(mode) {
    currentMode = mode;
    ui.mainMenu.classList.add('hidden');
    resetCurrentGame();
    showStartScreen();
}

function showStartScreen() {
    isPlaying = false;
    ui.hud.classList.add('hidden');
    ui.gameOverScreen.classList.add('hidden');
    ui.victoryScreen.classList.add('hidden');
    ui.startScreen.classList.remove('hidden');

    const titles = {
        [GAME_MODES.BREAKOUT]: 'NEON BREAKOUT',
        [GAME_MODES.PONG]: 'NEON PONG',
        [GAME_MODES.SNAKE]: 'NEON SNAKE',
        [GAME_MODES.SPACE]: 'SPACE INVADERS',
        [GAME_MODES.TETRIS]: 'NEON TETRIS'
    };
    ui.gameTitle.innerText = titles[currentMode];

    // Initial render preview
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (currentMode === GAME_MODES.BREAKOUT) Breakout.draw();
    if (currentMode === GAME_MODES.PONG) Pong.draw();
    if (currentMode === GAME_MODES.SNAKE) Snake.draw();
    if (currentMode === GAME_MODES.SPACE) SpaceInvaders.draw();
    if (currentMode === GAME_MODES.TETRIS) Tetris.draw();
}

function startGameLoop() {
    isPlaying = true;
    ui.startScreen.classList.add('hidden');
    ui.hud.classList.remove('hidden');
    loop();
}

function goToMenu() {
    isPlaying = false;
    currentMode = GAME_MODES.MENU;
    cancelAnimationFrame(animationId);

    ui.hud.classList.add('hidden');
    ui.gameOverScreen.classList.add('hidden');
    ui.victoryScreen.classList.add('hidden');
    ui.startScreen.classList.add('hidden');
    ui.mainMenu.classList.remove('hidden');
}

function loop() {
    if (!isPlaying) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);

    // Draw Stars
    ctx.fillStyle = '#fff';
    stars.forEach(star => {
        star.y += star.speed;
        if (star.y > canvas.height) star.y = 0;
        ctx.fillRect(star.x, star.y, star.size, star.size);
    });

    // Update Particles
    particles.forEach((p, index) => {
        if (p.alpha <= 0) particles.splice(index, 1);
        else p.update();
    });

    particles.forEach(p => p.draw());

    if (currentMode === GAME_MODES.BREAKOUT) {
        Breakout.update();
        Breakout.draw();
    } else if (currentMode === GAME_MODES.PONG) {
        Pong.update();
        Pong.draw();
    } else if (currentMode === GAME_MODES.SNAKE) {
        Snake.update();
        Snake.draw();
    } else if (currentMode === GAME_MODES.SPACE) {
        SpaceInvaders.update();
        SpaceInvaders.draw();
    } else if (currentMode === GAME_MODES.TETRIS) {
        Tetris.update();
        Tetris.draw();
    }

    animationId = requestAnimationFrame(loop);
}

function resetCurrentGame() {
    particles = [];
    if (currentMode === GAME_MODES.BREAKOUT) Breakout.init();
    if (currentMode === GAME_MODES.PONG) Pong.init();
    if (currentMode === GAME_MODES.SNAKE) Snake.init();
    if (currentMode === GAME_MODES.SPACE) SpaceInvaders.init();
    if (currentMode === GAME_MODES.TETRIS) Tetris.init();
    updateHUD(0, (currentMode === GAME_MODES.PONG ? 0 : 3), 1);
}

function updateHUD(score, lives, level) {
    ui.score.innerText = score || 0;
    ui.lives.innerText = lives || 0;
    ui.level.innerText = level || 1;
}

function triggerGameOver(score) {
    isPlaying = false;
    ui.hud.classList.add('hidden');
    ui.finalScore.innerText = score;
    ui.gameOverScreen.classList.remove('hidden');
    audio.playGameOver();
}

function triggerVictory(score) {
    isPlaying = false;
    ui.hud.classList.add('hidden');
    ui.victoryScore.innerText = score;
    ui.victoryScreen.classList.remove('hidden');
}

// --- PARTICLE SYSTEM ---
class Particle {
    constructor(x, y, color, velocity) {
        this.x = x;
        this.y = y;
        this.color = color;
        this.velocity = velocity || { x: (Math.random() - 0.5) * 5, y: (Math.random() - 0.5) * 5 };
        this.alpha = 1;
        this.friction = 0.95;
    }

    update() {
        this.velocity.x *= this.friction;
        this.velocity.y *= this.friction;
        this.x += this.velocity.x;
        this.y += this.velocity.y;
        this.alpha -= 0.02;
    }

    draw() {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
    }
}

function createExplosion(x, y, color, count = 10) {
    for (let i = 0; i < count; i++) {
        particles.push(new Particle(x, y, color));
    }
    audio.playExplosion();
    shakeScreen(5);
}

// --- GAME LOGIC: BREAKOUT ---
const Breakout = {
    paddle: { x: 0, width: 150, height: 20 },
    ball: { x: 0, y: 0, dx: 0, dy: 0, radius: 10, speed: 6, trail: [] },
    bricks: [],
    score: 0, lives: 3, level: 1,

    init: function () {
        this.score = 0; this.lives = 3; this.level = 1; this.ball.speed = 6;
        this.initBricks(); this.respawn();
    },
    initBricks: function () {
        this.bricks = [];
        for (let c = 0; c < 9; c++) {
            this.bricks[c] = [];
            for (let r = 0; r < 5; r++) {
                this.bricks[c][r] = { x: 0, y: 0, status: 1, color: `hsl(${c * 40 + r * 20}, 100%, 50%)` };
            }
        }
    },
    respawn: function () {
        this.paddle.x = (canvas.width - this.paddle.width) / 2;
        this.ball.x = canvas.width / 2;
        this.ball.y = canvas.height - 50;
        this.ball.dx = this.ball.speed * (Math.random() > 0.5 ? 1 : -1);
        this.ball.dy = -this.ball.speed;
        this.ball.trail = [];
    },
    nextLevel: function () {
        this.level++; this.ball.speed += 1;
        this.initBricks(); this.respawn();
    },
    mouseMove: function (e) {
        const rect = canvas.getBoundingClientRect();
        const scaleX = canvas.width / rect.width;
        let canvasX = (e.clientX - rect.left) * scaleX;
        if (canvasX > 0 && canvasX < canvas.width) this.paddle.x = canvasX - this.paddle.width / 2;
    },
    update: function () {
        this.ball.x += this.ball.dx; this.ball.y += this.ball.dy;
        if (this.ball.x + this.ball.radius > canvas.width || this.ball.x - this.ball.radius < 0) { this.ball.dx = -this.ball.dx; audio.playBounce(); }
        if (this.ball.y - this.ball.radius < 0) { this.ball.dy = -this.ball.dy; audio.playBounce(); }
        if (this.ball.y + this.ball.radius > canvas.height - 30) {
            if (this.ball.x > this.paddle.x && this.ball.x < this.paddle.x + this.paddle.width) {
                let hitPoint = (this.ball.x - (this.paddle.x + this.paddle.width / 2)) / (this.paddle.width / 2);
                let angle = hitPoint * (Math.PI / 3);
                this.ball.dx = this.ball.speed * Math.sin(angle);
                this.ball.dy = -this.ball.speed * Math.cos(angle);
                createExplosion(this.ball.x, this.ball.y, '#fff', 5);
                audio.playPaddleHit();
            } else if (this.ball.y - this.ball.radius > canvas.height) {
                this.lives--; updateHUD(this.score, this.lives, this.level);
                if (this.lives <= 0) { triggerGameOver(this.score); audio.playTone(150, 'sawtooth', 0.5); } else { this.respawn(); audio.playTone(200, 'sine', 0.2); }
            }
        }
        let activeBricks = 0;
        for (let c = 0; c < 9; c++) for (let r = 0; r < 5; r++) {
            const b = this.bricks[c][r];
            if (b.status === 1) {
                activeBricks++;
                const bX = c * 85 + 35; const bY = r * 35 + 60;
                if (this.ball.x > bX && this.ball.x < bX + 70 && this.ball.y > bY && this.ball.y < bY + 20) {
                    this.ball.dy = -this.ball.dy; b.status = 0; this.score += 10; updateHUD(this.score, this.lives, this.level);
                    createExplosion(bX + 35, bY + 10, b.color, 10);
                    audio.playBrickBreak();
                    shakeScreen(3);
                }
            }
        }
        if (activeBricks === 0) triggerVictory(this.score);
    },
    draw: function () {
        ctx.fillStyle = '#00f3ff'; ctx.fillRect(this.paddle.x, canvas.height - 30, this.paddle.width, this.paddle.height);
        // Draw Trail
        this.ball.trail.forEach((t, i) => {
            ctx.globalAlpha = i / 10;
            ctx.beginPath(); ctx.arc(t.x, t.y, this.ball.radius * (i / 10), 0, Math.PI * 2); ctx.fillStyle = '#ff00ff'; ctx.fill();
        });
        ctx.globalAlpha = 1;
        ctx.beginPath(); ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2); ctx.fillStyle = '#ff00ff'; ctx.fill();
        for (let c = 0; c < 9; c++) for (let r = 0; r < 5; r++) {
            if (this.bricks[c][r].status === 1) { ctx.fillStyle = this.bricks[c][r].color; ctx.fillRect(c * 85 + 35, r * 35 + 60, 70, 20); }
        }
    }
};

// --- GAME LOGIC: PONG (REBUILT) ---
const Pong = {
    PADDLE_W: 14,
    PADDLE_H: 110,
    BALL_R: 10,
    WIN_SCORE: 7,

    player: { x: 0, y: 0, width: 0, height: 0, score: 0, vy: 0 },
    ai: { x: 0, y: 0, width: 0, height: 0, score: 0 },
    ball: { x: 0, y: 0, dx: 0, dy: 0, radius: 0, speed: 0, trail: [] },
    level: 1,
    serveDelay: 0,
    serving: false,
    powerUp: null,
    powerUpTimer: 0,

    init: function () {
        this.player.width = this.PADDLE_W;
        this.player.height = this.PADDLE_H;
        this.ai.width = this.PADDLE_W;
        this.ai.height = this.PADDLE_H;
        this.player.x = 30;
        this.ai.x = canvas.width - 30 - this.PADDLE_W;
        this.player.score = 0;
        this.ai.score = 0;
        this.level = 1;
        this.ball.radius = this.BALL_R;
        this.ball.speed = 6;
        this.powerUp = null;
        this.powerUpTimer = 0;
        this.respawn(1);
        updateHUD(0, 0, 1);
    },

    nextLevel: function () {
        this.level++;
        this.ball.speed = Math.min(6 + this.level * 1.5, 18);
        this.respawn(1);
    },

    respawn: function (direction) {
        this.ball.x = canvas.width / 2;
        this.ball.y = canvas.height / 2;
        this.player.y = (canvas.height - this.PADDLE_H) / 2;
        this.ai.y = (canvas.height - this.PADDLE_H) / 2;
        const angle = (Math.random() * 0.6 - 0.3); // small random angle
        const dir = direction || (Math.random() > 0.5 ? 1 : -1);
        this.ball.dx = dir * this.ball.speed * Math.cos(angle);
        this.ball.dy = this.ball.speed * Math.sin(angle);
        this.ball.trail = [];
        this.serving = true;
        this.serveDelay = 60; // ~1 second pause before ball moves
        if (Math.random() < 0.3 && !this.powerUp) this._spawnPowerUp();
    },

    _spawnPowerUp: function () {
        const types = ['big', 'slow', 'fast'];
        this.powerUp = {
            x: canvas.width / 2 + (Math.random() - 0.5) * 200,
            y: 80 + Math.random() * (canvas.height - 160),
            r: 12,
            type: types[Math.floor(Math.random() * types.length)],
            alpha: 1,
        };
    },

    mouseMove: function (e) {
        const rect = canvas.getBoundingClientRect();
        const scaleY = canvas.height / rect.height;
        const canvasY = (e.clientY - rect.top) * scaleY;
        this.player.y = Math.max(0, Math.min(canvas.height - this.player.height, canvasY - this.player.height / 2));
    },

    _drawPaddleGlow: function (x, y, w, h, color) {
        // Glow backdrop
        ctx.save();
        ctx.shadowColor = color;
        ctx.shadowBlur = 24;
        const grad = ctx.createLinearGradient(x, y, x + w, y + h);
        grad.addColorStop(0, color);
        grad.addColorStop(0.5, '#ffffff');
        grad.addColorStop(1, color);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.roundRect(x, y, w, h, 6);
        ctx.fill();
        ctx.restore();
    },

    update: function () {
        // Keyboard control for player paddle
        const kSpeed = 8;
        if (keys['KeyW'] || keys['ArrowUp']) this.player.y = Math.max(0, this.player.y - kSpeed);
        if (keys['KeyS'] || keys['ArrowDown']) this.player.y = Math.min(canvas.height - this.player.height, this.player.y + kSpeed);

        if (this.serving) {
            this.serveDelay--;
            if (this.serveDelay <= 0) this.serving = false;
            return;
        }

        // Store trail
        this.ball.trail.push({ x: this.ball.x, y: this.ball.y });
        if (this.ball.trail.length > 12) this.ball.trail.shift();

        this.ball.x += this.ball.dx;
        this.ball.y += this.ball.dy;

        // Wall bounce (top/bottom)
        if (this.ball.y - this.ball.radius < 0) {
            this.ball.y = this.ball.radius;
            this.ball.dy = Math.abs(this.ball.dy);
            audio.playWallBounce();
        }
        if (this.ball.y + this.ball.radius > canvas.height) {
            this.ball.y = canvas.height - this.ball.radius;
            this.ball.dy = -Math.abs(this.ball.dy);
            audio.playWallBounce();
        }

        // Player paddle collision
        const px = this.player.x, py = this.player.y, pw = this.player.width, ph = this.player.height;
        if (
            this.ball.dx < 0 &&
            this.ball.x - this.ball.radius < px + pw &&
            this.ball.x + this.ball.radius > px &&
            this.ball.y > py && this.ball.y < py + ph
        ) {
            this.ball.x = px + pw + this.ball.radius;
            const hitPos = (this.ball.y - (py + ph / 2)) / (ph / 2); // -1 to 1
            const angle = hitPos * (Math.PI / 4); // max 45°
            const spd = Math.min(this.ball.speed + 0.4, 20);
            this.ball.speed = spd;
            this.ball.dx = Math.abs(spd * Math.cos(angle));
            this.ball.dy = spd * Math.sin(angle);
            createExplosion(this.ball.x, this.ball.y, '#00ff9d', 6);
            audio.playPaddleHit();
            shakeScreen(2);
        }

        // AI paddle collision
        const ax = this.ai.x, ay = this.ai.y, aw = this.ai.width, ah = this.ai.height;
        if (
            this.ball.dx > 0 &&
            this.ball.x + this.ball.radius > ax &&
            this.ball.x - this.ball.radius < ax + aw &&
            this.ball.y > ay && this.ball.y < ay + ah
        ) {
            this.ball.x = ax - this.ball.radius;
            const hitPos = (this.ball.y - (ay + ah / 2)) / (ah / 2);
            const angle = hitPos * (Math.PI / 4);
            const spd = Math.min(this.ball.speed + 0.4, 20);
            this.ball.speed = spd;
            this.ball.dx = -Math.abs(spd * Math.cos(angle));
            this.ball.dy = spd * Math.sin(angle);
            createExplosion(this.ball.x, this.ball.y, '#ff3333', 6);
            audio.playPaddleHit();
            shakeScreen(2);
        }

        // Power-up collision
        if (this.powerUp) {
            const pu = this.powerUp;
            const dist = Math.hypot(this.ball.x - pu.x, this.ball.y - pu.y);
            if (dist < this.ball.radius + pu.r) {
                this._applyPowerUp(pu.type);
                this.powerUp = null;
            }
        }

        // Scoring
        if (this.ball.x < 0) {
            this.ai.score++;
            audio.playTone(150, 'sawtooth', 0.5);
            shakeScreen(8);
            updateHUD(this.player.score, this.ai.score, this.level);
            if (this.ai.score >= this.WIN_SCORE) { triggerGameOver(this.player.score); return; }
            this.respawn(1);
        } else if (this.ball.x > canvas.width) {
            this.player.score++;
            audio.playScore();
            updateHUD(this.player.score, this.ai.score, this.level);
            if (this.player.score >= this.WIN_SCORE) { triggerVictory(this.player.score); return; }
            this.respawn(-1);
        }

        // AI movement — tracks ball with imperfection based on level
        const aiReactionZone = canvas.width * 0.55;
        if (this.ball.dx > 0 || this.ball.x > aiReactionZone) {
            const targetY = this.ball.y - this.ai.height / 2;
            const aiSpeed = 3.5 + this.level * 0.8 + (this.ball.speed * 0.18);
            const errorBand = Math.max(4, 22 - this.level * 2);
            if (this.ai.y + this.ai.height / 2 < targetY - errorBand) this.ai.y += aiSpeed;
            else if (this.ai.y + this.ai.height / 2 > targetY + errorBand) this.ai.y -= aiSpeed;
        }
        this.ai.y = Math.max(0, Math.min(canvas.height - this.ai.height, this.ai.y));

        // Power-up timer
        if (this.powerUpTimer > 0) {
            this.powerUpTimer--;
            if (this.powerUpTimer === 0) this._resetPowerUp();
        }

        updateHUD(this.player.score, this.ai.score, this.level);
    },

    _applyPowerUp: function (type) {
        audio.playScore();
        this.powerUpTimer = 300; // ~5 seconds
        if (type === 'big') {
            this.player.height = 170;
        } else if (type === 'slow') {
            this.ball.speed = Math.max(3, this.ball.speed * 0.55);
            this.ball.dx *= 0.55;
            this.ball.dy *= 0.55;
        } else if (type === 'fast') {
            this.ball.speed = Math.min(22, this.ball.speed * 1.6);
            this.ball.dx *= 1.6;
            this.ball.dy *= 1.6;
        }
    },

    _resetPowerUp: function () {
        this.player.height = this.PADDLE_H;
    },

    draw: function () {
        // Center divider
        ctx.save();
        ctx.setLineDash([14, 14]);
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(canvas.width / 2, 0);
        ctx.lineTo(canvas.width / 2, canvas.height);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.lineWidth = 1;
        ctx.restore();

        // Arena border glow
        ctx.save();
        ctx.strokeStyle = 'rgba(0, 243, 255, 0.12)';
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, canvas.width - 4, canvas.height - 4);
        ctx.restore();

        // Big in-canvas scores
        ctx.save();
        ctx.font = 'bold 80px Orbitron, monospace';
        ctx.textAlign = 'center';
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = '#00ff9d';
        ctx.fillText(this.player.score, canvas.width / 4, canvas.height / 2 + 30);
        ctx.fillStyle = '#ff3333';
        ctx.fillText(this.ai.score, (canvas.width * 3) / 4, canvas.height / 2 + 30);
        ctx.globalAlpha = 1;
        ctx.restore();

        // Serve countdown dots
        if (this.serving && this.serveDelay > 0) {
            ctx.save();
            ctx.font = 'bold 22px Orbitron, monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = 'rgba(255,255,255,0.6)';
            ctx.fillText('GET READY', canvas.width / 2, canvas.height / 2 - 30);
            ctx.restore();
        }

        // Power-up
        if (this.powerUp) {
            const pu = this.powerUp;
            const colors = { big: '#ffee00', slow: '#00f3ff', fast: '#ff00ff' };
            const labels = { big: 'BIG', slow: 'SLOW', fast: 'FAST' };
            ctx.save();
            ctx.shadowColor = colors[pu.type];
            ctx.shadowBlur = 20;
            ctx.fillStyle = colors[pu.type];
            ctx.beginPath();
            ctx.arc(pu.x, pu.y, pu.r, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;
            ctx.font = 'bold 9px Orbitron, monospace';
            ctx.textAlign = 'center';
            ctx.fillStyle = '#000';
            ctx.fillText(labels[pu.type], pu.x, pu.y + 3);
            ctx.restore();
        }

        // Ball trail
        this.ball.trail.forEach((t, i) => {
            const alpha = (i / this.ball.trail.length) * 0.55;
            const r = this.ball.radius * (i / this.ball.trail.length) * 0.8;
            ctx.save();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = '#00f3ff';
            ctx.shadowColor = '#00f3ff';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(t.x, t.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        });

        // Ball
        ctx.save();
        ctx.shadowColor = '#ffffff';
        ctx.shadowBlur = 22;
        const ballGrad = ctx.createRadialGradient(this.ball.x - 3, this.ball.y - 3, 1, this.ball.x, this.ball.y, this.ball.radius);
        ballGrad.addColorStop(0, '#ffffff');
        ballGrad.addColorStop(1, '#00f3ff');
        ctx.fillStyle = ballGrad;
        ctx.beginPath();
        ctx.arc(this.ball.x, this.ball.y, this.ball.radius, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Paddles
        this._drawPaddleGlow(this.player.x, this.player.y, this.player.width, this.player.height, '#00ff9d');
        this._drawPaddleGlow(this.ai.x, this.ai.y, this.ai.width, this.ai.height, '#ff3333');

        // Power-up active indicator
        if (this.powerUpTimer > 0) {
            ctx.save();
            ctx.font = 'bold 12px Orbitron, monospace';
            ctx.fillStyle = '#ffee00';
            ctx.textAlign = 'left';
            ctx.fillText(`POWER: ${this.powerUpTimer > 0 ? Math.ceil(this.powerUpTimer / 60) + 's' : ''}`, 10, canvas.height - 10);
            ctx.restore();
        }
    }
};

// --- GAME LOGIC: SNAKE ---
const Snake = {
    grid: 20, snake: [], food: { x: 0, y: 0 }, dx: 20, dy: 0, score: 0, frames: 0, speed: 5,
    init: function () { this.snake = [{ x: 160, y: 160 }, { x: 140, y: 160 }, { x: 120, y: 160 }]; this.score = 0; this.dx = this.grid; this.dy = 0; this.speed = 5; this.frames = 0; this.spawnFood(); updateHUD(0, 3, 1); },
    nextLevel: function () { this.speed += 2; this.init(); this.score = 50; },
    spawnFood: function () { this.food.x = Math.floor(Math.random() * (canvas.width / this.grid)) * this.grid; this.food.y = Math.floor(Math.random() * (canvas.height / this.grid)) * this.grid; },
    update: function () {
        this.frames++; if (this.frames < (15 - this.speed)) return; this.frames = 0;
        if (keys['ArrowUp'] && this.dy === 0) { this.dx = 0; this.dy = -this.grid; }
        else if (keys['ArrowDown'] && this.dy === 0) { this.dx = 0; this.dy = this.grid; }
        else if (keys['ArrowLeft'] && this.dx === 0) { this.dx = -this.grid; this.dy = 0; }
        else if (keys['ArrowRight'] && this.dx === 0) { this.dx = this.grid; this.dy = 0; }
        const head = { x: this.snake[0].x + this.dx, y: this.snake[0].y + this.dy };
        if (head.x < 0 || head.x >= canvas.width || head.y < 0 || head.y >= canvas.height) { triggerGameOver(this.score); return; }
        for (let i = 0; i < this.snake.length; i++) if (head.x === this.snake[i].x && head.y === this.snake[i].y) { triggerGameOver(this.score); return; }
        this.snake.unshift(head);
        if (head.x === this.food.x && head.y === this.food.y) {
            this.score += 10; updateHUD(this.score, 3, 1);
            createExplosion(this.food.x, this.food.y, '#ff00ff', 10);
            audio.playSnakeEat();
            this.spawnFood();
        } else { this.snake.pop(); }
    },
    draw: function () {
        ctx.fillStyle = '#ff00ff'; ctx.fillRect(this.food.x, this.food.y, this.grid - 1, this.grid - 1);
        ctx.fillStyle = '#00ff9d'; this.snake.forEach((cell, i) => { ctx.fillRect(cell.x, cell.y, this.grid - 1, this.grid - 1); });
    }
};

// --- GAME LOGIC: SPACE INVADERS (ENHANCED) ---
const SpaceInvaders = {
    player: { x: 375, y: 550, width: 50, height: 30, speed: 7 },
    bullets: [],
    alienBullets: [], // NEW: Alien Projectiles
    aliens: [],
    alienLastMove: 0,
    alienSpeed: 1000,
    alienDir: 1,
    score: 0, lives: 3, level: 1,
    shooting: false,
    lastShot: 0,
    fireRate: 200,

    init: function () {
        this.score = 0; this.lives = 3; this.level = 1; this.alienSpeed = 1000;
        this.bullets = [];
        this.alienBullets = [];
        this.initAliens();
        updateHUD(0, 3, 1);
    },

    initAliens: function () {
        this.aliens = [];
        for (let r = 0; r < 4; r++) {
            for (let c = 0; c < 8; c++) {
                this.aliens.push({
                    x: 100 + c * 60,
                    y: 50 + r * 40,
                    width: 40, height: 25,
                    active: true,
                    color: `hsl(${r * 50}, 100%, 50%)`
                });
            }
        }
    },

    nextLevel: function () {
        this.level++;
        this.alienSpeed *= 0.8;
        this.bullets = [];
        this.alienBullets = [];
        this.initAliens();
        updateHUD(this.score, this.lives, this.level);
    },

    update: function () {
        // Player
        if (keys['ArrowLeft'] && this.player.x > 0) this.player.x -= this.player.speed;
        if (keys['ArrowRight'] && this.player.x < canvas.width - this.player.width) this.player.x += this.player.speed;

        // Auto-Fire or Rapid-Fire
        const now = Date.now();
        if ((keys['Space'] || this.shooting) && now - this.lastShot > this.fireRate) {
            this.bullets.push({ x: this.player.x + 22, y: this.player.y, width: 4, height: 10, dy: -12, color: '#00f3ff' });
            audio.playShoot();
            if (this.level > 1) {
                this.bullets.push({ x: this.player.x, y: this.player.y, width: 4, height: 10, dy: -10, color: '#ff00ff' });
                this.bullets.push({ x: this.player.x + 44, y: this.player.y, width: 4, height: 10, dy: -10, color: '#ff00ff' });
            }
            this.lastShot = now;
        }

        // Player Bullets
        for (let i = this.bullets.length - 1; i >= 0; i--) {
            let b = this.bullets[i];
            b.y += b.dy;
            if (b.y < 0) this.bullets.splice(i, 1);
            else {
                this.aliens.forEach((a) => {
                    if (a.active && b.x < a.x + a.width && b.x + b.width > a.x && b.y < a.y + a.height && b.y + b.height > a.y) {
                        a.active = false;
                        this.bullets.splice(i, 1);
                        this.score += 20;
                        updateHUD(this.score, this.lives, this.level);
                        createExplosion(a.x + a.width / 2, a.y + a.height / 2, a.color, 8);
                        audio.playScore();
                    }
                });
            }
        }

        // Alien Bullets
        for (let i = this.alienBullets.length - 1; i >= 0; i--) {
            let b = this.alienBullets[i];
            b.y += b.dy;
            // Collision with Player
            if (b.x < this.player.x + this.player.width && b.x + b.width > this.player.x && b.y < this.player.y + this.player.height && b.y + b.height > this.player.y) {
                this.lives--;
                this.alienBullets.splice(i, 1);
                updateHUD(this.score, this.lives, this.level);
                createExplosion(this.player.x + 25, this.player.y + 15, '#ff0000', 15);
                if (this.lives <= 0) triggerGameOver(this.score);
            } else if (b.y > canvas.height) {
                this.alienBullets.splice(i, 1);
            }
        }

        // Alien Movement & Firing
        if (now - this.alienLastMove > this.alienSpeed) {
            this.alienLastMove = now;
            let boundaryHit = false;
            // Randomly shoot based on number of active aliens
            const activeAliens = this.aliens.filter(a => a.active);

            // Should trigger roughly once per move step for the swarm
            if (activeAliens.length > 0 && Math.random() < 0.3 + (this.level * 0.1)) {
                const shooter = activeAliens[Math.floor(Math.random() * activeAliens.length)];
                this.alienBullets.push({
                    x: shooter.x + shooter.width / 2,
                    y: shooter.y + shooter.height,
                    width: 4, height: 10, dy: 6, color: '#ff3333'
                });
                audio.playTone(200, 'sawtooth', 0.1);
            }

            this.aliens.forEach(a => { if (a.active && (a.x + this.alienDir * 20 > canvas.width - 50 || a.x + this.alienDir * 20 < 10)) boundaryHit = true; });
            if (boundaryHit) {
                this.alienDir *= -1; this.aliens.forEach(a => a.y += 20); this.alienSpeed *= 0.95;
            } else {
                this.aliens.forEach(a => a.x += this.alienDir * 20);
            }
        }

        if (this.aliens.filter(a => a.active).length === 0) this.nextLevel();
        if (this.aliens.some(a => a.active && a.y > 500)) triggerGameOver(this.score);
    },

    draw: function () {
        ctx.fillStyle = '#00f3ff';
        ctx.beginPath();
        ctx.moveTo(this.player.x + 25, this.player.y);
        ctx.lineTo(this.player.x, this.player.y + 30);
        ctx.lineTo(this.player.x + 50, this.player.y + 30);
        ctx.fill();

        this.aliens.forEach(a => {
            if (a.active) {
                ctx.fillStyle = a.color;
                ctx.fillRect(a.x, a.y, a.width, a.height);
                ctx.fillStyle = '#000'; ctx.fillRect(a.x + 10, a.y + 5, 5, 5); ctx.fillRect(a.x + 25, a.y + 5, 5, 5);
            }
        });

        this.bullets.forEach(b => { ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.width, b.height); });
        this.alienBullets.forEach(b => { ctx.fillStyle = b.color; ctx.fillRect(b.x, b.y, b.width, b.height); }); // Draw Alien Bullets
    }
};

// --- GAME LOGIC: TETRIS (ENHANCED) ---
const Tetris = {
    grid: [],
    cols: 10, rows: 20, blockSize: 30,
    offsetX: 250, offsetY: 0,
    piece: null,
    score: 0, lines: 0,
    lastDrop: 0, dropInterval: 1000,
    shapes: [[[1, 1, 1, 1]], [[1, 1, 1], [0, 1, 0]], [[1, 1, 1], [1, 0, 0]], [[1, 1, 1], [0, 0, 1]], [[1, 1], [1, 1]], [[0, 1, 1], [1, 1, 0]], [[1, 1, 0], [0, 1, 1]]],
    colors: ['#00f3ff', '#bc13fe', '#ff00ff', '#0000ff', '#ffee00', '#00ff9d', '#ff3333'],

    init: function () {
        this.score = 0; this.lines = 0;
        this.grid = Array(this.rows).fill().map(() => Array(this.cols).fill(0));
        this.spawnPiece();
        this.lastDrop = Date.now();
        updateHUD(0, 0, 1);
    },

    spawnPiece: function () {
        const typeId = Math.floor(Math.random() * this.shapes.length);
        this.piece = { shape: this.shapes[typeId], color: this.colors[typeId], x: 3, y: 0 };
        if (this.collide()) triggerGameOver(this.score);
    },

    collide: function (offX = 0, offY = 0, shape = this.piece.shape) {
        for (let r = 0; r < shape.length; r++) {
            for (let c = 0; c < shape[r].length; c++) {
                if (shape[r][c]) {
                    let newX = this.piece.x + c + offX;
                    let newY = this.piece.y + r + offY;
                    if (newX < 0 || newX >= this.cols || newY >= this.rows || (newY >= 0 && this.grid[newY][newX])) return true;
                }
            }
        }
        return false;
    },

    rotate: function () {
        const rotated = this.piece.shape[0].map((_, i) => this.piece.shape.map(row => row[i]).reverse());
        if (!this.collide(0, 0, rotated)) this.piece.shape = rotated;
    },

    merge: function () {
        this.piece.shape.forEach((row, r) => {
            row.forEach((val, c) => { if (val) this.grid[this.piece.y + r][this.piece.x + c] = this.piece.color; });
        });

        let cleared = 0;
        for (let r = this.rows - 1; r >= 0; r--) {
            if (this.grid[r].every(c => c !== 0)) {
                this.grid.splice(r, 1);
                this.grid.unshift(Array(this.cols).fill(0));
                createExplosion(this.offsetX + 150, this.offsetY + r * 30, '#fff', 20); // Boom
                audio.playTetrisClear();
                cleared++;
                r++;
            }
        }

        if (cleared > 0) {
            this.score += cleared * 100 * cleared; this.lines += cleared;
            updateHUD(this.score, 0, Math.floor(this.lines / 10) + 1);
        } else {
            audio.playTetrisDrop();
        }
        this.spawnPiece();
    },

    update: function () {
        const now = Date.now();
        if (this.lastKeys !== keys) {
            if (keys['ArrowLeft'] && !this.collide(-1, 0)) this.piece.x--;
            if (keys['ArrowRight'] && !this.collide(1, 0)) this.piece.x++;
            if (keys['ArrowUp']) { this.rotate(); keys['ArrowUp'] = false; audio.playTetrisRotate(); }
        }
        let speed = Math.max(100, 1000 - (Math.floor(this.lines / 10) * 100));
        if (keys['ArrowDown']) speed = 50;
        if (now - this.lastDrop > speed) {
            this.lastDrop = now;
            if (!this.collide(0, 1)) this.piece.y++; else this.merge();
        }
    },

    draw: function () {
        ctx.strokeStyle = '#333'; ctx.strokeRect(this.offsetX, this.offsetY, this.cols * this.blockSize, this.rows * this.blockSize);
        // Grid Lines
        ctx.strokeStyle = 'rgba(255,255,255,0.05)';
        for (let r = 0; r < this.rows; r++) { ctx.beginPath(); ctx.moveTo(this.offsetX, this.offsetY + r * this.blockSize); ctx.lineTo(this.offsetX + this.cols * this.blockSize, this.offsetY + r * this.blockSize); ctx.stroke(); }
        for (let c = 0; c < this.cols; c++) { ctx.beginPath(); ctx.moveTo(this.offsetX + c * this.blockSize, this.offsetY); ctx.lineTo(this.offsetX + c * this.blockSize, this.offsetY + this.rows * this.blockSize); ctx.stroke(); }

        for (let r = 0; r < this.rows; r++) for (let c = 0; c < this.cols; c++) if (this.grid[r][c]) { ctx.fillStyle = this.grid[r][c]; ctx.fillRect(this.offsetX + c * this.blockSize, this.offsetY + r * this.blockSize, this.blockSize - 1, this.blockSize - 1); }
        if (this.piece) { ctx.fillStyle = this.piece.color; this.piece.shape.forEach((row, r) => { row.forEach((val, c) => { if (val) ctx.fillRect(this.offsetX + (this.piece.x + c) * this.blockSize, this.offsetY + (this.piece.y + r) * this.blockSize, this.blockSize - 1, this.blockSize - 1); }); }); }
    }
};

// Start
goToMenu();
