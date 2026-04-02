const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');
const scoreElement = document.getElementById('score');
const gameOverScreen = document.getElementById('gameOver');
const startScreen = document.getElementById('startScreen');
const finalScoreElement = document.getElementById('finalScore');

// Game variables
let gameRunning = false;
let score = 0;
let animationId;

// Jigglypuff character
const jigglypuff = {
    x: 100,
    y: 300,
    radius: 25,
    velocity: 0,
    gravity: 0.15,
    jumpPower: -4,
    rotation: 0
};

// Pipes array
let pipes = [];
const pipeWidth = 60;
const pipeGap = 180; // Increased gap for easier gameplay
const pipeSpeed = 2.5; // Slightly faster to compensate for slower fall
const pipeSpacing = 220; // More space between pipes

// Clouds for background
let clouds = [
    { x: 100, y: 100, width: 60, height: 30, speed: 0.5 },
    { x: 250, y: 150, width: 80, height: 35, speed: 0.3 },
    { x: 350, y: 80, width: 70, height: 32, speed: 0.4 }
];

// Sound effects
const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let musicPlaying = false;
let musicOscillators = [];

function playRewardSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(523.25, audioContext.currentTime); // C5
    oscillator.frequency.setValueAtTime(659.25, audioContext.currentTime + 0.1); // E5
    oscillator.frequency.setValueAtTime(783.99, audioContext.currentTime + 0.2); // G5
    
    gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.5);
}

function playJumpSound() {
    const oscillator = audioContext.createOscillator();
    const gainNode = audioContext.createGain();
    
    oscillator.connect(gainNode);
    gainNode.connect(audioContext.destination);
    
    oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
    oscillator.frequency.exponentialRampToValueAtTime(600, audioContext.currentTime + 0.1);
    
    gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
    gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
    
    oscillator.start(audioContext.currentTime);
    oscillator.stop(audioContext.currentTime + 0.1);
}

// Simple retro music
function playRetroMusic() {
    if (musicPlaying) return;
    musicPlaying = true;
    
    const tempo = 0.15; // Fast tempo for retro feel
    const now = audioContext.currentTime;
    
    // Pokémon-inspired 8-bit melody
    const melody = [
        { note: 523.25, time: 0 },    // C5
        { note: 587.33, time: 1 },    // D5
        { note: 659.25, time: 2 },    // E5
        { note: 698.46, time: 3 },    // F5
        { note: 783.99, time: 4 },    // G5
        { note: 698.46, time: 5 },    // F5
        { note: 659.25, time: 6 },    // E5
        { note: 587.33, time: 7 },    // D5
        { note: 523.25, time: 8 },    // C5
    ];
    
    // Create melody oscillators
    melody.forEach(({ note, time }) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'square'; // 8-bit sound
        osc.frequency.setValueAtTime(note, now + time * tempo);
        
        gain.gain.setValueAtTime(0, now + time * tempo);
        gain.gain.linearRampToValueAtTime(0.1, now + time * tempo + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + time * tempo + 0.3);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start(now + time * tempo);
        osc.stop(now + time * tempo + 0.3);
        
        musicOscillators.push(osc, gain);
    });
    
    // Add bass line
    const bassNotes = [261.63, 293.66, 329.63, 349.23]; // C4, D4, E4, F4
    bassNotes.forEach((note, i) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(note / 2, now + i * tempo * 2); // One octave lower
        
        gain.gain.setValueAtTime(0, now + i * tempo * 2);
        gain.gain.linearRampToValueAtTime(0.05, now + i * tempo * 2 + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.01, now + i * tempo * 2 + 0.5);
        
        osc.connect(gain);
        gain.connect(audioContext.destination);
        
        osc.start(now + i * tempo * 2);
        osc.stop(now + i * tempo * 2 + 0.5);
        
        musicOscillators.push(osc, gain);
    });
    
    // Loop the music
    setTimeout(() => {
        if (musicPlaying) {
            stopMusic();
            playRetroMusic();
        }
    }, 9 * tempo * 1000);
}

function stopMusic() {
    musicPlaying = false;
    musicOscillators.forEach(osc => {
        try {
            osc.stop();
            osc.disconnect();
        } catch (e) {}
    });
    musicOscillators = [];
}

