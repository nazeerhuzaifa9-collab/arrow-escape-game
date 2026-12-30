class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;

  public setMuted(muted: boolean): void {
    this.muted = muted;
  }

  public isMuted(): boolean {
    return this.muted;
  }

  private getContext(): AudioContext | null {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    durationSec: number,
    type: OscillatorType,
    volume: number,
    delaySec = 0
  ): void {
    const ctx = this.getContext();
    if (!ctx) return;

    const now = ctx.currentTime + delaySec;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freqStart, now);
    if (freqEnd !== freqStart) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + durationSec);
    }

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + Math.min(0.015, durationSec * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + durationSec);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + durationSec + 0.02);
  }

  public playTap(): void {
    this.tone(520, 620, 0.055, 'sine', 0.08);
  }

  public playSlide(): void {
    this.tone(360, 740, 0.14, 'triangle', 0.095);
    this.tone(540, 920, 0.11, 'sine', 0.045, 0.04);
  }

  public playBlocked(): void {
    this.tone(185, 118, 0.14, 'sawtooth', 0.07);
    this.tone(145, 92, 0.16, 'triangle', 0.07, 0.06);
  }

  public playHint(): void {
    this.tone(660, 660, 0.09, 'sine', 0.075);
    this.tone(880, 987, 0.15, 'sine', 0.075, 0.08);
  }

  public playUndo(): void {
    this.tone(420, 290, 0.09, 'triangle', 0.065);
  }

  public playWin(): void {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      this.tone(n, n * 1.01, 0.26, 'triangle', 0.085, idx * 0.075);
    });
  }

  public playLose(): void {
    this.tone(330, 277.18, 0.18, 'triangle', 0.08, 0);
    this.tone(261.63, 196, 0.34, 'triangle', 0.085, 0.16);
  }
}

export const soundEngine = new SoundEngine();
