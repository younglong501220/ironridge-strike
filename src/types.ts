export type WeaponType = 'NORMAL' | 'SPREAD';

export interface Player {
  x: number;
  y: number;
  w: number;
  h: number;
  vx: number;
  vy: number;
  speed: number;
  facing: 1 | -1;
  aimUp: boolean;
  aimDown: boolean;
  crouching: boolean;
  onGround: boolean;
  lives: number;
  score: number;
  weapon: WeaponType;
  shootCooldown: number;
  invincibleTimer: number;
}

export interface Platform {
  x: number;
  y: number;
  w: number;
  h: number;
  isGround?: boolean;
}

export interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
}

export interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

export type EnemyType = 'runner' | 'turret';

export interface Enemy {
  type: EnemyType;
  x: number;
  y: number;
  w: number;
  h: number;
  vx?: number;
  vy?: number;
  hp: number;
  maxHp: number;
  shootTimer?: number;
}

export interface Pod {
  x: number;
  y: number;
  vx: number;
  w: number;
  h: number;
  sineCounter: number;
}

export interface Item {
  x: number;
  y: number;
  w: number;
  h: number;
  vy: number;
  type: 'S';
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  alpha: number;
  life: number;
}

export interface GameStats {
  score: number;
  highScore: number;
  lives: number;
  weapon: WeaponType;
  enemiesDefeated: number;
}
