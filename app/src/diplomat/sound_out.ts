// Porta de saída WebAudio (Arquitetura Diplomática — diplomat/sound_out.ts).
// Sintetiza cues sutis sem arquivos externos (0 KB de áudio no bundle offline).

export type SoundCue = 'apply' | 'dice' | 'claim' | 'win';

export interface SoundPort {
  isSupported(): boolean;
  play(cue: SoundCue): void;
}

export function createNoopSoundPort(): SoundPort {
  return {
    isSupported: () => false,
    play: () => undefined,
  };
}

export function createBrowserSoundPort(): SoundPort {
  let ctx: AudioContext | null = null;

  function getAudioContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;
    try {
      ctx ??= new AudioCtx();
      if (ctx.state === 'suspended') {
        void ctx.resume();
      }
      return ctx;
    } catch {
      return null;
    }
  }

  function tone(
    delaySec: number,
    freq: number,
    durationSec: number,
    volume: number,
    type: OscillatorType = 'triangle',
  ): void {
    const ac = getAudioContext();
    if (!ac) return;
    const t0 = ac.currentTime + delaySec;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(volume, t0 + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0004, t0 + durationSec);
    osc.connect(gain).connect(ac.destination);
    osc.start(t0);
    osc.stop(t0 + durationSec + 0.03);
  }

  return {
    isSupported: () =>
      typeof window !== 'undefined' && typeof window.AudioContext === 'function',
    play(cue: SoundCue) {
      switch (cue) {
        case 'apply':
          tone(0, 720, 0.06, 0.045, 'triangle');
          tone(0.045, 1040, 0.055, 0.035, 'triangle');
          break;
        case 'dice':
          tone(0, 320, 0.04, 0.04, 'sine');
          tone(0.04, 480, 0.045, 0.035, 'sine');
          tone(0.085, 620, 0.05, 0.04, 'triangle');
          break;
        case 'claim':
          tone(0, 587, 0.09, 0.045, 'triangle');
          tone(0.07, 880, 0.14, 0.05, 'triangle');
          break;
        case 'win':
          [523, 659, 784, 1046].forEach((freq, idx) => {
            tone(idx * 0.11, freq, 0.22, 0.055, 'triangle');
          });
          break;
      }
    },
  };
}
