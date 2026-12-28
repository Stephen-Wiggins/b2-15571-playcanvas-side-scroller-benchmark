import spec from '../config/spec_15571_cybermetro_str.json';
import { SynthAudio } from '../audio/SynthAudio';
import { MetroStage } from '../engine/MetroStage';
import {
  clampToArena,
  createSeededRng,
  isHitboxOverlapping,
  type EnemyEntity,
  type EnemyKind,
  type PlayerModel,
} from '../engine/MoverHitbox';
import { SuperMeterSys } from '../engine/SuperMeterSys';

export type GamePhase = 'playing' | 'victory' | 'defeat';

export interface DebugSnapshot {
  seed: number;
  phase: GamePhase;
  wave: number;
  totalWaves: number;
  score: number;
  kills: number;
  energy: number;
  maxEnergy: number;
  playerHp: number;
  maxPlayerHp: number;
  playerX: number;
  playerZ: number;
  playerState: string;
  isInvincible: boolean;
  superUsedCount: number;
  superInterruptedCount: number;
  waveClearLockBug: boolean;
  bossHp: number;
  bossMaxHp: number;
  enemies: Array<{ id: number; kind: EnemyKind; x: number; z: number; hp: number; maxHp: number }>;
  activeEntityCount: number;
  lastNotice: string;
  frameCount: number;
  glBackend: string;
}

export class GameController {
  private readonly stage: MetroStage;
  private readonly audio = new SynthAudio();
  private readonly superMeter = new SuperMeterSys(spec.superMeter);
  private readonly keys = new Set<string>();

  private seed: number;
  private rng: () => number;
  private phase: GamePhase = 'playing';
  private wave = 1;
  private score = 0;
  private kills = 0;
  private nextEnemyId = 1;
  private enemies: EnemyEntity[] = [];
  private waveTransitionMs = 0;
  private frameCount = 0;
  private lastNotice = 'Wave 1 · Platform Punks Engaged';
  private rafId: number | null = null;
  private lastTs = 0;
  private accumSec = 0;
  private readonly fixedDtSec = 1 / 60;

  private player: PlayerModel;

  private readonly elHpFill = document.getElementById('hp-fill') as HTMLElement;
  private readonly elHpText = document.getElementById('hp-text') as HTMLElement;
  private readonly elEnergyFill = document.getElementById('energy-fill') as HTMLElement;
  private readonly elEnergyText = document.getElementById('energy-text') as HTMLElement;
  private readonly elWaveLabel = document.getElementById('wave-label') as HTMLElement;
  private readonly elStatsLine = document.getElementById('stats-line') as HTMLElement;
  private readonly elNoticePill = document.getElementById('notice-pill') as HTMLElement;
  private readonly elBossCard = document.getElementById('boss-card') as HTMLElement;
  private readonly elBossHpFill = document.getElementById('boss-hp-fill') as HTMLElement;
  private readonly elBossHpText = document.getElementById('boss-hp-text') as HTMLElement;
  private readonly elBtnSuper = document.getElementById('btn-super') as HTMLButtonElement;
  private readonly elOverlay = document.getElementById('endgame-overlay') as HTMLElement;
  private readonly elOverlayTitle = document.getElementById('overlay-title') as HTMLElement;
  private readonly elOverlaySummary = document.getElementById('overlay-summary') as HTMLElement;

  constructor(canvas: HTMLCanvasElement, initialSeed: number) {
    this.seed = initialSeed;
    this.rng = createSeededRng(initialSeed);
    this.stage = new MetroStage(canvas);
    this.player = this.makeInitialPlayer();
    this.spawnWave(1);
    this.bindInputs();
    this.updateHud();
    this.installDebugProbe();
  }

  private makeInitialPlayer(): PlayerModel {
    return {
      x: -4.2,
      z: 0,
      facing: 1,
      hp: spec.player.maxHp,
      maxHp: spec.player.maxHp,
      mode: 'idle',
      actionTimerMs: 0,
      lightCdMs: 0,
      heavyCdMs: 0,
      slideCdMs: 0,
      slideInvulnMs: 0,
      hurtInvulnMs: 0,
      comboStep: 0,
    };
  }

