const canvas = document.getElementById('c');
const ctx = canvas.getContext('2d');
const W = canvas.width, H = canvas.height;
const infoEl = document.getElementById('info');
const statusEl = document.getElementById('status');
const pscoreEl = document.getElementById('pscore');
const cscoreEl = document.getElementById('cscore');
const rnumEl = document.getElementById('rnum');
const restartBtn = document.getElementById('restartBtn');

const CW = 38, CH = 32, GAP = 10, BALL_R = 10, GRAVITY = 0.28;

let playerScore = 0, cpuScore = 0, round = 1;
let playerCups = [], cpuCups = [];
let ball = null, animFrame = null;
let playerTurn = true, throwsLeft = 3, busy = false;

function makeCups(forCPU) {
  const cups = [], rows = [3, 2, 1];
  const baseY = forCPU ? 28 : H - 28 - CH;
  let row = 0;
  for (const count of rows) {
    const totalW = count * CW + (count - 1) * GAP;
    const startX = (W - totalW) / 2;
    for (let i = 0; i < count; i++) {
      const rowOffset = row * (CH + GAP) * (forCPU ? 1 : -1);
      cups.push({ x: startX + i * (CW + GAP), y: baseY + rowOffset, hit: false });
    }
    row++;
  }
  return cups;
}

function reset() {
  playerCups = makeCups(false);
  cpuCups = makeCups(true);
  ball = null; playerTurn = true; throwsLeft = 3; busy = false;
  infoEl.textContent = 'Click the TOP half to throw!';
  statusEl.textContent = '';
  restartBtn.style.display = 'none';
  draw();
}

function drawCup(cup, activeColor) {
  if (cup.hit) {
    ctx.globalAlpha = 0.2;
    ctx.strokeStyle = '#fff';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1.5;
    ctx.strokeRect(cup.x, cup.y, CW, CH);
    ctx.setLineDash([]);
    ctx.globalAlpha = 1;
    return;
  }
  ctx.fillStyle = activeColor;
  ctx.beginPath();
  ctx.moveTo(cup.x + 4, cup.y);
  ctx.lineTo(cup.x + CW - 4, cup.y);
  ctx.lineTo(cup.x + CW - 2, cup.y + CH);
  ctx.lineTo(cup.x + 2, cup.y + CH);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.fillStyle = 'rgba(245,197,24,0.55)';
  ctx.fillRect(cup.x + 5, cup.y + CH * 0.42, CW - 10, CH * 0.48);
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.fillRect(cup.x + 5, cup.y + CH * 0.42, CW - 10, 4);
}

