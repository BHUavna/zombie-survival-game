
// Zombie Survival Game

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const overlay = document.getElementById("gameOverlay");
const startButton = document.getElementById("startButton");

let player;
let zombies = [];
let bullets = [];
let healthPacks = [];

let keys = {};
let mouse = { x: 400, y: 225 };

let score = 0;
let level = 1;
let survivalTime = 0;
let running = false;

let startTime = 0;
let lastFrame = 0;
let lastSpawn = 0;
let lastHealthPack = 0;
let lastShot = 0;

// Keyboard Controls

window.addEventListener("keydown", (e) => {
    keys[e.key.toLowerCase()] = true;

    if (running && e.key.startsWith("Arrow")) {
        e.preventDefault();
    }
});

window.addEventListener("keyup", (e) => {
    keys[e.key.toLowerCase()] = false;
});

window.addEventListener("blur", () => {
    keys = {};
});

// Mouse Controls

function updateMouse(e) {
    const rect = canvas.getBoundingClientRect();

    mouse.x = (e.clientX - rect.left) *
        canvas.width / rect.width;

    mouse.y = (e.clientY - rect.top) *
        canvas.height / rect.height;
}

canvas.addEventListener("mousemove", updateMouse);

canvas.addEventListener("mousedown", (e) => {
    updateMouse(e);

    if (e.button === 0) {
        shoot();
    }
});

// Start Game

function startGame() {
    if (running) return;

    player = {
        x: canvas.width / 2,
        y: canvas.height / 2,
        radius: 15,
        speed: 220,
        health: 100
    };

    zombies = [];
    bullets = [];
    healthPacks = [];
    keys = {};

    score = 0;
    level = 1;
    survivalTime = 0;

    running = true;

    startTime = performance.now();
    lastFrame = startTime;
    lastSpawn = startTime;
    lastHealthPack = startTime;
    lastShot = -Infinity;

    overlay.style.display = "none";

    updateDashboard();
    requestAnimationFrame(gameLoop);
}

startButton.addEventListener("click", startGame);

// Player Movement

function movePlayer(dt) {
    let dx = 0;
    let dy = 0;

    if (keys["w"] || keys["arrowup"]) dy--;
    if (keys["s"] || keys["arrowdown"]) dy++;
    if (keys["a"] || keys["arrowleft"]) dx--;
    if (keys["d"] || keys["arrowright"]) dx++;

    const distance = Math.hypot(dx, dy);

    if (distance > 0) {
        player.x += dx / distance * player.speed * dt;
        player.y += dy / distance * player.speed * dt;
    }

    player.x = Math.max(
        player.radius,
        Math.min(canvas.width - player.radius, player.x)
    );

    player.y = Math.max(
        player.radius,
        Math.min(canvas.height - player.radius, player.y)
    );
}

// Create Zombies

function spawnZombie() {
    let x;
    let y;

    const side = Math.floor(Math.random() * 4);

    if (side === 0) {
        x = Math.random() * canvas.width;
        y = 0;
    } else if (side === 1) {
        x = canvas.width;
        y = Math.random() * canvas.height;
    } else if (side === 2) {
        x = Math.random() * canvas.width;
        y = canvas.height;
    } else {
        x = 0;
        y = Math.random() * canvas.height;
    }

    zombies.push({
        x: x,
        y: y,
        radius: 14,
        speed: 55 + level * 12,
        health: level >= 4 ? 2 : 1
    });
}

// Zombie Movement and Attacks

function moveZombies(dt) {
    zombies.forEach(zombie => {
        const dx = player.x - zombie.x;
        const dy = player.y - zombie.y;
        const distance = Math.hypot(dx, dy);

        if (distance > player.radius + zombie.radius) {
            zombie.x += dx / distance * zombie.speed * dt;
            zombie.y += dy / distance * zombie.speed * dt;
        } else {
            player.health -= 18 * dt;
        }
    });
}

// Shooting

function shoot() {
    if (!running) return;

    const now = performance.now();

    if (now - lastShot < 150) return;

    const angle = Math.atan2(
        mouse.y - player.y,
        mouse.x - player.x
    );

    bullets.push({
        x: player.x,
        y: player.y,
        dx: Math.cos(angle) * 500,
        dy: Math.sin(angle) * 500,
        radius: 4
    });

    lastShot = now;
}

// Bullet Movement and Collision

function moveBullets(dt) {
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];

        bullet.x += bullet.dx * dt;
        bullet.y += bullet.dy * dt;

        if (
            bullet.x < 0 ||
            bullet.x > canvas.width ||
            bullet.y < 0 ||
            bullet.y > canvas.height
        ) {
            bullets.splice(i, 1);
            continue;
        }

        for (let j = zombies.length - 1; j >= 0; j--) {
            const zombie = zombies[j];

            const distance = Math.hypot(
                bullet.x - zombie.x,
                bullet.y - zombie.y
            );

            if (distance < bullet.radius + zombie.radius) {
                zombie.health--;
                bullets.splice(i, 1);

                if (zombie.health <= 0) {
                    zombies.splice(j, 1);
                    score += 10;
                }

                break;
            }
        }
    }
}