  private bindInputs(): void {
    window.addEventListener('keydown', (ev) => {
      const code = ev.code;
      this.keys.add(code);
      if (code === 'KeyJ') this.triggerLightAttack();
      else if (code === 'KeyU') this.triggerHeavyAttack();
      else if (code === 'KeyK' || code === 'ShiftLeft' || code === 'ShiftRight') this.triggerSlide();
      else if (code === 'KeyL') this.triggerSuper();
      else if (code === 'KeyR') this.restart();
    });
    window.addEventListener('keyup', (ev) => {
      this.keys.delete(ev.code);
    });

    document.getElementById('btn-light')?.addEventListener('click', () => this.triggerLightAttack());
    document.getElementById('btn-heavy')?.addEventListener('click', () => this.triggerHeavyAttack());
    document.getElementById('btn-slide')?.addEventListener('click', () => this.triggerSlide());
    document.getElementById('btn-super')?.addEventListener('click', () => this.triggerSuper());
    document.getElementById('btn-restart')?.addEventListener('click', () => this.restart());
    document.getElementById('btn-overlay-restart')?.addEventListener('click', () => this.restart());
  }

  start(): void {
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      const elapsedSec = Math.min(0.08, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      this.accumSec += elapsedSec;
      while (this.accumSec >= this.fixedDtSec) {
        this.stepSimulation(this.fixedDtSec * 1000);
        this.accumSec -= this.fixedDtSec;
      }
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  destroy(): void {
    if (this.rafId !== null) cancelAnimationFrame(this.rafId);
    this.stage.clearDynamicEntities();
  }

  restart(newSeed?: number): void {
    if (newSeed !== undefined) this.seed = newSeed;
    this.rng = createSeededRng(this.seed);
    this.stage.clearDynamicEntities();
    this.enemies = [];
    this.nextEnemyId = 1;
    this.phase = 'playing';
    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.waveTransitionMs = 0;
    this.frameCount = 0;
    this.superMeter.reset();
    this.player = this.makeInitialPlayer();
    this.lastNotice = 'Wave 1 · Platform Punks Engaged';
    this.elOverlay.classList.add('hidden');
    this.spawnWave(1);
    this.stage.sync(this.player.x, this.player.z, this.player.facing, this.player.mode, this.isPlayerInvincible(), this.enemies, 0);
    this.updateHud();
  }

  private isPlayerInvincible(): boolean {
    return (
      this.superMeter.isInvincibleLocked() ||
      this.player.slideInvulnMs > 0 ||
      this.player.hurtInvulnMs > 0
    );
  }

  private spawnWave(waveNum: number): void {
    const waveDef = spec.waves.find((w) => w.wave === waveNum);
    if (!waveDef) return;
    this.wave = waveNum;
    this.lastNotice = waveDef.label;
    for (const s of waveDef.spawns) {
      const jitterX = (this.rng() - 0.5) * 0.25;
      const jitterZ = (this.rng() - 0.5) * 0.16;
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: s.kind as EnemyKind,
        x: s.x + jitterX,
        z: s.z + jitterZ,
        vx: 0,
        hp: s.hp,
        maxHp: s.hp,
        speed: s.speed,
        atkDamage: s.atkDamage,
        atkRange: s.atkRange,
        atkCooldownMs: s.atkCooldownMs,
        atkTimerMs: 320 + Math.floor(this.rng() * 240),
        hitFlashMs: 0,
        stunMs: 0,
        scoreValue: s.score,
        facing: s.x >= this.player.x ? -1 : 1,
      });
    }
    this.audio.playWaveAlert();
  }

  triggerLightAttack(): void {
    if (this.phase !== 'playing' || this.player.lightCdMs > 0 || this.player.mode === 'slide') return;
    this.player.mode = 'light';
    this.player.actionTimerMs = 180;
    this.player.lightCdMs = spec.player.lightCooldownMs;
    this.player.comboStep = (this.player.comboStep % 3) + 1;
    this.resolvePlayerStrike(spec.player.lightDamage, spec.player.lightReach, spec.superMeter.gainLight, false);
  }

