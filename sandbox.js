const sCanvas = document.getElementById('sandbox-canvas');
const sCtx = sCanvas.getContext('2d');

let sWidth = sCanvas.width = sCanvas.parentElement.clientWidth;
let sHeight = sCanvas.height = sCanvas.parentElement.clientHeight;

window.addEventListener('resize', () => {
  sWidth = sCanvas.width = sCanvas.parentElement.clientWidth;
  sHeight = sCanvas.height = sCanvas.parentElement.clientHeight;
});

const bodies = [];
let gx = 0;
let gy = 0.25;
let gravityAngle = 0;
let showGrid = false;
let explosionRing = { x: 0, y: 0, r: 0, active: false, maxR: 150 };

const neonColors = [
  '#06b6d4',
  '#8b5cf6',
  '#f97316',
  '#10b981',
  '#ef4444',
  '#f43f5e',
  '#eab308'
];

class PhysicsBody {
  constructor(type, x, y, size, color) {
    this.type = type;
    this.x = x;
    this.y = y;
    this.vx = (Math.random() - 0.5) * 4;
    this.vy = (Math.random() - 0.5) * 4;
    this.color = color;
    this.restitution = 0.65;
    
    if (type === 'ball') {
      this.r = size;
      this.mass = Math.PI * size * size;
    } else {
      this.w = size * 2;
      this.h = size * 2;
      this.mass = this.w * this.h;
    }
  }

  update() {
    this.vx += gx;
    this.vy += gy;

    this.vx *= 0.99;
    this.vy *= 0.99;

    this.x += this.vx;
    this.y += this.vy;

    if (this.type === 'ball') {
      if (this.y > sHeight - this.r) {
        this.y = sHeight - this.r;
        this.vy = -this.vy * this.restitution;
        this.vx *= 0.95;
      }
      if (this.y < this.r) {
        this.y = this.r;
        this.vy = -this.vy * this.restitution;
      }
      if (this.x < this.r) {
        this.x = this.r;
        this.vx = -this.vx * this.restitution;
      }
      if (this.x > sWidth - this.r) {
        this.x = sWidth - this.r;
        this.vx = -this.vx * this.restitution;
      }
    } else {
      if (this.y > sHeight - this.h) {
        this.y = sHeight - this.h;
        this.vy = -this.vy * this.restitution;
        this.vx *= 0.95;
      }
      if (this.y < 0) {
        this.y = 0;
        this.vy = -this.vy * this.restitution;
      }
      if (this.x < 0) {
        this.x = 0;
        this.vx = -this.vx * this.restitution;
      }
      if (this.x > sWidth - this.w) {
        this.x = sWidth - this.w;
        this.vx = -this.vx * this.restitution;
      }
    }
  }

  draw() {
    sCtx.save();
    sCtx.shadowColor = this.color;
    sCtx.shadowBlur = 15;
    sCtx.fillStyle = this.color;

    if (this.type === 'ball') {
      sCtx.beginPath();
      sCtx.arc(this.x, this.y, this.r, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.beginPath();
      sCtx.arc(this.x - this.r*0.3, this.y - this.r*0.3, this.r * 0.2, 0, Math.PI*2);
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.4)';
      sCtx.fill();
    } else {
      sCtx.fillRect(this.x, this.y, this.w, this.h);
      sCtx.fillStyle = 'rgba(255, 255, 255, 0.2)';
      sCtx.fillRect(this.x + 2, this.y + 2, this.w - 4, this.h * 0.2);
    }
    sCtx.restore();
  }
}

