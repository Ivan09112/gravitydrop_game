const discCanvas = document.getElementById('disc-canvas');
const discCtx = discCanvas.getContext('2d');

const CX = 200;
const CY = 200;
const DISC_RADIUS = 180;

let discAngle = 0;
let angularVelocity = 0;
let isDragging = false;
let startDragAngle = 0;
let prevDragAngle = 0;

let keyAccel = 0;

const balls = [];
const ballColors = [
  '#8b5cf6',
  '#06b6d4',
  '#f97316',
  '#a855f7',
  '#3b82f6',
  '#14b8a6',
  '#f43f5e',
  '#eab308'
];


const localPegs = [
  { x: 0, y: 0, r: 25 },
  { x: -90, y: 0, r: 12 },
  { x: 90, y: 0, r: 12 },
  { x: 0, y: -90, r: 12 },
  { x: 0, y: 90, r: 12 },
  { x: -60, y: -60, r: 10 },
  { x: 60, y: -60, r: 10 },
  { x: -60, y: 60, r: 10 },
  { x: 60, y: 60, r: 10 }
];

class Ball {
  constructor(x, y, r, color) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.r = r;
    this.color = color;
    this.mass = r * r;
  }

  update(gForce) {
    this.vy += gForce;

    this.vx *= 0.99;
    this.vy *= 0.99;

    this.x += this.vx;
    this.y += this.vy;
  }
}

function initBalls() {
  balls.length = 0;
  for (let i = 0; i < 8; i++) {
    const angle = (i / 8) * Math.PI * 2;
    const dist = 40 + Math.random() * 20;
    const bx = CX + Math.cos(angle) * dist;
    const by = CY + Math.sin(angle) * dist - 30;
    balls.push(new Ball(bx, by, 9 + Math.random() * 4, ballColors[i % ballColors.length]));
  }
  document.getElementById('balls-count').textContent = balls.length;
}

function localToScreen(lx, ly, angle) {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  return {
    x: CX + lx * cos - ly * sin,
    y: CY + lx * sin + ly * cos
  };
}

const discContainer = document.getElementById('disc-container');

discContainer.addEventListener('mousedown', (e) => {
  isDragging = true;
  const rect = discCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left - CX;
  const my = e.clientY - rect.top - CY;
  startDragAngle = Math.atan2(my, mx);
  prevDragAngle = startDragAngle;
  angularVelocity = 0;
});

window.addEventListener('mousemove', (e) => {
  if (!isDragging) return;
  const rect = discCanvas.getBoundingClientRect();
  const mx = e.clientX - rect.left - CX;
  const my = e.clientY - rect.top - CY;
  const currentAngle = Math.atan2(my, mx);

  let delta = currentAngle - prevDragAngle;

  if (delta > Math.PI) delta -= Math.PI * 2;
  if (delta < -Math.PI) delta += Math.PI * 2;

  discAngle += delta;
  angularVelocity = delta * 0.8;

  prevDragAngle = currentAngle;
});

window.addEventListener('mouseup', () => {
  isDragging = false;
});

window.addEventListener('keydown', (e) => {
  if (e.key === 'a' || e.key === 'A' || e.key === 'ArrowLeft') {
    keyAccel = -0.005;
  }
  if (e.key === 'd' || e.key === 'D' || e.key === 'ArrowRight') {
    keyAccel = 0.005;
  }
  if (e.key === 'r' || e.key === 'R') {
    initBalls();
    discAngle = 0;
    angularVelocity = 0;
  }
});

window.addEventListener('keyup', (e) => {
  if (['a', 'A', 'd', 'D', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
    keyAccel = 0;
  }
});

function resolveCollisions() {
  const g = 0.18;

  balls.forEach(b => {
    b.update(g);

    const dx = b.x - CX;
    const dy = b.y - CY;
    const dist = Math.hypot(dx, dy);
    const maxDist = DISC_RADIUS - b.r;

    if (dist > maxDist) {
      const nx = -dx / dist;
      const ny = -dy / dist;

      b.x = CX - nx * maxDist;
      b.y = CY - ny * maxDist;

      const wallVx = -angularVelocity * dy;
      const wallVy = angularVelocity * dx;

      const rvx = b.vx - wallVx;
      const rvy = b.vy - wallVy;

      const velAlongNormal = rvx * nx + rvy * ny;
      if (velAlongNormal < 0) {
        const restitution = 0.6;
        const impulse = -(1 + restitution) * velAlongNormal;
        b.vx += nx * impulse + wallVx * 0.15;
        b.vy += ny * impulse + wallVy * 0.15;
      }
    }

    localPegs.forEach(peg => {
      const pegPos = localToScreen(peg.x, peg.y, discAngle);
      const pdx = b.x - pegPos.x;
      const pdy = b.y - pegPos.y;
      const pdist = Math.hypot(pdx, pdy);
      const minDist = b.r + peg.r;

      if (pdist < minDist) {
        const pnx = pdx / pdist;
        const pny = pdy / pdist;

        b.x = pegPos.x + pnx * minDist;
        b.y = pegPos.y + pny * minDist;

        const pegScreenX = pegPos.x - CX;
        const pegScreenY = pegPos.y - CY;
        const pegVx = -angularVelocity * pegScreenY;
        const pegVy = angularVelocity * pegScreenX;

        const rvx = b.vx - pegVx;
        const rvy = b.vy - pegVy;

        const velAlongNormal = rvx * pnx + rvy * pny;
        if (velAlongNormal < 0) {
          const restitution = 0.5;
          const impulse = -(1 + restitution) * velAlongNormal;
          b.vx += pnx * impulse + pegVx * 0.2;
          b.vy += pny * impulse + pegVy * 0.2;
        }
      }
    });
  });

  for (let i = 0; i < balls.length; i++) {
    for (let j = i + 1; j < balls.length; j++) {
      const b1 = balls[i];
      const b2 = balls[j];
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
          const restitution = 0.6;
          const impulse = -(1 + restitution) * velAlongNormal / (1 / b1.mass + 1 / b2.mass);

          b1.vx -= (nx * impulse) / b1.mass;
          b1.vy -= (ny * impulse) / b1.mass;
          b2.vx += (nx * impulse) / b2.mass;
          b2.vy += (ny * impulse) / b2.mass;
        }
      }
    }
  }
}

