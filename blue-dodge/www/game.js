// Blue Dodge: drag to move, dodge red blocks, collect white orbs.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
let W, H, player, items, score, best = 0, spawnTimer, elapsed, last = 0;
let state = 'start'; // 'start' | 'play' | 'over'
let overAt = 0;
try { best = Number(localStorage.getItem('best')) || 0; } catch (e) {}

// ---- sounds (made in code, no audio files needed) ----
let audio;
function tone(from, to, time, type, volume) {
  if (!audio) return;
  const osc = audio.createOscillator(), gain = audio.createGain(), t = audio.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(from, t);
  osc.frequency.exponentialRampToValueAtTime(to, t + time);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.001, t + time);
  osc.connect(gain).connect(audio.destination);
  osc.start(t);
  osc.stop(t + time);
}
function unlockAudio() {
  const Ctx = window.AudioContext || window.webkitAudioContext;
  if (!Ctx) return;
  if (!audio) audio = new Ctx();
  if (audio.state === 'suspended') audio.resume();
}
const startSound = () => tone(300, 900, 0.25, 'triangle', 0.2);
const collectSound = () => tone(700, 1500, 0.12, 'sine', 0.25);
const crashSound = () => tone(220, 40, 0.5, 'sawtooth', 0.3);

// ---- effects ----
let particles = [], shake = 0;
const stars = Array.from({ length: 40 }, () => ({ x: Math.random(), y: Math.random(), s: 1 + Math.random() * 2 }));

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2, v = 60 + Math.random() * 220;
    particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 0.7, color });
  }
}

function updateEffects(dt) {
  for (const s of stars) s.y = (s.y + s.s * 0.03 * dt) % 1;
  for (const q of particles) {
    q.x += q.vx * dt;
    q.y += q.vy * dt;
    q.life -= dt;
  }
  particles = particles.filter(q => q.life > 0);
  shake = Math.max(0, shake - dt * 40);
}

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
  particles = [];
  shake = 0;
}

function move(e) {
  if (state === 'play') player.x = Math.max(player.r, Math.min(W - player.r, e.clientX));
}

canvas.addEventListener('pointerdown', e => {
  unlockAudio();
  if (state === 'start' || (state === 'over' && performance.now() - overAt > 600)) {
    reset();
    state = 'play';
    startSound();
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
        collectSound();
        burst(it.x, it.y, '#e8fbff', 16);
      } else {
        state = 'over';
        overAt = performance.now();
        best = Math.max(best, score);
        try { localStorage.setItem('best', best); } catch (e) {}
        crashSound();
        burst(player.x, player.y, '#38c8ff', 40);
        shake = 14;
        if (navigator.vibrate) navigator.vibrate(150);
        break;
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
  ctx.fillStyle = 'rgba(190,230,255,0.5)';
  for (const s of stars) ctx.fillRect(s.x * W, s.y * H, s.s, s.s);

  ctx.save();
  ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
  for (const it of items) {
    ctx.shadowBlur = 16;
    ctx.shadowColor = it.good ? '#e8fbff' : '#ff5a6e';
    if (it.good) circle(it.x, it.y, it.r, '#e8fbff');
    else {
      ctx.fillStyle = '#ff5a6e';
      ctx.fillRect(it.x - it.r, it.y - it.r, it.r * 2, it.r * 2);
    }
  }
  ctx.shadowBlur = 24;
  ctx.shadowColor = '#38c8ff';
  if (state !== 'over') circle(player.x, player.y, player.r, '#38c8ff');
  ctx.shadowBlur = 0;
  for (const q of particles) {
    ctx.globalAlpha = Math.max(0, q.life / 0.7);
    circle(q.x, q.y, 3, q.color);
  }
  ctx.globalAlpha = 1;
  ctx.restore();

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
  updateEffects(dt);
  draw();
  requestAnimationFrame(loop);
}

window.addEventListener('resize', resize);
resize();
reset();
requestAnimationFrame(loop);
