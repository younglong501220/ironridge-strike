import React, { useEffect, useRef, useState, useCallback } from 'react';
import { soundManager } from '../audio';
import { Bullet, Enemy, EnemyBullet, Item, Particle, Platform, Player, Pod, WeaponType } from '../types';

interface GameCanvasProps {
  keysRef: React.MutableRefObject<Record<string, boolean>>;
  isPaused: boolean;
  onStatsUpdate?: (score: number, lives: number, weapon: WeaponType, highScore: number) => void;
  onGameOverChange?: (isOver: boolean) => void;
  crtFilter: boolean;
}

const GRAVITY = 0.55;
const GROUND_Y = 380;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 450;

const PLATFORMS: Platform[] = [
  { x: 0, y: GROUND_Y, w: 800, h: 70, isGround: true },
  { x: 180, y: 300, w: 140, h: 14 },
  { x: 380, y: 230, w: 160, h: 14 },
  { x: 580, y: 310, w: 130, h: 14 },
  { x: 50,  y: 190, w: 110, h: 14 }
];

export const GameCanvas: React.FC<GameCanvasProps> = ({
  keysRef,
  isPaused,
  onStatsUpdate,
  onGameOverChange,
  crtFilter,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Local storage high score
  const [highScore, setHighScore] = useState<number>(() => {
    try {
      const saved = (localStorage.getItem('ironridge_strike_highscore') ?? localStorage.getItem('contra_mini_highscore'));
      return saved ? parseInt(saved, 10) || 0 : 0;
    } catch {
      return 0;
    }
  });

  const highScoreRef = useRef(highScore);
  highScoreRef.current = highScore;

  // Game internal state stored in refs to avoid React re-render overhead in 60fps loop
  const gameStateRef = useRef({
    player: {
      x: 100,
      y: GROUND_Y - 50,
      w: 24,
      h: 46,
      vx: 0,
      vy: 0,
      speed: 3.8,
      facing: 1 as 1 | -1,
      aimUp: false,
      aimDown: false,
      crouching: false,
      onGround: false,
      lives: 3,
      score: 0,
      weapon: 'NORMAL' as WeaponType,
      shootCooldown: 0,
      invincibleTimer: 90,
    } as Player,
    bullets: [] as Bullet[],
    enemyBullets: [] as EnemyBullet[],
    enemies: [] as Enemy[],
    items: [] as Item[],
    pods: [] as Pod[],
    particles: [] as Particle[],
    enemySpawnTimer: 0,
    podSpawnTimer: 0,
    runFrameCounter: 0,
    muzzleFlashTimer: 0,
    gameOver: false,
  });

  const resetGame = useCallback(() => {
    const s = gameStateRef.current;
    s.player.x = 100;
    s.player.y = GROUND_Y - 50;
    s.player.vx = 0;
    s.player.vy = 0;
    s.player.weapon = 'NORMAL';
    s.player.lives = 3;
    s.player.score = 0;
    s.player.invincibleTimer = 90;
    s.player.shootCooldown = 0;
    s.player.facing = 1;
    s.bullets = [];
    s.enemyBullets = [];
    s.enemies = [];
    s.items = [];
    s.pods = [];
    s.particles = [];
    s.enemySpawnTimer = 0;
    s.podSpawnTimer = 0;
    s.gameOver = false;
    onGameOverChange?.(false);
    onStatsUpdate?.(0, 3, 'NORMAL', highScoreRef.current);
  }, [onGameOverChange, onStatsUpdate]);

  const createExplosion = useCallback((x: number, y: number, color = '#e67e22', count = 16) => {
    soundManager.play('explosion');
    const s = gameStateRef.current;
    for (let i = 0; i < count; i++) {
      const speed = Math.random() * 7 + 1.5;
      const angle = Math.random() * Math.PI * 2;
      s.particles.push({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        size: Math.random() * 5 + 3,
        color: Math.random() > 0.4 ? color : (Math.random() > 0.5 ? '#f39c12' : '#ffffff'),
        alpha: 1,
        life: 20 + Math.random() * 12,
      });
    }
  }, []);

  const fireBullet = useCallback(() => {
    const s = gameStateRef.current;
    const player = s.player;
    if (player.shootCooldown > 0) return;

    if (player.weapon === 'SPREAD') {
      soundManager.play('spreadShoot');
    } else {
      soundManager.play('shoot');
    }
    s.muzzleFlashTimer = 4;

    const keys = keysRef.current;
    let dirX = player.facing;
    let dirY = 0;

    if (player.aimUp) {
      if (keys['KeyA'] || keys['ArrowLeft'] || keys['KeyD'] || keys['ArrowRight']) {
        dirY = -0.8;
        dirX = (player.facing * 0.8) as 1 | -1;
      } else {
        dirX = 0;
        dirY = -1;
      }
    } else if (player.crouching && !player.onGround) {
      dirY = 1; // Downward shot when in mid-air
    }

    const startX = player.x + (player.facing > 0 ? player.w + 2 : -2);
    const startY = player.crouching && player.onGround ? player.y + 26 - 12 : player.y + 16;

    if (player.weapon === 'NORMAL') {
      s.bullets.push({
        x: startX,
        y: startY,
        vx: dirX * 10.5,
        vy: dirY * 10.5,
        r: 3.5,
        color: '#f1c40f',
      });
      player.shootCooldown = 11;
    } else if (player.weapon === 'SPREAD') {
      // 5 spread fan angles
      const baseAngle = Math.atan2(dirY, dirX);
      const angles = [-0.36, -0.18, 0, 0.18, 0.36];
      angles.forEach((ang) => {
        const finalAngle = baseAngle + ang;
        s.bullets.push({
          x: startX,
          y: startY,
          vx: Math.cos(finalAngle) * 9.5,
          vy: Math.sin(finalAngle) * 9.5,
          r: 4.5,
          color: '#e74c3c',
        });
      });
      player.shootCooldown = 17;
    }
  }, [keysRef]);

  const checkAABB = (
    r1: { x: number; y: number; w?: number; h?: number; r?: number },
    r2: { x: number; y: number; w?: number; h?: number; r?: number }
  ) => {
    const w1 = r1.w ?? (r1.r ? r1.r * 2 : 0);
    const h1 = r1.h ?? (r1.r ? r1.r * 2 : 0);
    const w2 = r2.w ?? (r2.r ? r2.r * 2 : 0);
    const h2 = r2.h ?? (r2.r ? r2.r * 2 : 0);
    return (
      r1.x < r2.x + w2 &&
      r1.x + w1 > r2.x &&
      r1.y < r2.y + h2 &&
      r1.y + h1 > r2.y
    );
  };

  const spawnEnemy = useCallback(() => {
    const s = gameStateRef.current;
    const isTurret = Math.random() < 0.35;
    if (isTurret) {
      // Stationed on an elevated platform
      const plat = PLATFORMS[Math.floor(Math.random() * (PLATFORMS.length - 1)) + 1];
      s.enemies.push({
        type: 'turret',
        x: plat.x + plat.w / 2 - 12,
        y: plat.y - 24,
        w: 24,
        h: 24,
        hp: 3,
        maxHp: 3,
        shootTimer: 60 + Math.floor(Math.random() * 50),
      });
    } else {
      // Running infantry
      s.enemies.push({
        type: 'runner',
        x: CANVAS_WIDTH + 20,
        y: GROUND_Y - 40,
        w: 22,
        h: 40,
        vx: -2.3,
        vy: 0,
        hp: 1,
        maxHp: 1,
      });
    }
  }, []);

  const spawnPod = useCallback(() => {
    const s = gameStateRef.current;
    s.pods.push({
      x: -40,
      y: 70 + Math.random() * 80,
      vx: 2.5,
      w: 30,
      h: 20,
      sineCounter: 0,
    });
  }, []);

  // Main animation frame loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const gameLoop = () => {
      const s = gameStateRef.current;
      const keys = keysRef.current;
      const player = s.player;

      // Handle Restart request via 'KeyR'
      if (keys['KeyR'] && s.gameOver) {
        resetGame();
      }

      if (!isPaused && !s.gameOver) {
        // --- 1. Player Input & Mechanics ---
        player.aimUp = !!(keys['KeyW'] || keys['ArrowUp']);
        player.aimDown = !!(keys['KeyS'] || keys['ArrowDown']);
        player.crouching = player.aimDown && player.onGround;

        // Left / Right Movement
        if (!player.crouching) {
          if (keys['KeyA'] || keys['ArrowLeft']) {
            player.vx = -player.speed;
            player.facing = -1;
            s.runFrameCounter++;
          } else if (keys['KeyD'] || keys['ArrowRight']) {
            player.vx = player.speed;
            player.facing = 1;
            s.runFrameCounter++;
          } else {
            player.vx = 0;
          }
        } else {
          player.vx = 0;
        }

        // Jump
        if ((keys['KeyK'] || keys['Space']) && player.onGround && !player.crouching) {
          player.vy = -12;
          player.onGround = false;
          soundManager.play('jump');
        }

        // Fire
        if (keys['KeyJ'] || keys['KeyX'] || keys['AutoFire']) {
          fireBullet();
        }

        if (player.shootCooldown > 0) player.shootCooldown--;
        if (player.invincibleTimer > 0) player.invincibleTimer--;
        if (s.muzzleFlashTimer > 0) s.muzzleFlashTimer--;

        // Physics
        player.vy += GRAVITY;
        player.x += player.vx;
        player.y += player.vy;

        // Boundary constraint
        if (player.x < 0) player.x = 0;
        if (player.x + player.w > CANVAS_WIDTH) player.x = CANVAS_WIDTH - player.w;

        // Platform Collisions
        player.onGround = false;
        const currentHeight = player.crouching ? 26 : 46;
        for (const p of PLATFORMS) {
          if (player.x + player.w > p.x && player.x < p.x + p.w) {
            // Landing onto platform top
            if (
              player.y + currentHeight >= p.y &&
              player.y + currentHeight - player.vy <= p.y + 14
            ) {
              player.y = p.y - currentHeight;
              player.vy = 0;
              player.onGround = true;
              break;
            }
          }
        }

        // --- 2. Player Bullets ---
        for (let i = s.bullets.length - 1; i >= 0; i--) {
          const b = s.bullets[i];
          b.x += b.vx;
          b.y += b.vy;
          if (b.x < -10 || b.x > CANVAS_WIDTH + 10 || b.y < -10 || b.y > CANVAS_HEIGHT + 10) {
            s.bullets.splice(i, 1);
          }
        }

        // --- 3. Enemy Bullets ---
        for (let i = s.enemyBullets.length - 1; i >= 0; i--) {
          const eb = s.enemyBullets[i];
          eb.x += eb.vx;
          eb.y += eb.vy;

          // Check hit against player
          const pBox = {
            x: player.x,
            y: player.crouching ? player.y + 20 : player.y,
            w: player.w,
            h: player.crouching ? 26 : 46,
          };

          if (player.invincibleTimer <= 0 && checkAABB({ x: eb.x - 4, y: eb.y - 4, w: 8, h: 8 }, pBox)) {
            createExplosion(player.x + player.w / 2, player.y + player.h / 2, '#e74c3c', 20);
            soundManager.play('hit');
            player.lives--;
            if (player.lives < 0) {
              s.gameOver = true;
              soundManager.play('gameover');
              onGameOverChange?.(true);
            } else {
              player.x = 100;
              player.y = GROUND_Y - 50;
              player.vx = 0;
              player.vy = 0;
              player.invincibleTimer = 90;
              player.weapon = 'NORMAL';
            }
            s.enemyBullets.splice(i, 1);
            continue;
          }

          if (eb.x < -20 || eb.x > CANVAS_WIDTH + 20 || eb.y < -20 || eb.y > CANVAS_HEIGHT + 20) {
            s.enemyBullets.splice(i, 1);
          }
        }

        // --- 4. Enemy Spawning & Logic ---
        s.enemySpawnTimer++;
        if (s.enemySpawnTimer > 85) {
          if (s.enemies.length < 6) {
            spawnEnemy();
          }
          s.enemySpawnTimer = 0;
        }

        // Pod spawning
        s.podSpawnTimer++;
        if (s.podSpawnTimer > 450) {
          spawnPod();
          s.podSpawnTimer = 0;
        }

        // --- 5. Flying Pod Updates ---
        for (let i = s.pods.length - 1; i >= 0; i--) {
          const pod = s.pods[i];
          pod.x += pod.vx;
          pod.sineCounter += 0.055;
          pod.y += Math.sin(pod.sineCounter) * 1.6;

          // Bullet hits pod
          for (let j = s.bullets.length - 1; j >= 0; j--) {
            const b = s.bullets[j];
            if (checkAABB({ x: b.x - 4, y: b.y - 4, w: 8, h: 8 }, pod)) {
              createExplosion(pod.x + pod.w / 2, pod.y + pod.h / 2, '#3498db', 22);
              s.items.push({
                x: pod.x + 4,
                y: pod.y,
                w: 20,
                h: 20,
                vy: -3.2,
                type: 'S',
              });
              s.bullets.splice(j, 1);
              s.pods.splice(i, 1);
              break;
            }
          }

          if (pod.x > CANVAS_WIDTH + 60) {
            s.pods.splice(i, 1);
          }
        }

        // --- 6. Power-up Items ---
        for (let i = s.items.length - 1; i >= 0; i--) {
          const item = s.items[i];
          item.vy += GRAVITY * 0.45;
          item.y += item.vy;

          // Landing on platform
          for (const p of PLATFORMS) {
            if (
              item.x + item.w > p.x &&
              item.x < p.x + p.w &&
              item.y + item.h >= p.y &&
              item.y + item.h - item.vy <= p.y + 12
            ) {
              item.y = p.y - item.h;
              item.vy = 0;
            }
          }

          // Player picks up item
          const pBox = {
            x: player.x,
            y: player.crouching ? player.y + 20 : player.y,
            w: player.w,
            h: player.crouching ? 26 : 46,
          };

          if (checkAABB(pBox, item)) {
            soundManager.play('powerup');
            player.weapon = 'SPREAD';
            player.score += 500;
            s.items.splice(i, 1);
            continue;
          }

          if (item.y > CANVAS_HEIGHT + 30) {
            s.items.splice(i, 1);
          }
        }

        // --- 7. Enemies Update ---
        for (let i = s.enemies.length - 1; i >= 0; i--) {
          const e = s.enemies[i];

          if (e.type === 'runner') {
            e.x += e.vx ?? -2.2;
            e.vy = (e.vy ?? 0) + GRAVITY;
            e.y += e.vy;

            // Landing on platforms
            for (const p of PLATFORMS) {
              if (
                e.x + e.w > p.x &&
                e.x < p.x + p.w &&
                e.y + e.h >= p.y &&
                e.y + e.h - e.vy <= p.y + 12
              ) {
                e.y = p.y - e.h;
                e.vy = 0;
              }
            }
          } else if (e.type === 'turret') {
            if (e.shootTimer !== undefined) {
              e.shootTimer--;
              if (e.shootTimer <= 0) {
                const angle = Math.atan2(player.y - e.y, player.x - e.x);
                s.enemyBullets.push({
                  x: e.x + 12,
                  y: e.y + 12,
                  vx: Math.cos(angle) * 3.6,
                  vy: Math.sin(angle) * 3.6,
                });
                e.shootTimer = 110 + Math.floor(Math.random() * 45);
              }
            }
          }

          // Enemy collision with player
          const pBox = {
            x: player.x,
            y: player.crouching ? player.y + 20 : player.y,
            w: player.w,
            h: player.crouching ? 26 : 46,
          };

          if (player.invincibleTimer <= 0 && checkAABB(pBox, e)) {
            createExplosion(player.x + player.w / 2, player.y + player.h / 2, '#e74c3c', 20);
            soundManager.play('hit');
            player.lives--;
            if (player.lives < 0) {
              s.gameOver = true;
              soundManager.play('gameover');
              onGameOverChange?.(true);
            } else {
              player.x = 100;
              player.y = GROUND_Y - 50;
              player.vx = 0;
              player.vy = 0;
              player.invincibleTimer = 90;
              player.weapon = 'NORMAL';
            }
          }

          // Player bullets hitting enemy
          for (let j = s.bullets.length - 1; j >= 0; j--) {
            const b = s.bullets[j];
            if (checkAABB({ x: b.x - 4, y: b.y - 4, w: 8, h: 8 }, e)) {
              e.hp--;
              s.bullets.splice(j, 1);
              if (e.hp <= 0) {
                createExplosion(e.x + e.w / 2, e.y + e.h / 2, e.type === 'turret' ? '#f39c12' : '#e74c3c', 16);
                player.score += e.type === 'turret' ? 200 : 100;
                s.enemies.splice(i, 1);
              }
              break;
            }
          }

          if (e.x < -60) {
            s.enemies.splice(i, 1);
          }
        }

        // Update High Score
        if (player.score > highScoreRef.current) {
          highScoreRef.current = player.score;
          setHighScore(player.score);
          try {
            localStorage.setItem('ironridge_strike_highscore', player.score.toString());
          } catch {
            // ignore
          }
        }

        // --- 8. Particle System ---
        for (let i = s.particles.length - 1; i >= 0; i--) {
          const p = s.particles[i];
          p.x += p.vx;
          p.y += p.vy;
          p.alpha -= 0.035;
          p.life--;
          if (p.life <= 0 || p.alpha <= 0) {
            s.particles.splice(i, 1);
          }
        }

        onStatsUpdate?.(player.score, Math.max(0, player.lives), player.weapon, highScoreRef.current);
      }

      // ==========================
      // --- RENDERING PIPELINE ---
      // ==========================
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Deep Space / Retro Synth Jungle Background
      const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      bgGrad.addColorStop(0, '#060a14');
      bgGrad.addColorStop(0.65, '#0b162c');
      bgGrad.addColorStop(1, '#0e2338');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // Distant mountain / skyline silhouettes
      ctx.fillStyle = '#061122';
      ctx.beginPath();
      ctx.moveTo(0, GROUND_Y);
      ctx.lineTo(80, 290);
      ctx.lineTo(160, 330);
      ctx.lineTo(260, 260);
      ctx.lineTo(390, 340);
      ctx.lineTo(510, 270);
      ctx.lineTo(640, 320);
      ctx.lineTo(760, 250);
      ctx.lineTo(CANVAS_WIDTH, 290);
      ctx.lineTo(CANVAS_WIDTH, GROUND_Y);
      ctx.closePath();
      ctx.fill();

      // Cybernetic vertical grid lines
      ctx.strokeStyle = 'rgba(30, 58, 95, 0.4)';
      ctx.lineWidth = 1.5;
      for (let x = 0; x < CANVAS_WIDTH; x += 40) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, CANVAS_HEIGHT);
        ctx.stroke();
      }

      // Distant stars / beacons
      ctx.fillStyle = 'rgba(241, 196, 15, 0.7)';
      for (let i = 0; i < 15; i++) {
        const starX = (i * 57) % CANVAS_WIDTH;
        const starY = (i * 37) % 180;
        ctx.fillRect(starX, starY, 2, 2);
      }

      // Render Platforms
      PLATFORMS.forEach((p, idx) => {
        if (idx === 0) {
          // Ground with vegetation & earth layers
          ctx.fillStyle = '#2ecc71';
          ctx.fillRect(p.x, p.y, p.w, 8);
          // Grass tufts pattern
          ctx.fillStyle = '#27ae60';
          for (let gx = 0; gx < p.w; gx += 16) {
            ctx.fillRect(gx, p.y + 4, 8, 4);
          }
          // Earth/Rock
          ctx.fillStyle = '#5c3a21';
          ctx.fillRect(p.x, p.y + 8, p.w, p.h - 8);
          ctx.fillStyle = '#422815';
          for (let rx = 8; rx < p.w; rx += 32) {
            ctx.fillRect(rx, p.y + 16, 16, 14);
          }
        } else {
          // Steel military catwalk
          ctx.fillStyle = '#7f8c8d';
          ctx.fillRect(p.x, p.y, p.w, p.h);

          // Top highlight
          ctx.fillStyle = '#bdc3c7';
          ctx.fillRect(p.x, p.y, p.w, 3);

          // Grid grating / Rivets
          ctx.fillStyle = '#34495e';
          for (let px = p.x + 6; px < p.x + p.w - 6; px += 16) {
            ctx.fillRect(px, p.y + 4, 8, 6);
          }
        }
      });

      // Render Flying Pods
      s.pods.forEach((pod) => {
        ctx.save();
        ctx.translate(pod.x + pod.w / 2, pod.y + pod.h / 2);

        // Wing thruster glow
        ctx.fillStyle = 'rgba(231, 76, 60, 0.3)';
        ctx.beginPath();
        ctx.arc(0, 0, 16, 0, Math.PI * 2);
        ctx.fill();

        // Pod Body
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.ellipse(0, 0, pod.w / 2, pod.h / 2, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#c0392b';
        ctx.lineWidth = 2;
        ctx.stroke();

        // Cockpit sensor
        ctx.fillStyle = '#f1c40f';
        ctx.fillRect(-3, -3, 6, 6);

        // Falcon insignia
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(-8, -2, 4, 4);
        ctx.fillRect(4, -2, 4, 4);

        ctx.restore();
      });

      // Render Drop Items (S Capsule Badge)
      s.items.forEach((item) => {
        ctx.save();
        ctx.translate(item.x + 10, item.y + 10);

        // Pulsing glow
        const pulse = 1 + Math.sin(Date.now() * 0.01) * 0.15;
        ctx.fillStyle = 'rgba(231, 76, 60, 0.35)';
        ctx.beginPath();
        ctx.arc(0, 0, 14 * pulse, 0, Math.PI * 2);
        ctx.fill();

        // Outer red badge
        ctx.fillStyle = '#e74c3c';
        ctx.beginPath();
        ctx.arc(0, 0, 11, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.stroke();

        // 'S' symbol
        ctx.fillStyle = '#ffffff';
        ctx.font = '900 13px Courier New, monospace';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('S', 0, 0);

        ctx.restore();
      });

      // Render Enemies
      s.enemies.forEach((e) => {
        if (e.type === 'runner') {
          // Foot Soldier
          const legPhase = Math.floor(Date.now() / 100) % 2;
          ctx.fillStyle = '#c0392b'; // Uniform
          ctx.fillRect(e.x, e.y + 8, e.w, e.h - 18);

          // Head & Helmet
          ctx.fillStyle = '#f1c40f';
          ctx.fillRect(e.x + 3, e.y, e.w - 6, 8);
          // Face
          ctx.fillStyle = '#f39c12';
          ctx.fillRect(e.x + 2, e.y + 6, 6, 4);

          // Gun
          ctx.fillStyle = '#2c3e50';
          ctx.fillRect(e.x - 4, e.y + 16, 12, 4);

          // Legs in run cycle
          ctx.fillStyle = '#2980b9';
          if (legPhase === 0) {
            ctx.fillRect(e.x + 2, e.y + e.h - 10, 6, 10);
            ctx.fillRect(e.x + e.w - 8, e.y + e.h - 8, 6, 8);
          } else {
            ctx.fillRect(e.x + 4, e.y + e.h - 8, 6, 8);
            ctx.fillRect(e.x + e.w - 8, e.y + e.h - 10, 6, 10);
          }
        } else if (e.type === 'turret') {
          // Heavy Defense Turret
          ctx.fillStyle = '#34495e';
          ctx.fillRect(e.x, e.y + 16, e.w, 8);

          // Rotating Cannon Base
          ctx.fillStyle = '#7f8c8d';
          ctx.beginPath();
          ctx.arc(e.x + 12, e.y + 12, 11, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#2c3e50';
          ctx.lineWidth = 2;
          ctx.stroke();

          // Gun Barrel pointing to player
          const angle = Math.atan2(player.y - e.y, player.x - e.x);
          ctx.strokeStyle = '#e74c3c';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(e.x + 12, e.y + 12);
          ctx.lineTo(e.x + 12 + Math.cos(angle) * 16, e.y + 12 + Math.sin(angle) * 16);
          ctx.stroke();

          // HP indicators
          for (let h = 0; h < e.hp; h++) {
            ctx.fillStyle = '#2ecc71';
            ctx.fillRect(e.x + h * 8, e.y - 6, 6, 3);
          }
        }
      });

      // Render Enemy Bullets
      ctx.fillStyle = '#e74c3c';
      s.enemyBullets.forEach((eb) => {
        ctx.beginPath();
        ctx.arc(eb.x, eb.y, 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#f39c12';
        ctx.beginPath();
        ctx.arc(eb.x, eb.y, 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#e74c3c';
      });

      // Render Player (strike trooper)
      if (player.invincibleTimer % 6 < 3) {
        const ph = player.crouching ? 26 : 46;
        const py = player.crouching ? player.y + 20 : player.y;

        ctx.save();

        // Blue Combat Trousers
        ctx.fillStyle = '#2980b9';
        ctx.fillRect(player.x + 3, py + ph - 16, player.w - 6, 16);
        // Boots
        ctx.fillStyle = '#1c2833';
        ctx.fillRect(player.x + 2, py + ph - 6, player.w - 4, 6);

        // Olive vest
        ctx.fillStyle = '#6b8e3a';
        ctx.fillRect(player.x + 4, py + 8, player.w - 8, ph - 24);

        // Ammo Harness Bandolier
        ctx.fillStyle = '#7f8c8d';
        ctx.beginPath();
        ctx.moveTo(player.x + 4, py + 8);
        ctx.lineTo(player.x + player.w - 4, py + ph - 16);
        ctx.lineWidth = 2.5;
        ctx.stroke();

        // Head & Hair
        ctx.fillStyle = '#e67e22';
        ctx.fillRect(player.x + 4, py + 2, player.w - 8, 8);

        // Blue field cap
        ctx.fillStyle = '#2e86de';
        ctx.fillRect(player.x + 2, py, player.w - 4, 6);
        // Bandana tail fluttering
        const bandTailX = player.facing > 0 ? player.x - 4 : player.x + player.w;
        ctx.fillRect(bandTailX, py + 3, 5, 3);

        // Weapon Rendering & Aiming Vector
        const gunOriginX = player.x + (player.facing > 0 ? player.w - 4 : 4);
        const gunOriginY = py + 15;
        let gunTargetX = gunOriginX + player.facing * 18;
        let gunTargetY = gunOriginY;

        if (player.aimUp) {
          gunTargetY -= 16;
          const isMovingHoriz =
            keys['KeyA'] || keys['ArrowLeft'] || keys['KeyD'] || keys['ArrowRight'];
          if (!isMovingHoriz) {
            gunTargetX = gunOriginX;
          }
        } else if (player.crouching && !player.onGround) {
          gunTargetX = gunOriginX;
          gunTargetY += 16;
        }

        ctx.strokeStyle = '#bdc3c7';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(gunOriginX, gunOriginY);
        ctx.lineTo(gunTargetX, gunTargetY);
        ctx.stroke();

        // Muzzle Flash
        if (s.muzzleFlashTimer > 0) {
          ctx.fillStyle = '#f1c40f';
          ctx.beginPath();
          ctx.arc(gunTargetX, gunTargetY, 7, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Render Player Bullets
      s.bullets.forEach((b) => {
        ctx.fillStyle = b.color;
        ctx.beginPath();
        ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
        ctx.fill();

        // Core highlight
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(b.x - 1, b.y - 1, b.r * 0.45, 0, Math.PI * 2);
        ctx.fill();
      });

      // Render Explosion & Smoke Particles
      s.particles.forEach((p) => {
        ctx.save();
        ctx.fillStyle = p.color;
        ctx.globalAlpha = Math.max(0, p.alpha);
        ctx.fillRect(p.x, p.y, p.size, p.size);
        ctx.restore();
      });

      // In-Canvas Retro HUD Header
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
      ctx.fillRect(0, 0, CANVAS_WIDTH, 42);

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 15px "Courier New", monospace';
      ctx.textAlign = 'left';
      ctx.fillText(`SCORE: ${player.score.toString().padStart(6, '0')}`, 18, 26);
      ctx.fillText(`HI: ${highScoreRef.current.toString().padStart(6, '0')}`, 200, 26);

      // Lives counter (icon badge)
      ctx.fillText(`LIVES:`, 340, 26);
      for (let l = 0; l < Math.max(0, player.lives); l++) {
        ctx.fillStyle = '#2980b9';
        ctx.fillRect(405 + l * 14, 16, 9, 12);
        ctx.fillStyle = '#e74c3c';
        ctx.fillRect(405 + l * 14, 13, 9, 3);
      }

      ctx.fillStyle = '#ffffff';
      ctx.fillText(`GUN: [`, 520, 26);
      if (player.weapon === 'SPREAD') {
        ctx.fillStyle = '#e74c3c';
        ctx.fillText(`S - SPREAD`, 575, 26);
      } else {
        ctx.fillStyle = '#f1c40f';
        ctx.fillText(`R - RIFLE`, 575, 26);
      }
      ctx.fillStyle = '#ffffff';
      ctx.fillText(`]`, 670, 26);

      // Game Over Overlay
      if (s.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.82)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.fillStyle = '#e74c3c';
        ctx.font = '900 46px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 30);

        ctx.fillStyle = '#f1c40f';
        ctx.font = 'bold 20px "Courier New", monospace';
        ctx.fillText(`FINAL SCORE: ${player.score}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 15);

        ctx.fillStyle = '#ecf0f1';
        ctx.font = '16px "Courier New", monospace';
        ctx.fillText('按鍵盤 [ R ] 鍵或下方按鈕重新作戰', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 55);
      }

      // Paused Overlay
      if (isPaused && !s.gameOver) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

        ctx.fillStyle = '#f1c40f';
        ctx.font = '900 38px "Courier New", monospace';
        ctx.textAlign = 'center';
        ctx.fillText('PAUSED (暫停)', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 - 10);

        ctx.fillStyle = '#bdc3c7';
        ctx.font = '15px "Courier New", monospace';
        ctx.fillText('按 [ P ] 鍵或控制列恢復遊戲', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2 + 30);
      }

      animationFrameId = requestAnimationFrame(gameLoop);
    };

    animationFrameId = requestAnimationFrame(gameLoop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [fireBullet, isPaused, onGameOverChange, onStatsUpdate, resetGame, spawnEnemy, spawnPod, createExplosion, keysRef]);

  return (
    <div
      ref={containerRef}
      id="game-canvas-wrapper"
      data-lf="frame" className={`relative w-full max-w-4xl aspect-[800/450] bg-black rounded-lg overflow-hidden border-4 border-zinc-800 shadow-[0_0_35px_rgba(231,76,60,0.3)] select-none ${
        crtFilter ? 'crt-scanline' : ''
      }`}
    >
      <canvas
        ref={canvasRef}
        id="strike-canvas"
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="w-full h-full block image-pixelated cursor-crosshair"
      />
    </div>
  );
};
