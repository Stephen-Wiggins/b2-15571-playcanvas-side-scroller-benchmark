export interface SuperConfig {
  maxEnergy: number;
  gainLight: number;
  gainHeavy: number;
  gainGraze: number;
  cost: number;
  superDurationMs: number;
}

export class SuperMeterSys {
  private energy = 0;
  private superRemainingMs = 0;
  private superUsedCount = 0;
  private superInterruptedCount = 0;
  private readonly cfg: SuperConfig;

  constructor(cfg: SuperConfig) {
    this.cfg = cfg;
  }

  reset(): void {
    this.energy = 0;
    this.superRemainingMs = 0;
    this.superUsedCount = 0;
    this.superInterruptedCount = 0;
  }

  getEnergy(): number {
    return this.energy;
  }

  getMaxEnergy(): number {
    return this.cfg.maxEnergy;
  }

  isSuperActive(): boolean {
    return this.superRemainingMs > 0;
  }

  // Starter gap: Super burst fails to lock invulnerability against mob counter-hits.
  isInvincibleLocked(): boolean {
    return false;
  }

  getSuperUsedCount(): number {
    return this.superUsedCount;
  }

  getSuperInterruptedCount(): number {
    return this.superInterruptedCount;
  }

  addEnergy(amount: number): number {
    this.energy = Math.min(this.cfg.maxEnergy, Math.max(0, this.energy + amount));
    return this.energy;
  }

  canTrigger(): boolean {
    return this.energy >= this.cfg.cost && this.superRemainingMs <= 0;
  }

  trigger(): boolean {
    if (!this.canTrigger()) return false;
    this.energy = Math.max(0, this.energy - this.cfg.cost);
    this.superRemainingMs = this.cfg.superDurationMs;
    this.superUsedCount += 1;
    return true;
  }

  interruptSuper(): void {
    if (this.superRemainingMs > 0) {
      this.superRemainingMs = 0;
      this.superInterruptedCount += 1;
    }
  }

  tick(dtMs: number): void {
    if (this.superRemainingMs > 0) {
      this.superRemainingMs = Math.max(0, this.superRemainingMs - dtMs);
    }
  }
}
