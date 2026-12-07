// Everything the eye sees, painted on one canvas: the stands and crowd, the
// marked pitch, the goals, the players in readable kits, the ball with its
// shadow, the scoreboard and clock, and the title, goal and full-time screens.
import { CROWD, GOAL, GOAL_Y, PITCH, TEAMS, VIEW } from './config.js';
import { clockText, PHASE_GOAL, PHASE_OVER, PHASE_PLAY, PHASE_TITLE, resultText } from './match.js';

// The crowd is a fixed crowd: dots placed once from a small seeded shuffle, so
// every frame paints the same faces and only their bounce changes.
function buildCrowd() {
  let seed = 1234567;
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return seed / 0x7fffffff;
  };
  const palette = ['#f2c14e', '#e4572e', '#4ecdc4', '#f7f7f7', '#ff6b9d', '#7fb069', '#5b8def'];
  const dots = [];
  for (const strip of [0, 1]) {
    for (let row = 0; row < CROWD.rows; row += 1) {
      for (let i = 0; i < CROWD.dotsPerRow; i += 1) {
        dots.push({
          x: 20 + (i + 0.5) * ((VIEW.width - 40) / CROWD.dotsPerRow) + next() * 4 - 2,
          y: strip === 0 ? 12 + row * 18 : VIEW.height - 34 + row * 18,
          color: palette[Math.floor(next() * palette.length)],
          phase: next() * Math.PI * 2,
          speed: 6 + next() * 5,
        });
      }
    }
  }
  return dots;
}