  triggerHeavyAttack(): void {
    if (this.phase !== 'playing' || this.player.heavyCdMs > 0 || this.player.mode === 'slide') return;
    this.player.mode = 'heavy';
    this.player.actionTimerMs = 280;
    this.player.heavyCdMs = spec.player.heavyCooldownMs;
    this.resolvePlayerStrike(spec.player.heavyDamage, spec.player.heavyReach, spec.superMeter.gainHeavy, true);
  }

  triggerSlide(): void {
    if (this.phase !== 'playing' || this.player.slideCdMs > 0) return;
    this.player.mode = 'slide';
    this.player.actionTimerMs = spec.player.slideDurationMs;
    this.player.slideInvulnMs = spec.player.slideDurationMs;
    this.player.slideCdMs = spec.player.slideCooldownMs;
    this.audio.playDodge();

    // Graze energy bonus when sliding past close threats
    const nearby = this.enemies.some(
      (en) => Math.abs(en.x - this.player.x) < 2.3 && Math.abs(en.z - this.player.z) < 1.1
    );
    if (nearby) {
      this.superMeter.addEnergy(spec.superMeter.gainGraze);
      this.lastNotice = 'Slide Dodge Graze (+10 Super)';
    }
  }

  triggerSuper(): void {
    if (this.phase !== 'playing' || !this.superMeter.trigger()) return;
    this.player.mode = 'super';
    this.player.actionTimerMs = spec.superMeter.superDurationMs;
    this.lastNotice = 'OVERDRIVE SUPER! (Invincible Lock Active)';
    this.audio.playSuper();
    this.stage.spawnSuperShockwave(this.player.x, this.player.z);

    let defeated = 0;
    for (const en of this.enemies) {
      const dmg = en.kind === 'train_boss' ? spec.superMeter.bossDamage : spec.superMeter.mobDamage;
      en.hp = Math.max(0, en.hp - dmg);
      en.hitFlashMs = 220;
      en.stunMs = 460;
      if (en.hp <= 0) defeated += 1;
    }
    this.pruneDefeatedEnemies();
    if (defeated > 0) {
      this.lastNotice = `OVERDRIVE Cleared ${defeated} Threat(s)!`;
    }
    this.updateHud();
  }

  private resolvePlayerStrike(damage: number, reach: number, energyGain: number, heavy: boolean): void {
    let hitCount = 0;
    for (const en of this.enemies) {
      const radius = en.kind === 'train_boss' ? 1.05 : 0.45;
      if (isHitboxOverlapping(this.player.x, this.player.z, this.player.facing, reach, spec.player.zHitThreshold, en.x, en.z, radius)) {
        en.hp = Math.max(0, en.hp - damage);
        en.hitFlashMs = 150;
        en.stunMs = heavy ? 320 : 180;
        en.x = clampToArena(en.x + this.player.facing * (heavy ? 0.65 : 0.28), en.z, spec.arena).x;
        this.superMeter.addEnergy(energyGain);
        this.stage.spawnHitFx(en.x, 1.0, en.z, heavy);
        hitCount += 1;
      }
    }
    if (hitCount > 0) {
      this.audio.playHit(heavy);
      this.pruneDefeatedEnemies();
    }
  }

  private pruneDefeatedEnemies(): void {
    const survivors: EnemyEntity[] = [];
    for (const en of this.enemies) {
      if (en.hp <= 0) {
        this.kills += 1;
        this.score += en.scoreValue;
      } else {
        survivors.push(en);
      }
    }
    this.enemies = survivors;

    const boss = this.enemies.find((e) => e.kind === 'train_boss');
    if (this.wave === 3 && !boss && this.enemies.length === 0 && this.player.hp > 0) {
      this.finishGame('victory');
      return;
    }

    if (this.enemies.length === 0 && this.wave < spec.waves.length && this.waveTransitionMs <= 0) {
      this.waveTransitionMs = 360;
      this.lastNotice = `Wave ${this.wave} Cleared — Unlocking Next Wave`;
    }
  }