function resolveSandboxCollisions() {
  for (let i = 0; i < bodies.length; i++) {
    for (let j = i + 1; j < bodies.length; j++) {
      const b1 = bodies[i];
      const b2 = bodies[j];

      if (b1.type === 'ball' && b2.type === 'ball') {
        const dx = b2.x - b1.x;
        const dy = b2.y - b1.y;
        const dist = Math.hypot(dx, dy);
        const minDist = b1.r + b2.r;

        if (dist < minDist) {
          const nx = dx / dist;
          const ny = dy / dist;
          const overlap = minDist - dist;

          b1.x -= nx * overlap * 0.5;
          b1.y -= ny * overlap * 0.5;
          b2.x += nx * overlap * 0.5;
          b2.y += ny * overlap * 0.5;

          const rvx = b2.vx - b1.vx;
          const rvy = b2.vy - b1.vy;
          const velAlongNormal = rvx * nx + rvy * ny;

          if (velAlongNormal < 0) {
            const restitution = Math.min(b1.restitution, b2.restitution);
            const impulse = -(1 + restitution) * velAlongNormal / (1/b1.mass + 1/b2.mass);
            b1.vx -= (nx * impulse) / b1.mass;
            b1.vy -= (ny * impulse) / b1.mass;
            b2.vx += (nx * impulse) / b2.mass;
            b2.vy += (ny * impulse) / b2.mass;
          }
        }
      }

      else if (b1.type === 'box' && b2.type === 'box') {
        const overlapX = Math.min(b1.x + b1.w, b2.x + b2.w) - Math.max(b1.x, b2.x);
        const overlapY = Math.min(b1.y + b1.h, b2.y + b2.h) - Math.max(b1.y, b2.y);

        if (overlapX > 0 && overlapY > 0) {
          if (overlapX < overlapY) {
            const sign = (b2.x + b2.w/2) > (b1.x + b1.w/2) ? 1 : -1;
            b1.x -= sign * overlapX * 0.5;
            b2.x += sign * overlapX * 0.5;

            const temp = b1.vx;
            b1.vx = b2.vx * b1.restitution;
            b2.vx = temp * b2.restitution;
          } else {
            const sign = (b2.y + b2.h/2) > (b1.y + b1.h/2) ? 1 : -1;
            b1.y -= sign * overlapY * 0.5;
            b2.y += sign * overlapY * 0.5;

            const temp = b1.vy;
            b1.vy = b2.vy * b1.restitution;
            b2.vy = temp * b2.restitution;
          }
        }
      }

      else {
        const ball = b1.type === 'ball' ? b1 : b2;
        const box = b1.type === 'box' ? b1 : b2;

        const closestX = Math.max(box.x, Math.min(ball.x, box.x + box.w));
        const closestY = Math.max(box.y, Math.min(ball.y, box.y + box.h));

        const dx = ball.x - closestX;
        const dy = ball.y - closestY;
        const dist = Math.hypot(dx, dy);

        if (dist < ball.r) {
          const nx = dist === 0 ? 0 : dx / dist;
          const ny = dist === 0 ? -1 : dy / dist;
          const overlap = ball.r - dist;

          ball.x += nx * overlap;
          ball.y += ny * overlap;

          const velAlongNormal = ball.vx * nx + ball.vy * ny;
          if (velAlongNormal < 0) {
            ball.vx -= nx * velAlongNormal * (1 + ball.restitution);
            ball.vy -= ny * velAlongNormal * (1 + ball.restitution);
          }
        }
      }
    }
  }
}

sCanvas.addEventListener('mousedown', (e) => {
  const rect = sCanvas.getBoundingClientRect();
  const clickX = e.clientX - rect.left;
  const clickY = e.clientY - rect.top;

  const typeSelect = document.getElementById('spawn-type').value;
  const size = parseInt(document.getElementById('spawn-size').value);
  const color = neonColors[Math.floor(Math.random() * neonColors.length)];

  let type = typeSelect;
  if (typeSelect === 'both') {
    type = Math.random() > 0.5 ? 'ball' : 'box';
  }

  const spawnX = type === 'box' ? clickX - size : clickX;
  const spawnY = type === 'box' ? clickY - size : clickY;

  bodies.push(new PhysicsBody(type, spawnX, spawnY, size, color));
  updateHUD();
});

document.getElementById('btn-clear').addEventListener('click', clearScene);

function clearScene() {
  bodies.length = 0;
  updateHUD();
}

function setGravity(angleDeg) {
  gravityAngle = angleDeg;
  const rad = (angleDeg * Math.PI) / 180;
  
  if (angleDeg === 0) { gx = 0; gy = 0.25; }
  else if (angleDeg === 90) { gx = -0.25; gy = 0; }
  else if (angleDeg === 180) { gx = 0; gy = -0.25; }
  else if (angleDeg === 270) { gx = 0.25; gy = 0; }

  const arrow = document.getElementById('gravity-arrow');
  arrow.style.transform = `rotate(${angleDeg}deg)`;

  updateHUD();
}

