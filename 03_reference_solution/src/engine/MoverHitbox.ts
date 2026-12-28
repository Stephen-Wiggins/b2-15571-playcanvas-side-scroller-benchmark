export type EnemyKind = 'punk' | 'drone' | 'enforcer' | 'striker' | 'train_boss';

export type ActionMode = 'idle' | 'move' | 'light' | 'heavy' | 'slide' | 'super' | 'hurt';

export interface ArenaBounds {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface EnemyEntity {
  id: number;
  kind: EnemyKind;
  x: number;
  z: number;
  vx: number;
  hp: number;
  maxHp: number;
  speed: number;
  atkDamage: number;
  atkRange: number;
  atkCooldownMs: number;
  atkTimerMs: number;
  hitFlashMs: number;
  stunMs: number;
  scoreValue: number;
  facing: 1 | -1;
}

export interface PlayerModel {
  x: number;
  z: number;
  facing: 1 | -1;
  hp: number;
  maxHp: number;
  mode: ActionMode;
  actionTimerMs: number;
  lightCdMs: number;
  heavyCdMs: number;
  slideCdMs: number;
  slideInvulnMs: number;
  hurtInvulnMs: number;
  comboStep: number;
}

export function createSeededRng(seed: number): () => number {
  let state = (seed >>> 0) || 1;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clampToArena(x: number, z: number, bounds: ArenaBounds): { x: number; z: number } {
  return {
    x: Math.max(bounds.minX, Math.min(bounds.maxX, x)),
    z: Math.max(bounds.minZ, Math.min(bounds.maxZ, z)),
  };
}

export function isHitboxOverlapping(
  attackerX: number,
  attackerZ: number,
  facing: 1 | -1,
  reach: number,
  zThreshold: number,
  targetX: number,
  targetZ: number,
  targetRadius = 0.45
): boolean {
  const dx = (targetX - attackerX) * facing;
  const dz = Math.abs(targetZ - attackerZ);
  return dx >= -0.45 - targetRadius && dx <= reach + targetRadius && dz <= zThreshold + targetRadius * 0.4;
}