  private finishGame(result: 'victory' | 'defeat'): void {
    if (this.phase !== 'playing') return;
    this.phase = result;
    this.audio.playEndgame(result === 'victory');
    this.lastNotice = result === 'victory' ? 'VICTORY — Metro Platform Secured!' : 'DEFEAT — Striker Down';
    this.elOverlay.classList.remove('hidden');
    this.elOverlayTitle.textContent = result === 'victory' ? 'VICTORY' : 'DEFEAT';
    this.elOverlaySummary.textContent = `Wave ${this.wave}/3 · Score ${this.score} · Kills ${this.kills} · Super Used ${this.superMeter.getSuperUsedCount()}`;
    this.updateHud();
  }

  private stepSimulation(dtMs: number): void {
    this.frameCount += 1;
    if (this.phase === 'playing') {
      this.superMeter.tick(dtMs);
      this.stepPlayer(dtMs);
      this.stepEnemies(dtMs);

      if (this.waveTransitionMs > 0) {
        this.waveTransitionMs -= dtMs;
        if (this.waveTransitionMs <= 0 && this.enemies.length === 0 && this.wave < spec.waves.length) {
          this.spawnWave(this.wave + 1);
        }
      }
    }

    this.stage.sync(
      this.player.x,
      this.player.z,
      this.player.facing,
      this.player.mode,
      this.isPlayerInvincible(),
      this.enemies,
      dtMs
    );
    this.updateHud();
  }