function draw() {
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#2d5a2d';
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(255,255,255,0.1)';
  ctx.lineWidth = 2;
  ctx.setLineDash([10, 8]);
  ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#4a2a0a';
  ctx.fillRect(0, 0, 8, H); ctx.fillRect(W - 8, 0, 8, H);
  cpuCups.forEach(c => drawCup(c, '#c0392b'));
  playerCups.forEach(c => drawCup(c, '#2471a3'));
  ctx.font = 'bold 11px Arial';
  ctx.fillStyle = 'rgba(255,255,255,0.4)';
  ctx.textAlign = 'center';
  ctx.fillText('▲ CPU SIDE ▲', W / 2, H / 2 - 7);
  ctx.fillText('▼ YOUR SIDE ▼', W / 2, H / 2 + 17);
  if (playerTurn && !busy) {
    for (let i = 0; i < throwsLeft; i++) {
      ctx.beginPath();
      ctx.arc(W / 2 - (throwsLeft - 1) * 8 + i * 16, H - 10, 5, 0, Math.PI * 2);
      ctx.fillStyle = '#f5c518';
      ctx.fill();
    }
  }
  if (ball) {
    ctx.beginPath();
    ctx.arc(ball.x, ball.y, BALL_R, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.strokeStyle = '#cccccc';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(ball.x - 3, ball.y - 3, 3, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
  }
}

function animateBall(sx, sy, vx, vy, targets, onHit, onMiss) {
  let bx = sx, by = sy;
  ball = { x: bx, y: by };
  function step() {
    vy += GRAVITY;
    bx += vx; by += vy;
    if (bx < BALL_R) { bx = BALL_R; vx = Math.abs(vx) * 0.75; }
    if (bx > W - BALL_R) { bx = W - BALL_R; vx = -Math.abs(vx) * 0.75; }
    ball.x = bx; ball.y = by;
    draw();
    for (const cup of targets) {
      if (cup.hit) continue;
      const cx = cup.x + CW / 2, cy = cup.y + CH / 2;
      if (Math.abs(bx - cx) < CW / 2 + BALL_R - 7 && Math.abs(by - cy) < CH / 2 + BALL_R - 7) {
        ball = null; cup.hit = true; draw();
        onHit(); return;
      }
    }
    if (by > H + 40 || by < -60) { ball = null; draw(); onMiss(); return; }
    animFrame = requestAnimationFrame(step);
  }
  animFrame = requestAnimationFrame(step);
}

function checkWin() {
  if (cpuCups.every(c => c.hit)) { statusEl.textContent = '🏆 YOU WIN THE ROUND!'; endRound(); return true; }
  if (playerCups.every(c => c.hit)) { statusEl.textContent = '😅 CPU WINS THE ROUND!'; endRound(); return true; }
  return false;
}

function endRound() { busy = true; restartBtn.style.display = 'inline-block'; }

function cpuThrow() {
  busy = true;
  infoEl.textContent = 'CPU is throwing...';
  statusEl.textContent = '';
  const alive = playerCups.filter(c => !c.hit);
  if (!alive.length) { startPlayerTurn(); return; }
  const target = alive[Math.floor(Math.random() * alive.length)];
  const tx = target.x + CW / 2, ty = target.y + CH / 2;
  const sx = W / 2 + (Math.random() * 40 - 20), sy = 15;
  const tof = 26 + Math.random() * 6;
  let vx = (tx - sx) / tof;
  let vy = (ty - sy - 0.5 * GRAVITY * tof * tof) / tof;
  const hits = Math.random() > 0.38;
  if (!hits) { vx += (Math.random() - 0.5) * 4; vy += (Math.random() - 0.5) * 2; }
  setTimeout(() => {
    animateBall(sx, sy, vx, vy, playerCups,
      () => { cpuScore++; cscoreEl.textContent = cpuScore; statusEl.textContent = 'CPU scored! 😬'; if (!checkWin()) setTimeout(startPlayerTurn, 1000); },
      () => { statusEl.textContent = 'CPU missed!'; setTimeout(startPlayerTurn, 700); }
    );
  }, 500);
}

function startPlayerTurn() {
  playerTurn = true; throwsLeft = 3; busy = false;
  infoEl.textContent = 'Click the TOP half to throw! (' + throwsLeft + ' throws left)';
  statusEl.textContent = '';
  draw();
}

canvas.addEventListener('click', e => {
  if (!playerTurn || busy || throwsLeft <= 0) return;
  const rect = canvas.getBoundingClientRect();
  const cx = e.clientX - rect.left, cy = e.clientY - rect.top;
  if (cy >= H / 2) { statusEl.textContent = 'Aim at the top half — the CPU cups!'; return; }
  busy = true;
  throwsLeft--;
  statusEl.textContent = '';
  infoEl.textContent = '';
  const sx = W / 2, sy = H - 25;
  const tof = 22;
  const vx = (cx - sx) / tof;
  const vy = (cy - sy - 0.5 * GRAVITY * tof * tof) / tof;
  animateBall(sx, sy, vx, vy, cpuCups,
    () => {
      playerScore++; pscoreEl.textContent = playerScore;
      statusEl.textContent = 'Nice shot! 🍺';
      if (!checkWin()) setTimeout(cpuThrow, 900);
    },
    () => {
      if (throwsLeft > 0) {
        busy = false;
        infoEl.textContent = 'Miss! Click to throw again. (' + throwsLeft + ' left)';
        draw();
      } else {
        statusEl.textContent = 'Out of throws!';
        setTimeout(cpuThrow, 800);
      }
    }
  );
});

restartBtn.addEventListener('click', () => { round++; rnumEl.textContent = round; reset(); });

reset();