window.addEventListener('keydown', (e) => {
  if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
    setGravity(0);
  }
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    setGravity(90);
  }
  if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
    setGravity(180);
  }
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
    setGravity(270);
  }
  if (e.key === 'c' || e.key === 'C') {
    clearScene();
  }
  if (e.key === 'g' || e.key === 'G') {
    showGrid = !showGrid;
    updateHUD();
  }
  if (e.code === 'Space') {
    e.preventDefault();
    triggerExplosion();
  }
});

function triggerExplosion() {
  const cx = sWidth / 2;
  const cy = sHeight / 2;

  explosionRing.x = cx;
  explosionRing.y = cy;
  explosionRing.r = 0;
  explosionRing.active = true;

  bodies.forEach(b => {
    const bodyX = b.type === 'ball' ? b.x : b.x + b.w/2;
    const bodyY = b.type === 'ball' ? b.y : b.y + b.h/2;
    
    const dx = bodyX - cx;
    const dy = bodyY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist < 300) {
      const force = (300 - dist) / 12;
      const angle = Math.atan2(dy, dx);
      b.vx += Math.cos(angle) * force;
      b.vy += Math.sin(angle) * force;
    }
  });
}

function updateHUD() {
  document.getElementById('hud-objects').textContent = `Объекты: ${bodies.length}`;
  document.getElementById('hud-gravity').textContent = `Гравитация: 0.25g, ${gravityAngle}°`;
  document.getElementById('hud-grid').textContent = `Отображение сетки: ${showGrid ? 'Вкл' : 'Выкл'}`;
}

function initSandboxScene() {
  bodies.length = 0;
  
  for (let i = 0; i < 10; i++) {
    const size = 15 + Math.random() * 10;
    const px = 100 + Math.random() * (sWidth - 200);
    const py = 100 + Math.random() * (sHeight - 200);
    const color = neonColors[i % neonColors.length];
    const type = Math.random() > 0.5 ? 'ball' : 'box';
    bodies.push(new PhysicsBody(type, px, py, size, color));
  }
  
  setGravity(0);
  updateHUD();
}

function drawGridMesh() {
  sCtx.save();
  sCtx.strokeStyle = 'rgba(6, 182, 212, 0.08)';
  sCtx.lineWidth = 1.5;
  const cellSize = 50;

  for (let x = 0; x < sWidth; x += cellSize) {
    sCtx.beginPath();
    sCtx.moveTo(x, 0);
    sCtx.lineTo(x, sHeight);
    sCtx.stroke();
  }
  for (let y = 0; y < sHeight; y += cellSize) {
    sCtx.beginPath();
    sCtx.moveTo(0, y);
    sCtx.lineTo(sWidth, y);
    sCtx.stroke();
  }
  sCtx.restore();
}

function sandboxLoop() {
  sCtx.fillStyle = '#020205';
  sCtx.fillRect(0, 0, sWidth, sHeight);

  if (showGrid) {
    drawGridMesh();
  }

  if (explosionRing.active) {
    sCtx.save();
    sCtx.beginPath();
    sCtx.arc(explosionRing.x, explosionRing.y, explosionRing.r, 0, Math.PI * 2);
    sCtx.strokeStyle = `rgba(139, 92, 246, ${1 - (explosionRing.r / explosionRing.maxR)})`;
    sCtx.lineWidth = 4;
    sCtx.shadowColor = '#8b5cf6';
    sCtx.shadowBlur = 20;
    sCtx.stroke();
    sCtx.restore();

    explosionRing.r += 6;
    if (explosionRing.r >= explosionRing.maxR) {
      explosionRing.active = false;
    }
  }

  bodies.forEach(b => {
    b.update();
    b.draw();
  });

  resolveSandboxCollisions();

  requestAnimationFrame(sandboxLoop);
}

initSandboxScene();
sandboxLoop();
