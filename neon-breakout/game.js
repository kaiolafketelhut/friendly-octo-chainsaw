const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// DOM Elements
const scoreValElem = document.getElementById('score-val');
const highscoreValElem = document.getElementById('highscore-val');
const livesValElem = document.getElementById('lives-val');
const gameOverlay = document.getElementById('game-overlay');
const overlayTitle = document.getElementById('overlay-title');
const overlaySubtitle = document.getElementById('overlay-subtitle');
const startBtn = document.getElementById('start-btn');

// Game State
let score = 0;
let highscore = localStorage.getItem('neon_breakout_highscore') || 0;
let lives = 3;
let gameState = 'IDLE'; // IDLE, PLAYING, GAMEOVER, VICTORY
let particles = [];
let powerUps = [];

// Audio Context for Sound Effects
let audioCtx = null;
function initAudio() {
    if (!audioCtx) {
        audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    }
    if (audioCtx.state === 'suspended') {
        audioCtx.resume();
    }
}

function playSound(type) {
    if (!audioCtx) return;
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    const now = audioCtx.currentTime;

    if (type === 'paddle') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(300, now);
        osc.frequency.exponentialRampToValueAtTime(600, now + 0.1);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.1);
        osc.start(now);
        osc.stop(now + 0.1);
    } else if (type === 'brick') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(440, now);
        osc.frequency.exponentialRampToValueAtTime(880, now + 0.15);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.15);
    } else if (type === 'lose') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.4);
        gain.gain.setValueAtTime(0.4, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.4);
        osc.start(now);
        osc.stop(now + 0.4);
    } else if (type === 'powerup') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(500, now);
        osc.frequency.exponentialRampToValueAtTime(1000, now + 0.2);
        gain.gain.setValueAtTime(0.3, now);
        gain.gain.linearRampToValueAtTime(0.01, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.2);
    }
}

// Paddle
const paddle = {
    x: canvas.width / 2 - 60,
    y: canvas.height - 30,
    width: 120,
    height: 14,
    dx: 8,
    color: '#00f0ff'
};

// Ball
const ball = {
    x: canvas.width / 2,
    y: canvas.height - 50,
    radius: 8,
    speed: 5,
    dx: 4,
    dy: -4,
    isAttached: true,
    color: '#f43f5e'
};

// Bricks configuration
const brickConfig = {
    rows: 5,
    cols: 10,
    width: 68,
    height: 22,
    padding: 10,
    offsetTop: 60,
    offsetLeft: 42,
    colors: ['#f43f5e', '#f59e0b', '#10b981', '#00f0ff', '#8b5cf6']
};

let bricks = [];

function initBricks() {
    bricks = [];
    for (let r = 0; r < brickConfig.rows; r++) {
        bricks[r] = [];
        for (let c = 0; c < brickConfig.cols; c++) {
            bricks[r][c] = {
                x: 0,
                y: 0,
                status: 1, // 1: active, 0: destroyed
                color: brickConfig.colors[r],
                points: (brickConfig.rows - r) * 10
            };
        }
    }
}

// Input Controls
let rightPressed = false;
let leftPressed = false;

document.addEventListener('keydown', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = true;
    if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = true;
    if (e.key === ' ' || e.key === 'Spacebar') {
        if (ball.isAttached) {
            ball.isAttached = false;
        }
        if (gameState === 'GAMEOVER' || gameState === 'VICTORY') {
            startGame();
        }
    }
});

document.addEventListener('keyup', (e) => {
    if (e.key === 'Right' || e.key === 'ArrowRight') rightPressed = false;
    if (e.key === 'Left' || e.key === 'ArrowLeft') leftPressed = false;
});

canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseX = e.clientX - rect.left;
    paddle.x = mouseX - paddle.width / 2;
    if (paddle.x < 0) paddle.x = 0;
    if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
});

canvas.addEventListener('click', () => {
    initAudio();
    if (ball.isAttached) {
        ball.isAttached = false;
    }
    if (gameState === 'GAMEOVER' || gameState === 'VICTORY') {
        startGame();
    }
});

startBtn.addEventListener('click', () => {
    initAudio();
    startGame();
});