// Health Packs

function spawnHealthPack() {
    if (healthPacks.length >= 3) return;

    healthPacks.push({
        x: 25 + Math.random() * (canvas.width - 50),
        y: 25 + Math.random() * (canvas.height - 50),
        radius: 12
    });
}

function collectHealthPacks() {
    for (let i = healthPacks.length - 1; i >= 0; i--) {
        const pack = healthPacks[i];

        const distance = Math.hypot(
            player.x - pack.x,
            player.y - pack.y
        );

        if (distance < player.radius + pack.radius) {
            player.health = Math.min(100, player.health + 25);
            healthPacks.splice(i, 1);
        }
    }
}

// Draw Battlefield

function drawBackground() {
    ctx.fillStyle = "#192419";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    ctx.strokeStyle = "#293829";
    ctx.lineWidth = 1;

    for (let x = 0; x < canvas.width; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, canvas.height);
        ctx.stroke();
    }

    for (let y = 0; y < canvas.height; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(canvas.width, y);
        ctx.stroke();
    }
}

// Draw Player

function drawPlayer() {
    const angle = Math.atan2(
        mouse.y - player.y,
        mouse.x - player.x
    );

    ctx.save();
    ctx.translate(player.x, player.y);
    ctx.rotate(angle);

    ctx.fillStyle = "#36aaff";
    ctx.beginPath();
    ctx.arc(0, 0, player.radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = "#dddddd";
    ctx.fillRect(8, -4, 23, 8);

    ctx.restore();
}

// Draw Zombies

function drawZombies() {
    zombies.forEach(zombie => {
        ctx.fillStyle = "#679b36";

        ctx.beginPath();
        ctx.arc(
            zombie.x,
            zombie.y,
            zombie.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();

        ctx.fillStyle = "#ff3333";

        ctx.fillRect(zombie.x - 7, zombie.y - 5, 4, 4);
        ctx.fillRect(zombie.x + 3, zombie.y - 5, 4, 4);

        ctx.fillStyle = "#182510";
        ctx.fillRect(zombie.x - 5, zombie.y + 5, 10, 4);
    });
}

// Draw Bullets

function drawBullets() {
    bullets.forEach(bullet => {
        ctx.fillStyle = "#ffdd44";

        ctx.beginPath();
        ctx.arc(
            bullet.x,
            bullet.y,
            bullet.radius,
            0,
            Math.PI * 2
        );
        ctx.fill();
    });
}

// Draw Health Packs

function drawHealthPacks() {
    healthPacks.forEach(pack => {
        ctx.fillStyle = "#ffffff";

        ctx.fillRect(pack.x - 12, pack.y - 12, 24, 24);

        ctx.fillStyle = "#ff3333";

        ctx.fillRect(pack.x - 3, pack.y - 9, 6, 18);
        ctx.fillRect(pack.x - 9, pack.y - 3, 18, 6);
    });
}

// Update Dashboard

function updateDashboard() {
    document.getElementById("health").textContent =
        Math.max(0, Math.ceil(player.health));

    document.getElementById("score").textContent = score;
    document.getElementById("time").textContent = survivalTime;
    document.getElementById("level").textContent = level;
}

// Game Over

function gameOver() {
    running = false;

    overlay.style.display = "flex";

    document.getElementById("gameTitle").textContent =
        "GAME OVER";

    document.getElementById("gameMessage").textContent =
        `Score: ${score} | Survived: ${survivalTime}s | Level: ${level}`;

    startButton.textContent = "PLAY AGAIN";
}

// Main Game Loop

function gameLoop(now) {
    if (!running) return;

    const dt = Math.min((now - lastFrame) / 1000, 0.05);

    lastFrame = now;

    survivalTime = Math.floor((now - startTime) / 1000);

    level = Math.floor(survivalTime / 20) + 1;

    const spawnInterval = Math.max(350, 1800 - level * 150);

    if (now - lastSpawn >= spawnInterval) {
        spawnZombie();
        lastSpawn = now;
    }

    if (now - lastHealthPack >= 15000) {
        spawnHealthPack();
        lastHealthPack = now;
    }

    movePlayer(dt);
    moveZombies(dt);
    moveBullets(dt);
    collectHealthPacks();

    drawBackground();
    drawPlayer();
    drawZombies();
    drawBullets();
    drawHealthPacks();

    updateDashboard();

    if (player.health <= 0) {
        gameOver();
        return;
    }

    requestAnimationFrame(gameLoop);
}

drawBackground();