  private stepPlayer(dtMs: number): void {
    const dtSec = dtMs / 1000;
    this.player.lightCdMs = Math.max(0, this.player.lightCdMs - dtMs);
    this.player.heavyCdMs = Math.max(0, this.player.heavyCdMs - dtMs);
    this.player.slideCdMs = Math.max(0, this.player.slideCdMs - dtMs);
    this.player.slideInvulnMs = Math.max(0, this.player.slideInvulnMs - dtMs);
    this.player.hurtInvulnMs = Math.max(0, this.player.hurtInvulnMs - dtMs);

    if (this.player.actionTimerMs > 0) {
      this.player.actionTimerMs = Math.max(0, this.player.actionTimerMs - dtMs);
      if (this.player.mode === 'slide') {
        const next = clampToArena(
          this.player.x + this.player.facing * spec.player.slideSpeed * dtSec,
          this.player.z,
          spec.arena
        );
        this.player.x = next.x;
        this.player.z = next.z;
      }
      if (this.player.actionTimerMs <= 0) {
        this.player.mode = 'idle';
      }
      return;
    }

    let ix = 0;
    let iz = 0;
    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) ix -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) ix += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) iz -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) iz += 1;

    if (ix !== 0 || iz !== 0) {
      const len = Math.hypot(ix, iz);
      const nx = ix / len;
      const nz = iz / len;
      if (ix !== 0) this.player.facing = ix > 0 ? 1 : -1;
      const clamped = clampToArena(
        this.player.x + nx * spec.player.moveSpeed * dtSec,
        this.player.z + nz * spec.player.moveSpeed * 0.65 * dtSec,
        spec.arena
      );
      this.player.x = clamped.x;
      this.player.z = clamped.z;
      this.player.mode = 'move';
    } else {
      this.player.mode = 'idle';
    }
  }

  private stepEnemies(dtMs: number): void {
    const dtSec = dtMs / 1000;
    for (const en of this.enemies) {
      en.hitFlashMs = Math.max(0, en.hitFlashMs - dtMs);
      en.atkTimerMs = Math.max(0, en.atkTimerMs - dtMs);
      if (en.stunMs > 0) {
        en.stunMs = Math.max(0, en.stunMs - dtMs);
        continue;
      }

      const dx = this.player.x - en.x;
      const dz = this.player.z - en.z;
      en.facing = dx >= 0 ? 1 : -1;
      const dist = Math.hypot(dx, dz);

      if (dist > en.atkRange * 0.88) {
        const clamped = clampToArena(
          en.x + (dx / Math.max(0.01, dist)) * en.speed * dtSec,
          en.z + (dz / Math.max(0.01, dist)) * en.speed * 0.72 * dtSec,
          spec.arena
        );
        en.x = clamped.x;
        en.z = clamped.z;
      } else if (en.atkTimerMs <= 0) {
        en.atkTimerMs = en.atkCooldownMs;
        this.applyEnemyHitToPlayer(en.atkDamage);
      }
    }
  }

  private applyEnemyHitToPlayer(dmg: number): void {
    if (this.superMeter.isInvincibleLocked()) {
      this.superMeter.recordNegatedIncomingHit();
      return;
    }
    if (this.isPlayerInvincible()) return;

    this.player.hp = Math.max(0, this.player.hp - dmg);
    this.player.hurtInvulnMs = spec.player.hitInvulnMs;
    this.audio.playHurt();
    if (this.player.hp <= 0) {
      this.finishGame('defeat');
    }
  }

  private updateHud(): void {
    const hpPct = (this.player.hp / this.player.maxHp) * 100;
    this.elHpFill.style.width = `${hpPct}%`;
    this.elHpText.textContent = `${this.player.hp}/${this.player.maxHp}`;

    const enPct = (this.superMeter.getEnergy() / this.superMeter.getMaxEnergy()) * 100;
    this.elEnergyFill.style.width = `${enPct}%`;
    this.elEnergyText.textContent = `${this.superMeter.getEnergy()}/${this.superMeter.getMaxEnergy()}`;
    this.elBtnSuper.disabled = !this.superMeter.canTrigger() || this.phase !== 'playing';

    this.elWaveLabel.textContent = `WAVE ${this.wave} / ${spec.waves.length}`;
    this.elStatsLine.textContent = `SCORE ${this.score} · KILLS ${this.kills} · SUPER ${this.superMeter.getSuperUsedCount()}`;
    this.elNoticePill.textContent = this.lastNotice;

    const boss = this.enemies.find((e) => e.kind === 'train_boss');
    if (boss) {
      this.elBossCard.classList.remove('hidden');
      this.elBossHpFill.style.width = `${(boss.hp / boss.maxHp) * 100}%`;
      this.elBossHpText.textContent = `${boss.hp}/${boss.maxHp}`;
    } else {
      this.elBossCard.classList.add('hidden');
    }
  }

  private installDebugProbe(): void {
    const getState = (): DebugSnapshot => {
      const boss = this.enemies.find((e) => e.kind === 'train_boss');
      return {
        seed: this.seed,
        phase: this.phase,
        wave: this.wave,
        totalWaves: spec.waves.length,
        score: this.score,
        kills: this.kills,
        energy: this.superMeter.getEnergy(),
        maxEnergy: this.superMeter.getMaxEnergy(),
        playerHp: this.player.hp,
        maxPlayerHp: this.player.maxHp,
        playerX: Number(this.player.x.toFixed(3)),
        playerZ: Number(this.player.z.toFixed(3)),
        playerState: this.player.mode,
        isInvincible: this.isPlayerInvincible(),
        superUsedCount: this.superMeter.getSuperUsedCount(),
        superInterruptedCount: this.superMeter.getSuperInterruptedCount(),
        waveClearLockBug: false,
        bossHp: boss ? boss.hp : 0,
        bossMaxHp: boss ? boss.maxHp : 260,
        enemies: this.enemies.map((e) => ({
          id: e.id,
          kind: e.kind,
          x: Number(e.x.toFixed(2)),
          z: Number(e.z.toFixed(2)),
          hp: e.hp,
          maxHp: e.maxHp,
        })),
        activeEntityCount: this.stage.getActiveEntityCount(),
        lastNotice: this.lastNotice,
        frameCount: this.frameCount,
        glBackend: this.stage.getGlBackend(),
      };
    };

    const debugApi = {
      getState,
      getWorldScreenPos: (x: number, y: number, z: number) => this.stage.getWorldScreenPos(x, y, z),
      // Read-only telemetry snapshot accessor + clean restart entrypoint
      restart: (seed?: number) => this.restart(seed),
    };
    (window as unknown as { __GAME_DEBUG__: typeof debugApi }).__GAME_DEBUG__ = debugApi;
  }
}