function toggleMusic() {
    if (musicPlaying) {
        stopMusic();
        document.getElementById('musicBtn').textContent = '🔇';
    } else {
        playRetroMusic();
        document.getElementById('musicBtn').textContent = '🎵';
    }
}

function drawJigglypuff() {
    ctx.save();
    ctx.translate(jigglypuff.x, jigglypuff.y);
    ctx.rotate(jigglypuff.rotation);
    
    // Draw main body with gradient (Jigglypuff's signature round shape)
    const bodyGradient = ctx.createRadialGradient(-3, -3, 0, 0, 0, jigglypuff.radius);
    bodyGradient.addColorStop(0, '#FFE4E1'); // Very light pink center
    bodyGradient.addColorStop(0.6, '#FFB6C1'); // Light pink
    bodyGradient.addColorStop(1, '#FF91A4'); // Medium pink edge
    
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(0, 0, jigglypuff.radius, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw subtle outline
    ctx.strokeStyle = '#FF69B4';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Draw Jigglypuff's signature triangular ears (but rounded)
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.moveTo(-12, -jigglypuff.radius + 3);
    ctx.lineTo(-18, -jigglypuff.radius - 8);
    ctx.lineTo(-6, -jigglypuff.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    ctx.beginPath();
    ctx.moveTo(12, -jigglypuff.radius + 3);
    ctx.lineTo(18, -jigglypuff.radius - 8);
    ctx.lineTo(6, -jigglypuff.radius);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // Draw inner ears (black like actual Jigglypuff)
    ctx.fillStyle = '#2C2C2C';
    ctx.beginPath();
    ctx.moveTo(-10, -jigglypuff.radius + 1);
    ctx.lineTo(-14, -jigglypuff.radius - 5);
    ctx.lineTo(-7, -jigglypuff.radius - 1);
    ctx.closePath();
    ctx.fill();
    
    ctx.beginPath();
    ctx.moveTo(10, -jigglypuff.radius + 1);
    ctx.lineTo(14, -jigglypuff.radius - 5);
    ctx.lineTo(7, -jigglypuff.radius - 1);
    ctx.closePath();
    ctx.fill();
    
    // Draw large green eyes (Jigglypuff's most iconic feature)
    // Left eye white
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-8, -2, 9, 11, -0.1, 0, Math.PI * 2);
    ctx.fill();
    
    // Right eye white
    ctx.beginPath();
    ctx.ellipse(8, -2, 9, 11, 0.1, 0, Math.PI * 2);
    ctx.fill();
    
    // Left eye iris (bright green)
    const irisGradient = ctx.createRadialGradient(-8, -1, 0, -8, -1, 6);
    irisGradient.addColorStop(0, '#90EE90'); // Light green
    irisGradient.addColorStop(0.6, '#32CD32'); // Lime green
    irisGradient.addColorStop(1, '#228B22'); // Forest green
    
    ctx.fillStyle = irisGradient;
    ctx.beginPath();
    ctx.ellipse(-8, -1, 6, 7, -0.1, 0, Math.PI * 2);
    ctx.fill();
    
    // Right eye iris
    ctx.beginPath();
    ctx.ellipse(8, -1, 6, 7, 0.1, 0, Math.PI * 2);
    ctx.fill();
    
    // Left pupil (small black dot)
    ctx.fillStyle = '#000000';
    ctx.beginPath();
    ctx.arc(-8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Right pupil
    ctx.beginPath();
    ctx.arc(8, 0, 2, 0, Math.PI * 2);
    ctx.fill();
    
    // Eye highlights (large for cute expression)
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(-6, -2, 2.5, 3, 0, 0, Math.PI * 2);
    ctx.ellipse(10, -2, 2.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Small sparkle
    ctx.beginPath();
    ctx.arc(-4, -4, 1, 0, Math.PI * 2);
    ctx.arc(12, -4, 1, 0, Math.PI * 2);
    ctx.fill();
    
    // Draw Jigglypuff's small mouth
    ctx.strokeStyle = '#E75480'; // Deep pink
    ctx.lineWidth = 1.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 6, 3, 0.2, Math.PI - 0.2);
    ctx.stroke();
    
    // Draw tuft of hair on forehead (Jigglypuff's signature)
    const hairGradient = ctx.createRadialGradient(0, -jigglypuff.radius + 2, 0, 0, -jigglypuff.radius + 2, 5);
    hairGradient.addColorStop(0, '#FFE4E1');
    hairGradient.addColorStop(1, '#FFB6C1');
    
    ctx.fillStyle = hairGradient;
    ctx.beginPath();
    ctx.arc(0, -jigglypuff.radius + 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FF69B4';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    // Add small curled strand
    ctx.beginPath();
    ctx.arc(2, -jigglypuff.radius - 1, 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    // Add blush on cheeks (subtle like actual Jigglypuff)
    const blushGradient = ctx.createRadialGradient(-12, 3, 0, -12, 3, 4);
    blushGradient.addColorStop(0, 'rgba(255, 182, 193, 0.5)');
    blushGradient.addColorStop(1, 'rgba(255, 182, 193, 0.1)');
    
    ctx.fillStyle = blushGradient;
    ctx.beginPath();
    ctx.arc(-12, 3, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Right cheek blush
    ctx.beginPath();
    ctx.arc(12, 3, 4, 0, Math.PI * 2);
    ctx.fill();
    
    // Add small hands/feet hints
    ctx.fillStyle = bodyGradient;
    ctx.beginPath();
    ctx.arc(-8, jigglypuff.radius - 3, 3, 0, Math.PI * 2);
    ctx.arc(8, jigglypuff.radius - 3, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    
    ctx.restore();
}

function drawCloud(cloud) {
    // Create cloud gradient for depth
    const cloudGradient = ctx.createRadialGradient(
        cloud.x + cloud.width/2, cloud.y, 0,
        cloud.x + cloud.width/2, cloud.y, cloud.width
    );
    cloudGradient.addColorStop(0, 'rgba(255, 255, 255, 0.9)');
    cloudGradient.addColorStop(0.5, 'rgba(255, 255, 255, 0.7)');
    cloudGradient.addColorStop(1, 'rgba(255, 255, 255, 0.4)');
    
    ctx.fillStyle = cloudGradient;
    
    // Draw detailed cloud using multiple overlapping circles
    ctx.beginPath();
    // Main body circles
    ctx.arc(cloud.x, cloud.y, cloud.height/2, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width/3, cloud.y - cloud.height/4, cloud.height/2.5, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width/1.5, cloud.y, cloud.height/2.2, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width/2, cloud.y + cloud.height/4, cloud.height/2.8, 0, Math.PI * 2);
    
    // Additional detail circles for fluffiness
    ctx.arc(cloud.x - cloud.width/6, cloud.y + cloud.height/6, cloud.height/3.5, 0, Math.PI * 2);
    ctx.arc(cloud.x + cloud.width/1.2, cloud.y - cloud.height/6, cloud.height/3, 0, Math.PI * 2);
    
    ctx.fill();
    
    // Add subtle shadow
    ctx.fillStyle = 'rgba(200, 200, 200, 0.2)';
    ctx.beginPath();
    ctx.ellipse(cloud.x + cloud.width/2, cloud.y + cloud.height/2, cloud.width/2.5, cloud.height/4, 0, 0, Math.PI * 2);
    ctx.fill();
}

function drawPipe(pipe) {
    // Create gradient with contrasting pink (deeper rose color)
    const pipeGradient = ctx.createLinearGradient(pipe.x, 0, pipe.x + pipeWidth, 0);
    pipeGradient.addColorStop(0, '#D1477A'); // Deep rose pink
    pipeGradient.addColorStop(0.3, '#E75480'); // Medium rose pink
    pipeGradient.addColorStop(0.7, '#FF6B9D'); // Light rose pink
    pipeGradient.addColorStop(1, '#D1477A'); // Deep rose pink edge
    
    // Draw shadow for pipes
    ctx.fillStyle = 'rgba(0, 0, 0, 0.15)';
    ctx.fillRect(pipe.x + 3, 3, pipeWidth, pipe.topHeight);
    ctx.fillRect(pipe.x + 3, pipe.bottomY + 3, pipeWidth, canvas.height - pipe.bottomY);
    
    // Top pipe
    ctx.fillStyle = pipeGradient;
    ctx.fillRect(pipe.x, 0, pipeWidth, pipe.topHeight);
    
    // Top pipe cap with gradient
    const capGradient = ctx.createLinearGradient(pipe.x - 5, pipe.topHeight - 30, pipe.x - 5, pipe.topHeight);
    capGradient.addColorStop(0, '#D1477A');
    capGradient.addColorStop(0.5, '#E75480');
    capGradient.addColorStop(1, '#FF6B9D');
    
    ctx.fillStyle = capGradient;
    ctx.fillRect(pipe.x - 5, pipe.topHeight - 30, pipeWidth + 10, 30);
    
    // Bottom pipe
    ctx.fillStyle = pipeGradient;
    ctx.fillRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
    
    // Bottom pipe cap
    ctx.fillStyle = capGradient;
    ctx.fillRect(pipe.x - 5, pipe.bottomY, pipeWidth + 10, 30);
    
    // Add highlights for 3D effect
    const highlightGradient = ctx.createLinearGradient(pipe.x + 5, 0, pipe.x + 15, 0);
    highlightGradient.addColorStop(0, 'rgba(255, 255, 255, 0.4)');
    highlightGradient.addColorStop(1, 'rgba(255, 255, 255, 0)');
    
    ctx.fillStyle = highlightGradient;
    ctx.fillRect(pipe.x + 5, 0, 10, pipe.topHeight);
    ctx.fillRect(pipe.x + 5, pipe.bottomY, 10, canvas.height - pipe.bottomY);
    
    // Cap highlights
    ctx.fillRect(pipe.x, pipe.topHeight - 25, pipeWidth, 5);
    ctx.fillRect(pipe.x, pipe.bottomY + 5, pipeWidth, 5);
    
    // Add rim details
    ctx.strokeStyle = '#B83A5F'; // Darker rose outline
    ctx.lineWidth = 1;
    ctx.strokeRect(pipe.x, 0, pipeWidth, pipe.topHeight);
    ctx.strokeRect(pipe.x, pipe.bottomY, pipeWidth, canvas.height - pipe.bottomY);
    ctx.strokeRect(pipe.x - 5, pipe.topHeight - 30, pipeWidth + 10, 30);
    ctx.strokeRect(pipe.x - 5, pipe.bottomY, pipeWidth + 10, 30);
}

function updateClouds() {
    clouds.forEach(cloud => {
        cloud.x -= cloud.speed;
        if (cloud.x + cloud.width < 0) {
            cloud.x = canvas.width + cloud.width;
            cloud.y = Math.random() * 200 + 50;
        }
    });
}

function updateJigglypuff() {
    jigglypuff.velocity += jigglypuff.gravity;
    jigglypuff.y += jigglypuff.velocity;
    
    // Rotation based on velocity
    jigglypuff.rotation = jigglypuff.velocity * 0.05;
    
    // Keep Jigglypuff in bounds
    if (jigglypuff.y - jigglypuff.radius < 0) {
        jigglypuff.y = jigglypuff.radius;
        jigglypuff.velocity = 0;
    }
    
    if (jigglypuff.y + jigglypuff.radius > canvas.height) {
        gameOver();
    }
}

function updatePipes() {
    // Move pipes
    pipes.forEach(pipe => {
        pipe.x -= pipeSpeed;
    });
    
    // Remove off-screen pipes
    pipes = pipes.filter(pipe => pipe.x + pipeWidth > 0);
    
    // Add new pipes with better spacing
    if (pipes.length === 0 || pipes[pipes.length - 1].x < canvas.width - pipeSpacing) {
        const minHeight = 120;
        const maxHeight = canvas.height - pipeGap - minHeight - 50; // More margin
        const topHeight = Math.random() * (maxHeight - minHeight) + minHeight;
        
        pipes.push({
            x: canvas.width,
            topHeight: topHeight,
            bottomY: topHeight + pipeGap,
            passed: false
        });
    }
    
    // Check for scoring
    pipes.forEach(pipe => {
        if (!pipe.passed && pipe.x + pipeWidth < jigglypuff.x) {
            pipe.passed = true;
            score++;
            scoreElement.textContent = score;
            playRewardSound();
        }
    });
}

function checkCollision() {
    for (let pipe of pipes) {
        // Check if Jigglypuff is within pipe x range
        if (jigglypuff.x + jigglypuff.radius > pipe.x && 
            jigglypuff.x - jigglypuff.radius < pipe.x + pipeWidth) {
            
            // Check if Jigglypuff hits top or bottom pipe
            if (jigglypuff.y - jigglypuff.radius < pipe.topHeight || 
                jigglypuff.y + jigglypuff.radius > pipe.bottomY) {
                return true;
            }
        }
    }
    return false;
}

function jump() {
    if (gameRunning) {
        jigglypuff.velocity = jigglypuff.jumpPower;
        playJumpSound();
    }
}

function gameLoop() {
    if (!gameRunning) return;
    
    // Clear canvas
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Draw background gradient with more detail
    const gradient = ctx.createLinearGradient(0, 0, 0, canvas.height);
    gradient.addColorStop(0, '#87CEEB'); // Sky blue
    gradient.addColorStop(0.3, '#98D8E8'); // Lighter blue
    gradient.addColorStop(0.7, '#B0E0E6'); // Powder blue
    gradient.addColorStop(1, '#E0F6FF'); // Very light blue at bottom
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Add subtle atmospheric effect
    const atmosphereGradient = ctx.createRadialGradient(
        canvas.width/2, canvas.height/2, 0,
        canvas.width/2, canvas.height/2, canvas.width
    );
    atmosphereGradient.addColorStop(0, 'rgba(255, 255, 255, 0.1)');
    atmosphereGradient.addColorStop(1, 'rgba(135, 206, 235, 0.2)');
    ctx.fillStyle = atmosphereGradient;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // Update and draw clouds
    updateClouds();
    clouds.forEach(drawCloud);
    
    // Update game objects
    updateJigglypuff();
    updatePipes();
    
    // Draw pipes
    pipes.forEach(drawPipe);
    
    // Draw Jigglypuff
    drawJigglypuff();
    
    // Check collision
    if (checkCollision()) {
        gameOver();
        return;
    }
    
    animationId = requestAnimationFrame(gameLoop);
}

function startGame() {
    gameRunning = true;
    score = 0;
    scoreElement.textContent = score;
    jigglypuff.y = 300;
    jigglypuff.velocity = 0;
    jigglypuff.rotation = 0;
    pipes = [];
    
    startScreen.style.display = 'none';
    gameOverScreen.style.display = 'none';
    
    // Start music
    playRetroMusic();
    
    gameLoop();
}

function gameOver() {
    gameRunning = false;
    cancelAnimationFrame(animationId);
    finalScoreElement.textContent = `Score: ${score}`;
    gameOverScreen.style.display = 'block';
    
    // Stop music
    stopMusic();
}

// Event listeners
document.getElementById('startBtn').addEventListener('click', startGame);
document.getElementById('restartBtn').addEventListener('click', startGame);

// Keyboard and mouse controls
document.addEventListener('keydown', (e) => {
    if (e.code === 'Space') {
        e.preventDefault();
        if (!gameRunning && startScreen.style.display !== 'none') {
            startGame();
        } else {
            jump();
        }
    }
});

canvas.addEventListener('click', jump);
canvas.addEventListener('touchstart', (e) => {
    e.preventDefault();
    jump();
});

// Initial setup
startScreen.style.display = 'block';
gameOverScreen.style.display = 'none';

// Add music toggle button
const musicBtn = document.createElement('button');
musicBtn.id = 'musicBtn';
musicBtn.textContent = '🔇';
musicBtn.style.cssText = `
    position: absolute;
    top: 20px;
    right: 20px;
    background: rgba(255, 182, 193, 0.8);
    border: none;
    border-radius: 50%;
    width: 40px;
    height: 40px;
    font-size: 20px;
    cursor: pointer;
    transition: all 0.3s;
    z-index: 100;
`;
musicBtn.addEventListener('click', toggleMusic);
document.getElementById('gameContainer').appendChild(musicBtn);