function startGame() {
    initAudio();
    score = 0;
    lives = 3;
    ball.speed = 5;
    scoreValElem.textContent = score;
    highscoreValElem.textContent = highscore;
    livesValElem.textContent = lives;
    initBricks();
    resetBallAndPaddle();
    gameState = 'PLAYING';
    gameOverlay.classList.add('hidden');
}

function resetBallAndPaddle() {
    paddle.x = canvas.width / 2 - paddle.width / 2;
    ball.x = canvas.width / 2;
    ball.y = paddle.y - ball.radius - 2;
    ball.dx = 4 * (Math.random() > 0.5 ? 1 : -1);
    ball.dy = -4;
    ball.isAttached = true;
}

// Particle System
class Particle {
    constructor(x, y, color) {
        this.x = x;
        this.y = y;
        this.color = color;
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 4 + 1;
        this.dx = Math.cos(angle) * speed;
        this.dy = Math.sin(angle) * speed;
        this.alpha = 1;
        this.decay = Math.random() * 0.03 + 0.02;
    }
    update() {
        this.x += this.dx;
        this.y += this.dy;
        this.alpha -= this.decay;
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

function createExplosion(x, y, color) {
    for (let i = 0; i < 15; i++) {
        particles.push(new Particle(x, y, color));
    }
}

// Power-up System
class PowerUp {
    constructor(x, y) {
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 24;
        this.dy = 2;
        this.type = Math.random() > 0.5 ? 'wide' : 'life';
        this.color = this.type === 'wide' ? '#10b981' : '#f43f5e';
    }
    update() {
        this.y += this.dy;
    }
    draw() {
        ctx.save();
        ctx.fillStyle = this.color;
        ctx.shadowColor = this.color;
        ctx.shadowBlur = 10;
        ctx.fillRect(this.x, this.y, this.width, this.height);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 12px Orbitron';
        ctx.fillText(this.type === 'wide' ? 'W' : '+', this.x + 7, this.y + 17);
        ctx.restore();
    }
}

// Collision Detection & Game Updates
function update() {
    if (gameState !== 'PLAYING') return;

    // Paddle Keyboard Movement
    if (rightPressed) {
        paddle.x += paddle.dx;
        if (paddle.x + paddle.width > canvas.width) paddle.x = canvas.width - paddle.width;
    } else if (leftPressed) {
        paddle.x -= paddle.dx;
        if (paddle.x < 0) paddle.x = 0;
    }

    // Ball Attached to Paddle
    if (ball.isAttached) {
        ball.x = paddle.x + paddle.width / 2;
        ball.y = paddle.y - ball.radius - 2;
        return;
    }

    // Ball Movement
    ball.x += ball.dx;
    ball.y += ball.dy;

    // Wall Collisions (Left / Right)
    if (ball.x - ball.radius < 0) {
        ball.x = ball.radius;
        ball.dx *= -1;
    } else if (ball.x + ball.radius > canvas.width) {
        ball.x = canvas.width - ball.radius;
        ball.dx *= -1;
    }

    // Wall Collision (Top)
    if (ball.y - ball.radius < 0) {
        ball.y = ball.radius;
        ball.dy *= -1;
    }

    // Paddle Collision
    if (
        ball.y + ball.radius >= paddle.y &&
        ball.y - ball.radius <= paddle.y + paddle.height &&
        ball.x >= paddle.x &&
        ball.x <= paddle.x + paddle.width
    ) {
        playSound('paddle');
        // Calculate bounce angle based on hit position
        const hitPoint = (ball.x - (paddle.x + paddle.width / 2)) / (paddle.width / 2);
        const maxAngle = Math.PI / 3; // 60 degrees
        const angle = hitPoint * maxAngle;
        const currentSpeed = Math.sqrt(ball.dx * ball.dx + ball.dy * ball.dy);

        ball.dx = currentSpeed * Math.sin(angle);
        ball.dy = -currentSpeed * Math.cos(angle);
        ball.y = paddle.y - ball.radius - 1;
    }

    // Bottom Collision (Lose Life)
    if (ball.y - ball.radius > canvas.height) {
        lives--;
        livesValElem.textContent = lives;
        playSound('lose');
        if (lives <= 0) {
            endGame(false);
        } else {
            resetBallAndPaddle();
        }
    }

    // Brick Collisions
    let allBricksDestroyed = true;
    for (let r = 0; r < brickConfig.rows; r++) {
        for (let c = 0; c < brickConfig.cols; c++) {
            const b = bricks[r][c];
            if (b.status === 1) {
                allBricksDestroyed = false;
                if (
                    ball.x + ball.radius > b.x &&
                    ball.x - ball.radius < b.x + brickConfig.width &&
                    ball.y + ball.radius > b.y &&
                    ball.y - ball.radius < b.y + brickConfig.height
                ) {
                    ball.dy *= -1;
                    b.status = 0;
                    score += b.points;
                    scoreValElem.textContent = score;
                    if (score > highscore) {
                        highscore = score;
                        highscoreValElem.textContent = highscore;
                        localStorage.setItem('neon_breakout_highscore', highscore);
                    }
                    playSound('brick');
                    createExplosion(b.x + brickConfig.width / 2, b.y + brickConfig.height / 2, b.color);

                    // Random Power-up spawn (20% chance)
                    if (Math.random() < 0.2) {
                        powerUps.push(new PowerUp(b.x + brickConfig.width / 2 - 12, b.y));
                    }
                }
            }
        }
    }

    if (allBricksDestroyed) {
        endGame(true);
    }

    // Update Particles
    for (let i = particles.length - 1; i >= 0; i--) {
        particles[i].update();
        if (particles[i].alpha <= 0) {
            particles.splice(i, 1);
        }
    }

    // Update Power-ups
    for (let i = powerUps.length - 1; i >= 0; i--) {
        const p = powerUps[i];
        p.update();
        // Check collision with paddle
        if (
            p.y + p.height >= paddle.y &&
            p.y <= paddle.y + paddle.height &&
            p.x + p.width >= paddle.x &&
            p.x <= paddle.x + paddle.width
        ) {
            playSound('powerup');
            if (p.type === 'wide') {
                paddle.width = Math.min(180, paddle.width + 30);
                setTimeout(() => { paddle.width = Math.max(100, paddle.width - 30); }, 10000);
            } else if (p.type === 'life') {
                lives++;
                livesValElem.textContent = lives;
            }
            powerUps.splice(i, 1);
        } else if (p.y > canvas.height) {
            powerUps.splice(i, 1);
        }
    }
}

// Render Graphics
function draw() {
    // Clear Canvas with subtle trail effect
    ctx.fillStyle = 'rgba(3, 7, 18, 0.3)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw Bricks
    for (let r = 0; r < brickConfig.rows; r++) {
        for (let c = 0; c < brickConfig.cols; c++) {
            const b = bricks[r][c];
            if (b.status === 1) {
                b.x = brickConfig.offsetLeft + c * (brickConfig.width + brickConfig.padding);
                b.y = brickConfig.offsetTop + r * (brickConfig.height + brickConfig.padding);

                ctx.save();
                ctx.fillStyle = b.color;
                ctx.shadowColor = b.color;
                ctx.shadowBlur = 12;
                ctx.fillRect(b.x, b.y, brickConfig.width, brickConfig.height);
                ctx.restore();
            }
        }
    }

    // Draw Paddle
    ctx.save();
    ctx.fillStyle = paddle.color;
    ctx.shadowColor = paddle.color;
    ctx.shadowBlur = 15;
    ctx.fillRect(paddle.x, paddle.y, paddle.width, paddle.height);
    ctx.restore();

    // Draw Ball
    ctx.save();
    ctx.fillStyle = ball.color;
    ctx.shadowColor = ball.color;
    ctx.shadowBlur = 20;
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, ball.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Draw Particles
    particles.forEach(p => p.draw());

    // Draw Power-ups
    powerUps.forEach(p => p.draw());
}

function endGame(isVictory) {
    gameState = isVictory ? 'VICTORY' : 'GAMEOVER';
    overlayTitle.textContent = isVictory ? 'VICTORY!' : 'GAME OVER';
    overlaySubtitle.textContent = isVictory ? `You cleared all bricks! Final Score: ${score}` : `Final Score: ${score}. Try again!`;
    startBtn.textContent = 'PLAY AGAIN';
    gameOverlay.classList.remove('hidden');
}

// Game Loop
function gameLoop() {
    update();
    draw();
    requestAnimationFrame(gameLoop);
}

// Initialize high score display
highscoreValElem.textContent = highscore;
initBricks();
draw();
gameLoop();
