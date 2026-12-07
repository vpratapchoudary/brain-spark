import confetti from "canvas-confetti";

let audio: AudioContext | null = null;

function tone(freqs: number[], duration: number, type: OscillatorType, level: number): void {
  try {
    audio ??= new AudioContext();
    if (audio.state === "suspended") void audio.resume();
    const now = audio.currentTime;
    freqs.forEach((freq, i) => {
      const osc = audio!.createOscillator();
      const gain = audio!.createGain();
      const start = now + i * 0.08;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(level, start);
      gain.gain.exponentialRampToValueAtTime(0.001, start + duration);
      osc.connect(gain);
      gain.connect(audio!.destination);
      osc.start(start);
      osc.stop(start + duration);
    });
  } catch {
    // Audio blocked by the browser.
  }
}

export const sounds = {
  correct: () => tone([523.25, 659.25, 783.99], 0.16, "triangle", 0.14),
  wrong: () => tone([311.13, 261.63], 0.18, "sine", 0.12),
  celebrate: () => tone([523.25, 659.25, 783.99, 1046.5], 0.22, "triangle", 0.15),
};

// No web worker: it would need `blob:` workers allowed in the Content-Security-Policy.
let fire: confetti.CreateTypes | null = null;

export function celebrateConfetti(): void {
  fire ??= confetti.create(undefined, { resize: true, useWorker: false });
  void fire({ particleCount: 70, spread: 65, origin: { y: 0.65 }, disableForReducedMotion: true });
}
