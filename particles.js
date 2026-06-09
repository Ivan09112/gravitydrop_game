const canvas = document.getElementById('bg-canvas');
const ctx = canvas.getContext('2d');

let width = canvas.width = window.innerWidth;
let height = canvas.height = window.innerHeight;

window.addEventListener('resize', () => {
  width = canvas.width = window.innerWidth;
  height = canvas.height = window.innerHeight;
  initParticles();
});

const particles = [];
const maxParticles = 120;
const connectionDistance = 100;
let mouse = { x: null, y: null, active: false };
let repellingMode = false;
let windX = 0;
let windY = 0;

class Particle {
  constructor() {
    this.reset();
  }

  reset() {
    this.x = Math.random() * width;
    this.y = Math.random() * height;
    this.vx = (Math.random() - 0.5) * 0.6;
    this.vy = (Math.random() - 0.5) * 0.6;
    this.radius = Math.random() * 2 + 1;
    this.color = Math.random() > 0.4 ? 'rgba(139, 92, 246, ' : 'rgba(6, 182, 212, ';
    this.opacity = Math.random() * 0.5 + 0.3;
  }

  update() {
    this.vx += windX * 0.05;
    this.vy += windY * 0.05;

    if (mouse.active && mouse.x !== null) {
      const dx = mouse.x - this.x;
      const dy = mouse.y - this.y;
      const dist = Math.hypot(dx, dy);

      if (dist < 250) {
        const force = (250 - dist) / 2000;
        const angle = Math.atan2(dy, dx);
        if (repellingMode) {
          this.vx -= Math.cos(angle) * force * 1.5;
          this.vy -= Math.sin(angle) * force * 1.5;
        } else {
          this.vx += Math.cos(angle) * force;
          this.vy += Math.sin(angle) * force;
        }
      }
    }

    this.x += this.vx;
    this.y += this.vy;
    this.vx *= 0.98;
    this.vy *= 0.98;

    if (this.x < 0 || this.x > width) this.vx *= -1;
    if (this.y < 0 || this.y > height) this.vy *= -1;

    if (this.x < -10) this.x = width + 10;
    if (this.x > width + 10) this.x = -10;
    if (this.y < -10) this.y = height + 10;
    if (this.y > height + 10) this.y = -10;
  }

  draw() {
    ctx.beginPath();
    ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
    ctx.fillStyle = this.color + this.opacity + ')';
    ctx.fill();
  }
}

function initParticles() {
  particles.length = 0;
  for (let i = 0; i < maxParticles; i++) {
    particles.push(new Particle());
  }
}

document.addEventListener('mousemove', (e) => {
  mouse.x = e.clientX;
  mouse.y = e.clientY;
  mouse.active = true;
});

document.addEventListener('mouseleave', () => {
  mouse.active = false;
  mouse.x = null;
  mouse.y = null;
});

document.addEventListener('mousedown', (e) => {
  if (e.button === 0) {
    particles.forEach(p => {
      const dx = p.x - e.clientX;
      const dy = p.y - e.clientY;
      const dist = Math.hypot(dx, dy);
      if (dist < 300) {
        const force = (300 - dist) / 10;
        const angle = Math.atan2(dy, dx);
        p.vx += Math.cos(angle) * force * 0.5;
        p.vy += Math.sin(angle) * force * 0.5;
      }
    });
  }
});

document.addEventListener('keydown', (e) => {
  if (e.code === 'Space') {
    e.preventDefault();
    repellingMode = !repellingMode;
    triggerFlash();
  }

  if (e.key === 'ArrowLeft') {
    windX = -1;
  }
  if (e.key === 'ArrowRight') {
    windX = 1;
  }
  if (e.key === 'ArrowUp') {
    windY = -1;
  }
  if (e.key === 'ArrowDown') {
    windY = 1;
  }
});

document.addEventListener('keyup', (e) => {
  if (['ArrowLeft', 'ArrowRight'].includes(e.key)) {
    windX = 0;
  }
  if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
    windY = 0;
  }
});

let flashOpacity = 0;
function triggerFlash() {
  flashOpacity = 0.4;
}

function drawConnections() {
  for (let i = 0; i < particles.length; i++) {
    for (let j = i + 1; j < particles.length; j++) {
      const dx = particles[i].x - particles[j].x;
      const dy = particles[i].y - particles[j].y;
      const dist = Math.hypot(dx, dy);

      if (dist < connectionDistance) {
        const alpha = (1 - dist / connectionDistance) * 0.15;
        ctx.beginPath();
        ctx.moveTo(particles[i].x, particles[i].y);
        ctx.lineTo(particles[j].x, particles[j].y);
        ctx.strokeStyle = repellingMode
          ? `rgba(249, 115, 22, ${alpha})`
          : `rgba(139, 92, 246, ${alpha})`;
        ctx.lineWidth = 1;
        ctx.stroke();
      }
    }
  }
}

function drawHUD() {
  ctx.save();
  ctx.font = 'bold 12px monospace';
  ctx.fillStyle = repellingMode ? '#f97316' : '#8b5cf6';
  ctx.textAlign = 'right';
  const text = repellingMode ? 'MODE: GRAVITY REPEL (SPACE)' : 'MODE: GRAVITY ATTRACT (SPACE)';
  ctx.fillText(text, width - 20, 40);

  if (mouse.active && mouse.x !== null) {
    ctx.beginPath();
    ctx.arc(mouse.x, mouse.y, 250, 0, Math.PI * 2);
    ctx.strokeStyle = repellingMode ? 'rgba(249, 115, 22, 0.04)' : 'rgba(139, 92, 246, 0.04)';
    ctx.lineWidth = 1.5;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
  }
  ctx.restore();
}

function loop() {
  ctx.clearRect(0, 0, width, height);

  ctx.strokeStyle = 'rgba(255, 255, 255, 0.015)';
  ctx.lineWidth = 1;
  const gridSize = 80;
  for (let x = 0; x < width; x += gridSize) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, height);
    ctx.stroke();
  }
  for (let y = 0; y < height; y += gridSize) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  if (flashOpacity > 0) {
    ctx.fillStyle = repellingMode ? `rgba(249, 115, 22, ${flashOpacity})` : `rgba(139, 92, 246, ${flashOpacity})`;
    ctx.fillRect(0, 0, width, height);
    flashOpacity -= 0.02;
  }

  particles.forEach(p => {
    p.update();
    p.draw();
  });

  drawConnections();
  drawHUD();

  requestAnimationFrame(loop);
}

initParticles();
loop();
