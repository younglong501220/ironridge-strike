class SoundManager {
  private audioCtx: AudioContext | null = null;
  private isMuted: boolean = false;
  private volume: number = 0.5;

  public init() {
    if (!this.audioCtx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.audioCtx = new AudioCtx();
      }
    }
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  public getMuted(): boolean {
    return this.isMuted;
  }

  public toggleMute(): boolean {
    this.isMuted = !this.isMuted;
    return this.isMuted;
  }

  public setVolume(vol: number) {
    this.volume = Math.max(0, Math.min(1, vol));
  }

  public play(type: 'shoot' | 'spreadShoot' | 'jump' | 'explosion' | 'powerup' | 'hit' | 'gameover') {
    if (this.isMuted) return;
    this.init();
    if (!this.audioCtx) return;

    try {
      const ctx = this.audioCtx;
      const now = ctx.currentTime;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.connect(gain);
      gain.connect(ctx.destination);

      const baseGain = this.volume;

      switch (type) {
        case 'shoot': {
          osc.type = 'square';
          osc.frequency.setValueAtTime(650, now);
          osc.frequency.exponentialRampToValueAtTime(110, now + 0.09);
          gain.gain.setValueAtTime(0.18 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.09);
          osc.start(now);
          osc.stop(now + 0.09);
          break;
        }

        case 'spreadShoot': {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(800, now);
          osc.frequency.exponentialRampToValueAtTime(150, now + 0.12);
          gain.gain.setValueAtTime(0.24 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.12);
          osc.start(now);
          osc.stop(now + 0.12);
          break;
        }

        case 'jump': {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(160, now);
          osc.frequency.exponentialRampToValueAtTime(520, now + 0.14);
          gain.gain.setValueAtTime(0.22 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.14);
          osc.start(now);
          osc.stop(now + 0.14);
          break;
        }

        case 'explosion': {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(120, now);
          osc.frequency.exponentialRampToValueAtTime(25, now + 0.32);
          gain.gain.setValueAtTime(0.35 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.32);
          osc.start(now);
          osc.stop(now + 0.32);
          break;
        }

        case 'powerup': {
          // Arpeggiated fanfare
          osc.type = 'square';
          osc.frequency.setValueAtTime(330, now);
          osc.frequency.setValueAtTime(440, now + 0.07);
          osc.frequency.setValueAtTime(554, now + 0.14);
          osc.frequency.setValueAtTime(659, now + 0.21);
          gain.gain.setValueAtTime(0.25 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.35);
          osc.start(now);
          osc.stop(now + 0.35);
          break;
        }

        case 'hit': {
          osc.type = 'square';
          osc.frequency.setValueAtTime(220, now);
          osc.frequency.exponentialRampToValueAtTime(50, now + 0.15);
          gain.gain.setValueAtTime(0.3 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.15);
          osc.start(now);
          osc.stop(now + 0.15);
          break;
        }

        case 'gameover': {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(350, now);
          osc.frequency.linearRampToValueAtTime(280, now + 0.18);
          osc.frequency.linearRampToValueAtTime(220, now + 0.36);
          osc.frequency.linearRampToValueAtTime(140, now + 0.6);
          gain.gain.setValueAtTime(0.3 * baseGain, now);
          gain.gain.linearRampToValueAtTime(0.01, now + 0.65);
          osc.start(now);
          osc.stop(now + 0.65);
          break;
        }
      }
    } catch {
      // Audio playback failed silently (e.g. autoplay restriction)
    }
  }
}

export const soundManager = new SoundManager();