function updateDiscPhysics() {
  if (!isDragging) {
    angularVelocity += keyAccel;
    angularVelocity *= 0.975;
    discAngle += angularVelocity;
  }

  const deg = Math.round((discAngle * 180 / Math.PI) % 360);
  const correctedDeg = deg < 0 ? deg + 360 : deg;
  document.getElementById('angle-status').textContent = `Угол диска: ${correctedDeg}°`;

  const statusSpan = document.getElementById('rotation-status');
  if (Math.abs(angularVelocity) < 0.001) {
    statusSpan.textContent = 'Вращение: Статично';
    statusSpan.parentElement.style.color = 'var(--accent-purple)';
  } else if (angularVelocity > 0) {
    statusSpan.textContent = `Вращение: Вправо (${(angularVelocity * 10).toFixed(1)} rad/s)`;
    statusSpan.parentElement.style.color = 'var(--accent-cyan)';
  } else {
    statusSpan.textContent = `Вращение: Влево (${Math.abs(angularVelocity * 10).toFixed(1)} rad/s)`;
    statusSpan.parentElement.style.color = 'var(--accent-orange)';
  }
}

function drawDisc() {
  discCtx.clearRect(0, 0, 400, 400);

  discCtx.save();

  discCtx.beginPath();
  discCtx.arc(CX, CY, DISC_RADIUS, 0, Math.PI * 2);
  discCtx.fillStyle = 'rgba(255, 255, 255, 0.02)';
  discCtx.fill();

  discCtx.strokeStyle = 'rgba(255, 255, 255, 0.1)';
  discCtx.lineWidth = 4;
  discCtx.stroke();

  discCtx.translate(CX, CY);
  discCtx.rotate(discAngle);

  discCtx.strokeStyle = 'rgba(255, 255, 255, 0.03)';
  discCtx.lineWidth = 1;
  for (let r = 40; r < DISC_RADIUS; r += 40) {
    discCtx.beginPath();
    discCtx.arc(0, 0, r, 0, Math.PI * 2);
    discCtx.stroke();
  }

  for (let a = 0; a < Math.PI * 2; a += Math.PI / 4) {
    discCtx.beginPath();
    discCtx.moveTo(0, 0);
    discCtx.lineTo(Math.cos(a) * DISC_RADIUS, Math.sin(a) * DISC_RADIUS);
    discCtx.stroke();
  }

  localPegs.forEach(peg => {
    discCtx.beginPath();
    discCtx.arc(peg.x, peg.y, peg.r, 0, Math.PI * 2);

    const grad = discCtx.createRadialGradient(peg.x, peg.y, 0, peg.x, peg.y, peg.r);
    grad.addColorStop(0, 'rgba(6, 182, 212, 0.4)');
    grad.addColorStop(0.8, 'rgba(139, 92, 246, 0.2)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0.05)');

    discCtx.fillStyle = grad;
    discCtx.fill();
    discCtx.strokeStyle = 'rgba(139, 92, 246, 0.3)';
    discCtx.lineWidth = 2;
    discCtx.stroke();

    discCtx.beginPath();
    discCtx.arc(peg.x, peg.y, 2, 0, Math.PI * 2);
    discCtx.fillStyle = '#fff';
    discCtx.fill();
  });

  discCtx.restore();

  balls.forEach(b => {
    discCtx.save();

    discCtx.beginPath();
    discCtx.arc(b.x, b.y, b.r, 0, Math.PI * 2);

    const grad = discCtx.createRadialGradient(b.x - b.r * 0.3, b.y - b.r * 0.3, 0, b.x, b.y, b.r);
    grad.addColorStop(0, '#fff');
    grad.addColorStop(0.4, b.color);
    grad.addColorStop(1, '#000');

    discCtx.fillStyle = grad;
    discCtx.shadowColor = b.color;
    discCtx.shadowBlur = 10;
    discCtx.fill();

    discCtx.strokeStyle = 'rgba(255, 255, 255, 0.2)';
    discCtx.lineWidth = 1;
    discCtx.stroke();

    discCtx.restore();
  });
}

function mechanicsLoop() {
  updateDiscPhysics();
  resolveCollisions();
  drawDisc();
  requestAnimationFrame(mechanicsLoop);
}

initBalls();
mechanicsLoop();
