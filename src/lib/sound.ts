/** 効果音: 外部アセットなしで WebAudio のトーンを生成する */
let ctx: AudioContext | null = null;

function ensureCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') void ctx.resume();
  return ctx;
}

function tone(freq: number, start: number, dur: number, gainValue = 0.08) {
  const ac = ensureCtx();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.type = 'sine';
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ac.currentTime + start);
  gain.gain.linearRampToValueAtTime(gainValue, ac.currentTime + start + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + start + dur);
  osc.connect(gain).connect(ac.destination);
  osc.start(ac.currentTime + start);
  osc.stop(ac.currentTime + start + dur + 0.05);
}

export type SoundKind = 'ME' | 'PARTNER' | 'BOTH' | 'NOBODY' | 'firstHeard' | 'skip' | 'undo' | 'chapter' | 'reveal';

/** 方向ごとに音程を変える(フェーズ0 §4.3) */
export function play(kind: SoundKind, enabled: boolean) {
  if (!enabled) return;
  switch (kind) {
    case 'ME':
      tone(660, 0, 0.12);
      break;
    case 'PARTNER':
      tone(494, 0, 0.12);
      break;
    case 'BOTH':
      tone(587, 0, 0.1);
      tone(784, 0.06, 0.12);
      break;
    case 'NOBODY':
      tone(330, 0, 0.14);
      break;
    case 'firstHeard':
      tone(523, 0, 0.08);
      tone(659, 0.07, 0.08);
      tone(880, 0.14, 0.14);
      break;
    case 'skip':
      tone(392, 0, 0.08, 0.05);
      break;
    case 'undo':
      tone(440, 0, 0.06, 0.05);
      tone(392, 0.06, 0.08, 0.05);
      break;
    case 'chapter':
      tone(523, 0, 0.1);
      tone(659, 0.09, 0.1);
      tone(784, 0.18, 0.18);
      break;
    case 'reveal':
      tone(587, 0, 0.1, 0.06);
      tone(880, 0.08, 0.16, 0.06);
      break;
  }
}

export function vibrate(ms = 12) {
  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    navigator.vibrate(ms);
  }
}
