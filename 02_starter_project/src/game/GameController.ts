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

export class GameController {
  private readonly stage: MetroStage;
  private readonly audio = new SynthAudio();
  private readonly superMeter = new SuperMeterSys(spec.superMeter);
  private readonly keys = new Set<string>();

  private seed: number;
  private phase: GamePhase = 'playing';
  private wave = 1;
  private score = 0;
  private kills = 0;
  private nextEnemyId = 1;
  private enemies: EnemyEntity[] = [];
  private frameCount = 0;
  private lastNotice = 'Starter Skeleton — Wave 1 Ready';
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
  private readonly elBtnSuper = document.getElementById('btn-super') as HTMLButtonElement;
  private readonly elOverlay = document.getElementById('endgame-overlay') as HTMLElement;
  private readonly elOverlayTitle = document.getElementById('overlay-title') as HTMLElement;
  private readonly elOverlaySummary = document.getElementById('overlay-summary') as HTMLElement;

  constructor(canvas: HTMLCanvasElement, initialSeed: number) {
    this.seed = initialSeed;
    createSeededRng(initialSeed);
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
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  restart(newSeed?: number): void {
    if (newSeed !== undefined) this.seed = newSeed;
    createSeededRng(this.seed);
    this.stage.clearDynamicEntities();
    this.enemies = [];
    this.phase = 'playing';
    this.wave = 1;
    this.score = 0;
    this.kills = 0;
    this.player = this.makeInitialPlayer();
    this.elOverlay.classList.add('hidden');
    this.spawnWave(1);
    this.updateHud();
  }

  private spawnWave(waveNum: number): void {
    const waveDef = spec.waves.find((w) => w.wave === waveNum);
    if (!waveDef) return;
    this.wave = waveNum;
    for (const s of waveDef.spawns) {
      this.enemies.push({
        id: this.nextEnemyId++,
        kind: s.kind as EnemyKind,
        x: s.x,
        z: s.z,
        vx: 0,
        hp: s.hp,
        maxHp: s.hp,
        speed: s.speed,
        atkDamage: s.atkDamage,
        atkRange: s.atkRange,
        atkCooldownMs: s.atkCooldownMs,
        atkTimerMs: 360,
        hitFlashMs: 0,
        stunMs: 0,
        scoreValue: s.score,
        facing: -1,
      });
    }
  }

  triggerLightAttack(): void {
    if (this.phase !== 'playing' || this.player.lightCdMs > 0) return;
    this.player.mode = 'light';
    this.player.actionTimerMs = 180;
    this.player.lightCdMs = spec.player.lightCooldownMs;
    this.resolvePlayerStrike(spec.player.lightDamage, spec.player.lightReach, spec.superMeter.gainLight, false);
  }

  triggerHeavyAttack(): void {
    if (this.phase !== 'playing' || this.player.heavyCdMs > 0) return;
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
  }

  triggerSuper(): void {
    if (this.phase !== 'playing' || !this.superMeter.trigger()) return;
    this.player.mode = 'super';
    this.player.actionTimerMs = spec.superMeter.superDurationMs;
    this.lastNotice = 'SUPER Activated (No Invuln Lock)';
  }

  private resolvePlayerStrike(damage: number, reach: number, energyGain: number, heavy: boolean): void {
    for (const en of this.enemies) {
      if (isHitboxOverlapping(this.player.x, this.player.z, this.player.facing, reach, spec.player.zHitThreshold, en.x, en.z)) {
        en.hp = Math.max(0, en.hp - damage);
        en.hitFlashMs = 140;
        this.superMeter.addEnergy(energyGain);
        this.stage.spawnHitFx(en.x, 1.0, en.z, heavy);
      }
    }
    this.audio.playHit(heavy);
    // Starter gap: wave 1 clears leave wave stuck at 1 without unlocking Wave 2 or Boss.
    const next: EnemyEntity[] = [];
    for (const en of this.enemies) {
      if (en.hp <= 0) {
        this.kills += 1;
        this.score += en.scoreValue;
      } else {
        next.push(en);
      }
    }
    this.enemies = next;
  }

  private stepSimulation(dtMs: number): void {
    this.frameCount += 1;
    if (this.phase === 'playing') {
      this.superMeter.tick(dtMs);
      this.stepPlayer(dtMs);
      this.stepEnemies(dtMs);
    }
    this.stage.sync(this.player.x, this.player.z, this.player.facing, this.player.mode, false, this.enemies, dtMs);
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
      if (this.player.actionTimerMs <= 0) this.player.mode = 'idle';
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
      if (ix !== 0) this.player.facing = ix > 0 ? 1 : -1;
      const clamped = clampToArena(
        this.player.x + (ix / len) * spec.player.moveSpeed * dtSec,
        this.player.z + (iz / len) * spec.player.moveSpeed * 0.65 * dtSec,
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
      const dx = this.player.x - en.x;
      const dz = this.player.z - en.z;
      const dist = Math.hypot(dx, dz);
      if (dist > en.atkRange * 0.9) {
        const clamped = clampToArena(en.x + (dx / Math.max(0.01, dist)) * en.speed * dtSec, en.z + (dz / Math.max(0.01, dist)) * en.speed * 0.7 * dtSec, spec.arena);
        en.x = clamped.x;
        en.z = clamped.z;
      } else if (en.atkTimerMs <= 0) {
        en.atkTimerMs = en.atkCooldownMs;
        if (this.superMeter.isSuperActive()) {
          this.superMeter.interruptSuper();
        }
        this.player.hp = Math.max(0, this.player.hp - en.atkDamage);
        if (this.player.hp <= 0) {
          this.phase = 'defeat';
          this.elOverlay.classList.remove('hidden');
          this.elOverlayTitle.textContent = 'DEFEAT';
          this.elOverlaySummary.textContent = `Wave ${this.wave} · Kills ${this.kills}`;
        }
      }
    }
  }

  private updateHud(): void {
    this.elHpFill.style.width = `${(this.player.hp / this.player.maxHp) * 100}%`;
    this.elHpText.textContent = `${this.player.hp}/${this.player.maxHp}`;
    this.elEnergyFill.style.width = `${(this.superMeter.getEnergy() / this.superMeter.getMaxEnergy()) * 100}%`;
    this.elEnergyText.textContent = `${this.superMeter.getEnergy()}/${this.superMeter.getMaxEnergy()}`;
    this.elBtnSuper.disabled = !this.superMeter.canTrigger();
    this.elWaveLabel.textContent = `WAVE ${this.wave} / ${spec.waves.length}`;
    this.elStatsLine.textContent = `SCORE ${this.score} · KILLS ${this.kills}`;
    this.elNoticePill.textContent = this.lastNotice;
  }

  private installDebugProbe(): void {
    const debugApi = {
      getState: () => ({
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
        isInvincible: this.player.slideInvulnMs > 0,
        superUsedCount: this.superMeter.getSuperUsedCount(),
        superInterruptedCount: this.superMeter.getSuperInterruptedCount(),
        waveClearLockBug: true,
        bossHp: 0,
        bossMaxHp: 260,
        enemies: this.enemies.map((e) => ({ id: e.id, kind: e.kind, x: e.x, z: e.z, hp: e.hp, maxHp: e.maxHp })),
        activeEntityCount: this.stage.getActiveEntityCount(),
        lastNotice: this.lastNotice,
        frameCount: this.frameCount,
        glBackend: this.stage.getGlBackend(),
      }),
      getWorldScreenPos: (x: number, y: number, z: number) => this.stage.getWorldScreenPos(x, y, z),
      restart: (seed?: number) => this.restart(seed),
    };
    (window as unknown as { __GAME_DEBUG__: typeof debugApi }).__GAME_DEBUG__ = debugApi;
  }
}
