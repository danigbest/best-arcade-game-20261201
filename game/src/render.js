// Every pixel: the void, the lantern-ship, the shades, the embers,
// the particles and floaters, the HUD, and the title / pause /
// game-over screens. All drawing is canvas 2D, no images, no fonts
// loaded from anywhere — the page's own stack only.
import { FIELD, SHIP, LIGHT, LIVES, COMBO_MAX, SHADES, EMBER, COLORS, SCREENS } from './config.js';

function lanternPath(ctx, x, y, r, angle) {
  // A teardrop: round belly, pointed flame-tip forward.
  ctx.beginPath();
  ctx.moveTo(x + Math.cos(angle) * r * 1.5, y + Math.sin(angle) * r * 1.5);
  ctx.bezierCurveTo(
    x + Math.cos(angle + 1.1) * r * 1.15, y + Math.sin(angle + 1.1) * r * 1.15,
    x + Math.cos(angle + 2.4) * r * 0.9, y + Math.sin(angle + 2.4) * r * 0.9,
    x - Math.cos(angle) * r * 0.95, y - Math.sin(angle) * r * 0.95,
  );
  ctx.bezierCurveTo(
    x + Math.cos(angle - 2.4) * r * 0.9, y + Math.sin(angle - 2.4) * r * 0.9,
    x + Math.cos(angle - 1.1) * r * 1.15, y + Math.sin(angle - 1.1) * r * 1.15,
    x + Math.cos(angle) * r * 1.5, y + Math.sin(angle) * r * 1.5,
  );
  ctx.closePath();
}