const crowdDots = buildCrowd();

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  let time = 0;

  function drawStands(excitement) {
    ctx.fillStyle = '#17202e';
    ctx.fillRect(0, 0, VIEW.width, PITCH.y);
    ctx.fillRect(0, PITCH.y + PITCH.height, VIEW.width, VIEW.height - (PITCH.y + PITCH.height));
    for (const dot of crowdDots) {
      const bounce = excitement > 0.05 ? Math.abs(Math.sin(time * dot.speed + dot.phase)) * 7 * excitement : 0;
      ctx.fillStyle = dot.color;
      ctx.beginPath();
      ctx.arc(dot.x, dot.y - bounce, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
    // Advertising boards along the touchlines.
    ctx.fillStyle = '#0e1622';
    ctx.fillRect(0, PITCH.y - 4, VIEW.width, 4);
    ctx.fillRect(0, PITCH.y + PITCH.height, VIEW.width, 4);
  }

  function drawPitch() {
    const { x, y, width, height } = PITCH;
    ctx.fillStyle = '#2e8b3a';
    ctx.fillRect(x, y, width, height);
    // Mowing stripes.
    ctx.fillStyle = '#359444';
    const stripes = 12;
    for (let i = 0; i < stripes; i += 2) {
      ctx.fillRect(x + (width / stripes) * i, y, width / stripes, height);
    }
    ctx.strokeStyle = 'rgba(255,255,255,0.85)';
    ctx.lineWidth = 2;
    ctx.strokeRect(x, y, width, height);
    // Halfway line and centre circle.
    ctx.beginPath();
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width / 2, y + height);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 52, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(x + width / 2, y + height / 2, 3, 0, Math.PI * 2);
    ctx.fill();
    // Penalty boxes and six-yard boxes, both ends.
    for (const side of [0, 1]) {
      const left = side === 0;
      const bx = left ? x : x + width - 150;
      ctx.strokeRect(bx, y + 78, 150, height - 156);
      const sx = left ? x : x + width - 62;
      ctx.strokeRect(sx, y + 138, 62, height - 276);
      const px = left ? x + 104 : x + width - 104;
      ctx.beginPath();
      ctx.arc(px, y + height / 2, 3, 0, Math.PI * 2);
      ctx.fill();
      // Corner arcs.
      const cx = left ? x : x + width;
      const cyTop = y;
      const cyBottom = y + height;
      ctx.beginPath();
      ctx.arc(cx, cyTop, 12, side === 0 ? 0 : Math.PI / 2, side === 0 ? Math.PI / 2 : Math.PI);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(cx, cyBottom, 12, side === 0 ? -Math.PI / 2 : Math.PI, side === 0 ? 0 : Math.PI * 1.5);
      ctx.stroke();
    }
  }

  function drawGoal(side) {
    const left = side === 'left';
    const gx = left ? PITCH.x - GOAL.depth : PITCH.x + PITCH.width;
    const top = GOAL_Y - GOAL.halfHeight;
    const bottom = GOAL_Y + GOAL.halfHeight;
    // Net, drawn as a pale grid behind the posts.
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    if (left) ctx.fillRect(gx, top, GOAL.depth, GOAL.halfHeight * 2);
    else ctx.fillRect(PITCH.x + PITCH.width, top, GOAL.depth, GOAL.halfHeight * 2);
    ctx.strokeStyle = 'rgba(255,255,255,0.5)';
    ctx.lineWidth = 1;
    for (let i = 1; i < 5; i += 1) {
      const ny = top + (GOAL.halfHeight * 2 * i) / 5;
      ctx.beginPath();
      ctx.moveTo(gx, ny);
      ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.width, ny);
      ctx.stroke();
    }
    // Posts and crossbar.
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(gx, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(left ? PITCH.x : PITCH.x + PITCH.width, top);
    ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.width, bottom);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, top);
    ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.width, top);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(gx, bottom);
    ctx.lineTo(left ? PITCH.x : PITCH.x + PITCH.width, bottom);
    ctx.stroke();
  }

  function drawPlayer(player, teamDef, isControlled) {
    const r = 12;
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.28)';
    ctx.beginPath();
    ctx.ellipse(player.x + 2, player.y + r - 2, r, r * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
    // Control ring for the human's player.
    if (isControlled) {
      ctx.strokeStyle = '#ffd23f';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(player.x, player.y, r + 6, 0, Math.PI * 2);
      ctx.stroke();
    }
    // Body: shirt circle, shorts band, head.
    ctx.fillStyle = teamDef.shirt;
    ctx.beginPath();
    ctx.arc(player.x, player.y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = teamDef.shorts;
    ctx.beginPath();
    ctx.arc(player.x, player.y + 5, r * 0.72, 0, Math.PI);
    ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath();
    ctx.arc(player.x, player.y - 3, 5, 0, Math.PI * 2);
    ctx.fill();
    // Facing tick.
    ctx.strokeStyle = 'rgba(0,0,0,0.45)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(player.x, player.y);
    ctx.lineTo(player.x + Math.cos(player.facing) * (r + 3), player.y + Math.sin(player.facing) * (r + 3));
    ctx.stroke();
    // Shirt number.
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(player.number), player.x, player.y + 1);
    // Stamina bar under the controlled player.
    if (isControlled) {
      const w = 34;
      const pct = player.stamina / 100;
      ctx.fillStyle = 'rgba(0,0,0,0.55)';
      ctx.fillRect(player.x - w / 2, player.y + r + 8, w, 5);
      ctx.fillStyle = pct > 0.25 ? '#7CFC66' : '#ff5a4e';
      ctx.fillRect(player.x - w / 2, player.y + r + 8, w * pct, 5);
    }
  }

  function drawBall(ball) {
    // Shadow stays on the turf; the ball lifts with z.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.beginPath();
    ctx.ellipse(ball.x, ball.y + 6, 8 - Math.min(3, ball.z * 0.06), 3.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const bx = ball.x;
    const by = ball.y - ball.z;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#222222';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(bx, by, 7, 0, Math.PI * 2);
    ctx.stroke();
    // Patches, rotating as the ball rolls.
    ctx.fillStyle = '#222222';
    ctx.beginPath();
    ctx.arc(bx + Math.cos(ball.spin) * 3, by + Math.sin(ball.spin) * 3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - Math.cos(ball.spin + 1.2) * 3.4, by - Math.sin(ball.spin + 1.2) * 3.4, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawAim(match, mouse) {
    const controlled = match.controlled;
    const ball = match.ball;
    if (!controlled || ball.owner !== controlled || !mouse.inside) return;
    const dx = mouse.x - controlled.x;
    const dy = mouse.y - controlled.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 10) return;
    const aimX = controlled.x + (dx / dist) * 46;
    const aimY = controlled.y + (dy / dist) * 46;
    ctx.strokeStyle = 'rgba(255,210,63,0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.moveTo(controlled.x, controlled.y);
    ctx.lineTo(aimX, aimY);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = '#ffd23f';
    ctx.beginPath();
    ctx.arc(aimX, aimY, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScoreboard(match) {
    const cx = VIEW.width / 2;
    const w = 340;
    const h = 34;
    const x = cx - w / 2;
    const y = 8;
    ctx.fillStyle = 'rgba(10,14,22,0.92)';
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 7);
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.font = 'bold 17px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ff5a6e';
    ctx.fillText('SAT', x + 34, y + h / 2 + 1);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${match.score.strikers}  -  ${match.score.rovers}`, cx, y + h / 2 + 1);
    ctx.fillStyle = '#7fb3ff';
    ctx.fillText('HAR', x + w - 34, y + h / 2 + 1);
    // The clock sits in its own pill under the score bar.
    ctx.fillStyle = 'rgba(10,14,22,0.92)';
    ctx.beginPath();
    ctx.roundRect(cx - 52, y + h - 2, 104, 20, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 14px monospace';
    ctx.fillText(clockText(match), cx, y + h + 8);
  }

  function drawBanner(text, subtext) {
    ctx.fillStyle = 'rgba(10,14,22,0.82)';
    ctx.fillRect(0, VIEW.height / 2 - 52, VIEW.width, 104);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 52px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, VIEW.width / 2, VIEW.height / 2 - 14);
    if (subtext) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '20px sans-serif';
      ctx.fillText(subtext, VIEW.width / 2, VIEW.height / 2 + 30);
    }
  }

  function drawTitle(match) {
    ctx.fillStyle = 'rgba(8,12,20,0.78)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 54px sans-serif';
    ctx.fillText('SATSUKI STRIKERS', VIEW.width / 2, 108);
    ctx.fillStyle = '#ffffff';
    ctx.font = '22px sans-serif';
    ctx.fillText('Satsuki Strikers  vs  Harbor Rovers  —  a 90-minute match in two minutes', VIEW.width / 2, 156);
    ctx.font = '18px sans-serif';
    ctx.fillStyle = '#cfe3ff';
    ctx.fillText('Move: WASD or arrow keys      Sprint: Shift (watch stamina)', VIEW.width / 2, 208);
    ctx.fillText('Pass / Shoot: Space or click — aim with the mouse', VIEW.width / 2, 236);
    ctx.fillText('Pass to a teammate, shoot at goal, and outscore the Rovers before full time.', VIEW.width / 2, 264);
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 24px sans-serif';
    ctx.fillText('Click or press Space to kick off', VIEW.width / 2, 322);
    ctx.fillStyle = '#9fb4d8';
    ctx.font = '15px sans-serif';
    ctx.fillText('An original arcade soccer game — no commercial teams, art or music.', VIEW.width / 2, 372);
  }

  function drawFullTime(match) {
    ctx.fillStyle = 'rgba(8,12,20,0.85)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 46px sans-serif';
    ctx.fillText('FULL TIME', VIEW.width / 2, 96);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.fillText(`Satsuki Strikers  ${match.score.strikers}  -  ${match.score.rovers}  Harbor Rovers`, VIEW.width / 2, 158);
    ctx.fillStyle = match.score.strikers > match.score.rovers ? '#7CFC66' : match.score.strikers < match.score.rovers ? '#ff5a6e' : '#cfe3ff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText(resultText(match), VIEW.width / 2, 210);
    if (match.scorers.length > 0) {
      ctx.fillStyle = '#ffffff';
      ctx.font = '18px sans-serif';
      const lines = match.scorers.map((s) => `${s.minute}  ${s.team === 'strikers' ? 'Satsuki Strikers' : 'Harbor Rovers'}`);
      lines.forEach((line, i) => {
        ctx.fillText(line, VIEW.width / 2, 258 + i * 26);
      });
    } else {
      ctx.fillStyle = '#cfe3ff';
      ctx.font = '18px sans-serif';
      ctx.fillText('No goals — a goalless draw.', VIEW.width / 2, 258);
    }
    ctx.fillStyle = '#ffd23f';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('Press R or click to play again', VIEW.width / 2, 350);
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(8,12,20,0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('PAUSED — press P to resume', VIEW.width / 2, VIEW.height / 2);
  }

  return {
    draw(match, screen, mouse, excitement, paused) {
      time += 1 / 60;
      ctx.clearRect(0, 0, VIEW.width, VIEW.height);
      ctx.fillStyle = '#101823';
      ctx.fillRect(0, 0, VIEW.width, VIEW.height);
      drawStands(excitement);
      drawPitch();
      drawGoal('left');
      drawGoal('right');
      // Players sort by y so nearer ones paint over farther ones.
      const all = [
        ...match.players.strikers.map((p) => ({ player: p, team: TEAMS.strikers })),
        ...match.players.rovers.map((p) => ({ player: p, team: TEAMS.rovers })),
      ].sort((a, b) => a.player.y - b.player.y);
      for (const { player, team } of all) {
        drawPlayer(player, team, match.controlled === player);
      }
      drawBall(match.ball);
      if (screen === PHASE_PLAY) drawAim(match, mouse);
      drawScoreboard(match);
      if (screen === PHASE_GOAL) {
        const scorer = match.lastScorer === 'strikers' ? 'GOAL!' : 'GOAL — Harbor Rovers';
        drawBanner(scorer, match.message);
      }
      if (screen === PHASE_TITLE) drawTitle(match);
      if (screen === PHASE_OVER) drawFullTime(match);
      if (paused) drawPaused();
    },
  };
}
