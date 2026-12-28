export class SynthAudio {
  private ctx: AudioContext | null = null;
  private muted = false;

  private ensureCtx(): AudioContext | null {
    if (this.muted || typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return null;
      try {
        this.ctx = new AC();
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private beep(freqStart: number, freqEnd: number, dur: number, type: OscillatorType, gainVal = 0.08): void {
    const ctx = this.ensureCtx();
    if (!ctx) return;
    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + dur);
    g.gain.setValueAtTime(gainVal, now);
    g.gain.exponentialRampToValueAtTime(0.001, now + dur);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + dur);
  }

  playHit(heavy = false): void {
    this.beep(heavy ? 180 : 280, 65, heavy ? 0.14 : 0.08, 'sawtooth', heavy ? 0.11 : 0.07);
  }

  playDodge(): void {
    this.beep(420, 170, 0.11, 'triangle', 0.06);
  }

  playSuper(): void {
    this.beep(190, 860, 0.36, 'sawtooth', 0.12);
  }

  playWaveAlert(): void {
    this.beep(540, 720, 0.22, 'square', 0.07);
  }

  playHurt(): void {
    this.beep(140, 52, 0.16, 'square', 0.09);
  }

  playEndgame(victory: boolean): void {
    this.beep(victory ? 520 : 220, victory ? 880 : 75, 0.35, 'triangle', 0.09);
  }
}