function drawBackground(ctx, world) {
  const grad = ctx.createLinearGradient(0, 0, 0, FIELD.height);
  grad.addColorStop(0, COLORS.voidTop);
  grad.addColorStop(1, COLORS.voidBottom);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);

  // Three soft nebula glows, fixed in the field.
  const nebulae = [
    [300, 170, 260, COLORS.nebulaA],
    [1010, 520, 300, COLORS.nebulaB],
    [880, 120, 200, COLORS.nebulaC],
  ];
  for (const [x, y, r, color] of nebulae) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }

  // Parallax stars, twinkling slowly.
  for (const s of world.stars) {
    const tw = 0.55 + 0.45 * Math.sin(world.time * 1.6 + s.phase);
    ctx.globalAlpha = 0.35 + 0.6 * tw * s.depth;
    ctx.fillStyle = '#dfe6ff';
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawShip(ctx, world) {
  const ship = world.ship;
  if (world.state === 'over') return;
  const blink = ship.invuln > 0 && Math.floor(world.time * 14) % 2 === 0;
  ctx.save();
  ctx.translate(ship.x, ship.y);
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  ctx.globalAlpha = blink ? 0.35 : 1;

  // Warm halo so the ship reads even at contact-sheet size.
  const halo = ctx.createRadialGradient(0, 0, 4, 0, 0, SHIP.radius * 3.1);
  halo.addColorStop(0, 'rgba(255, 201, 77, 0.5)');
  halo.addColorStop(1, 'rgba(255, 201, 77, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, SHIP.radius * 3.1, 0, Math.PI * 2);
  ctx.fill();

  // Bold hull: dark outline, gold body, bright core flame.
  lanternPath(ctx, 0, 0, SHIP.radius, ship.angle);
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#7a4d00';
  ctx.stroke();
  const body = ctx.createLinearGradient(-SHIP.radius, 0, SHIP.radius, 0);
  body.addColorStop(0, COLORS.goldDeep);
  body.addColorStop(0.55, COLORS.gold);
  body.addColorStop(1, COLORS.goldBright);
  ctx.fillStyle = body;
  ctx.fill();

  // Core flame.
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(0, 0, SHIP.radius * 0.42, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffdf6b';
  ctx.beginPath();
  ctx.arc(0, 0, SHIP.radius * 0.24, 0, Math.PI * 2);
  ctx.fill();

  // Dash trail.
  if (ship.dashing > 0) {
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = COLORS.gold;
    lanternPath(ctx, -Math.cos(ship.angle) * 34, -Math.sin(ship.angle) * 34, SHIP.radius * 0.7, ship.angle);
    ctx.fill();
  }
  ctx.restore();
}

function drawShades(ctx, world) {
  for (const s of world.shades) {
    const def = SHADES[s.kind];
    ctx.save();
    ctx.translate(s.x, s.y);
    const wob = 1 + 0.06 * Math.sin(world.time * 3 + s.phase);
    ctx.scale(wob, wob);

    // Dark body with a glowing coloured rim.
    ctx.beginPath();
    ctx.arc(0, 0, s.radius, 0, Math.PI * 2);
    ctx.fillStyle = COLORS.ink;
    ctx.fill();
    ctx.lineWidth = s.kind === 'brute' ? 5 : 3.5;
    ctx.strokeStyle = def.rim;
    ctx.shadowColor = def.rim;
    ctx.shadowBlur = 14;
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Hit flash.
    if (s.flash > 0) {
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // Eyes, always facing the ship.
    const ang = Math.atan2(world.ship.y - s.y, world.ship.x - s.x);
    const ex = Math.cos(ang) * s.radius * 0.34;
    const ey = Math.sin(ang) * s.radius * 0.34;
    const eyeR = Math.max(2.5, s.radius * 0.14);
    ctx.fillStyle = def.eye;
    ctx.beginPath();
    ctx.arc(ex - eyeR * 1.1, ey - eyeR * 0.6, eyeR, 0, Math.PI * 2);
    ctx.arc(ex + eyeR * 1.1, ey - eyeR * 0.6, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Darter telegraph: a bright ring while it aims.
    if (s.kind === 'darter' && s.mode === 'aim') {
      ctx.globalAlpha = 0.65 + 0.35 * Math.sin(world.time * 18);
      ctx.lineWidth = 3;
      ctx.strokeStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, 0, s.radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // Brute health pips.
    if (s.kind === 'brute' && s.hp < s.maxHp) {
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < s.maxHp; i += 1) {
        ctx.globalAlpha = i < s.hp ? 0.9 : 0.25;
        ctx.fillRect(-s.maxHp * 5 + i * 10, -s.radius - 14, 7, 4);
      }
      ctx.globalAlpha = 1;
    }
    ctx.restore();
  }
}

function drawEmbers(ctx, world) {
  for (const e of world.embers) {
    const fade = e.age > EMBER.lifetime - 2 ? (EMBER.lifetime - e.age) / 2 : 1;
    ctx.save();
    ctx.globalAlpha = Math.max(0.15, fade);
    const g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, EMBER.radius * 2.4);
    g.addColorStop(0, 'rgba(255, 214, 106, 0.85)');
    g.addColorStop(1, 'rgba(255, 214, 106, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(e.x, e.y, EMBER.radius * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.goldBright;
    ctx.beginPath();
    ctx.arc(e.x, e.y, EMBER.radius * 0.62, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawBullets(ctx, world) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const b of world.bullets) {
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 5;
    ctx.shadowColor = '#ffc94d';
    ctx.shadowBlur = 10;
    ctx.beginPath();
    ctx.moveTo(b.x - b.vx * 0.02, b.y - b.vy * 0.02);
    ctx.lineTo(b.x, b.y);
    ctx.stroke();
  }
  ctx.restore();
}

function drawParticles(ctx, world) {
  for (const p of world.particles) {
    ctx.globalAlpha = 1 - p.age / p.life;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = 'bold 20px "Trebuchet MS", Verdana, sans-serif';
  for (const f of world.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.restore();
}

function drawHud(ctx, world) {
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 44px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 52);
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('S C O R E', FIELD.width / 2, 74);

  // Combo under the score.
  if (world.combo >= 2) {
    ctx.font = 'bold 22px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillStyle = '#ff9de2';
    ctx.fillText(`COMBO x${world.combo}`, FIELD.width / 2, 104);
  }

  // Wave, top-left.
  ctx.textAlign = 'left';
  ctx.fillStyle = COLORS.hudText;
  ctx.font = 'bold 30px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`WAVE ${Math.max(1, world.wave)}`, 24, 48);
  ctx.font = 'bold 14px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  const left = world.waveState === 'spawning'
    ? `${world.shades.length} SHADES · ${world.spawnBudget} TO COME`
    : world.waveState === 'breather' ? 'WAVE CLEAR' : `${world.shades.length} SHADES`;
  ctx.fillText(left, 24, 72);

  // Lanterns, top-right.
  ctx.textAlign = 'right';
  for (let i = 0; i < LIVES; i += 1) {
    const x = FIELD.width - 30 - i * 36;
    const y = 36;
    ctx.globalAlpha = i < world.lives ? 1 : 0.22;
    ctx.fillStyle = COLORS.gold;
    ctx.beginPath();
    ctx.arc(x, y, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff6d8';
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('L A N T E R N S', FIELD.width - 24, 66);

  // Light meter, bottom-centre.
  const barW = 320;
  const barX = FIELD.width / 2 - barW / 2;
  const barY = FIELD.height - 34;
  ctx.fillStyle = 'rgba(10, 10, 26, 0.7)';
  ctx.fillRect(barX - 6, barY - 6, barW + 12, 16);
  ctx.fillStyle = '#3a2c5e';
  ctx.fillRect(barX, barY, barW, 4);
  const fill = Math.max(0, world.light / LIGHT.max);
  const grad = ctx.createLinearGradient(barX, 0, barX + barW, 0);
  grad.addColorStop(0, COLORS.goldDeep);
  grad.addColorStop(1, COLORS.goldBright);
  ctx.fillStyle = grad;
  ctx.fillRect(barX, barY, barW * fill, 4);
  ctx.textAlign = 'center';
  ctx.font = 'bold 13px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.hudDim;
  ctx.fillText('LIGHT — SPACE TO DASH', FIELD.width / 2, barY - 12);

  // Hints, bottom-left.
  ctx.textAlign = 'left';
  ctx.font = 'bold 12px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = 'rgba(185, 168, 216, 0.75)';
  ctx.fillText('M SOUND · P PAUSE', 24, FIELD.height - 18);
  ctx.restore();
}

function drawBanner(ctx, world) {
  if (world.bannerTimer <= 0 || !world.banner) return;
  ctx.save();
  ctx.globalAlpha = Math.min(1, world.bannerTimer);
  ctx.textAlign = 'center';
  ctx.font = 'bold 40px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillStyle = COLORS.goldBright;
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 18;
  ctx.fillText(world.banner, FIELD.width / 2, 190);
  ctx.restore();
}

function dim(ctx, alpha) {
  ctx.fillStyle = `rgba(4, 5, 16, ${alpha})`;
  ctx.fillRect(0, 0, FIELD.width, FIELD.height);
}

function drawTitle(ctx, world) {
  dim(ctx, 0.45);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = 'bold 84px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = COLORS.gold;
  ctx.shadowBlur = 26;
  ctx.fillText(SCREENS.title, FIELD.width / 2, 250);
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#e8dcff';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(SCREENS.tagline, FIELD.width / 2, 296);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '18px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('WASD / ARROWS or MOUSE to steer · AUTO-FIRE', FIELD.width / 2, 372);
  ctx.fillText('SPACE to dash · Grab golden embers — risky ones pay triple', FIELD.width / 2, 402);
  ctx.fillText('P pause · M sound', FIELD.width / 2, 432);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.fillStyle = COLORS.goldBright;
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('CLICK OR PRESS ENTER TO DRIFT', FIELD.width / 2, 510);
  }
  if (world.best > 0) {
    ctx.fillStyle = COLORS.hudDim;
    ctx.font = 'bold 18px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText(`BEST ${world.best}`, FIELD.width / 2, 556);
  }
  ctx.restore();
}

function drawPause(ctx) {
  dim(ctx, 0.55);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = 'bold 56px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('PAUSED', FIELD.width / 2, 330);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = '20px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('Press P or click to keep drifting', FIELD.width / 2, 380);
  ctx.restore();
}

function drawGameOver(ctx, world) {
  dim(ctx, 0.62);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 64px "Trebuchet MS", Verdana, sans-serif';
  ctx.shadowColor = '#ff5a4e';
  ctx.shadowBlur = 22;
  ctx.fillText(SCREENS.gameOver, FIELD.width / 2, 240);
  ctx.shadowBlur = 0;
  ctx.fillStyle = COLORS.goldBright;
  ctx.font = 'bold 72px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(String(world.score), FIELD.width / 2, 340);
  ctx.fillStyle = COLORS.hudDim;
  ctx.font = 'bold 16px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText('F I N A L   S C O R E', FIELD.width / 2, 372);
  ctx.fillStyle = '#e8dcff';
  ctx.font = '22px "Trebuchet MS", Verdana, sans-serif';
  ctx.fillText(`Wave ${world.wave}  ·  ${world.kills} shades burned  ·  Best ${world.best}`, FIELD.width / 2, 424);
  if (Math.floor(world.time * 1.6) % 2 === 0) {
    ctx.fillStyle = COLORS.goldBright;
    ctx.font = 'bold 24px "Trebuchet MS", Verdana, sans-serif';
    ctx.fillText('PRESS R OR CLICK TO DRIFT AGAIN', FIELD.width / 2, 500);
  }
  ctx.restore();
}

// One frame: background, entities, HUD, then the screen overlay.
export function render(ctx, world) {
  ctx.save();
  if (world.shake > 0) {
    ctx.translate((Math.random() - 0.5) * world.shake, (Math.random() - 0.5) * world.shake);
  }
  drawBackground(ctx, world);
  drawEmbers(ctx, world);
  drawShades(ctx, world);
  drawBullets(ctx, world);
  drawShip(ctx, world);
  drawParticles(ctx, world);
  drawFloaters(ctx, world);
  ctx.restore();

  if (world.state === 'playing' || world.state === 'paused') drawHud(ctx, world);
  if (world.state === 'playing') drawBanner(ctx, world);
  if (world.flash > 0) {
    ctx.fillStyle = `rgba(255, 60, 40, ${Math.min(0.32, world.flash)})`;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
  }
  if (world.state === 'title') drawTitle(ctx, world);
  if (world.state === 'paused') drawPause(ctx);
  if (world.state === 'over') {
    drawHud(ctx, world);
    drawGameOver(ctx, world);
  }
}
