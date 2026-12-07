// Blue Dodge: drag to move, dodge red blocks, collect white orbs.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W, H, player, items, score, best = 0, spawnTimer, elapsed, last = 0;
let state = 'start'; // 'start' | 'play' | 'over'
let overAt = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch (e) {}

function resize() {
  const dpr = window.devicePixelRatio || 1;
  W = window.innerWidth;
  H = window.innerHeight;
  canvas.width = W * dpr;
  canvas.height = H * dpr;
  canvas.style.width = W + 'px';
  canvas.style.height = H + 'px';
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (player) {
    player.y = H - 100;
    player.x = Math.min(player.x, W - player.r);
  }
}

function reset() {
  player = { x: W / 2, y: H - 100, r: 20 };
  items = [];
  score = 0;
  spawnTimer = 0;
  elapsed = 0;
}

function move(e) {
  if (state === 'play') player.x = Math.max(player.r, Math.min(W - player.r, e.clientX));
}

canvas.addEventListener('pointerdown', e => {
  if (state === 'start' || (state === 'over' && performance.now() - overAt > 600)) {
    reset();
    state = 'play';
  }
  move(e);
});
canvas.addEventListener('pointermove', move);

function update(dt) {
  elapsed += dt;
  spawnTimer -= dt;
  if (spawnTimer <= 0) {
    const good = Math.random() < 0.25;
    const r = good ? 12 : 18;
    items.push({
      x: r + Math.random() * (W - 2 * r),
      y: -r, r, good,
      speed: 200 + Math.random() * 100 + elapsed * 6
    });
    spawnTimer = Math.max(0.25, 0.7 - elapsed * 0.008);
  }
  for (const it of items) {
    it.y += it.speed * dt;
    if (Math.hypot(it.x - player.x, it.y - player.y) < it.r + player.r - 4) {
      if (it.good) {
        score += 10;
        it.dead = true;
      } else {
        state = 'over';
        overAt = performance.now();
        best = Math.max(best, score);
        try { localStorage.setItem('best', best); } catch (e) {}
      }
    }
  }
  items = items.filter(it => !it.dead && it.y < H + it.r);
}

function text(str, y, size) {
  ctx.fillStyle = '#fff';
  ctx.font = `bold ${size}px sans-serif`;
  ctx.textAlign = 'center';
  ctx.fillText(str, W / 2, y);
}

function circle(x, y, r, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function draw() {
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#06142e');
  bg.addColorStop(1, '#0b4fa8');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  for (const it of items) {
    if (it.good) circle(it.x, it.y, it.r, '#e8fbff');
    else {
      ctx.fillStyle = '#ff5a6e';
      ctx.fillRect(it.x - it.r, it.y - it.r, it.r * 2, it.r * 2);
    }
  }
  circle(player.x, player.y, player.r, '#38c8ff');

  if (state === 'play') text(score, 70, 40);
  if (state === 'start') {
    text('BLUE DODGE', H / 2 - 40, 38);
    text('Tap to start', H / 2 + 10, 22);
    text('Dodge red, collect white', H / 2 + 45, 18);
  }
  if (state === 'over') {
    text('GAME OVER', H / 2 - 40, 38);
    text(`Score ${score}   Best ${best}`, H / 2 + 10, 22);
    text('Tap to play again', H / 2 + 45, 18);
  }
}

function loop(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  if (state === 'play') update(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();
reset();
requestAnimationFrame(loop);
