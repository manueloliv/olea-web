let audioContext: AudioContext | null = null;
let activeNodes: OscillatorNode[] = [];

function getAudioContext(): AudioContext | null {
  const AudioContextClass =
    window.AudioContext ??
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioContextClass) return null;
  if (!audioContext) audioContext = new AudioContextClass();
  return audioContext;
}

export function unlockAudio() {
  const context = getAudioContext();
  if (context && context.state === 'suspended') void context.resume();
}

export function stopAlarm() {
  for (const node of activeNodes) {
    try {
      node.stop();
    } catch {
      continue;
    }
  }
  activeNodes = [];
}

export function playAlarm() {
  stopAlarm();
  const context = getAudioContext();
  if (!context) return;
  if (context.state === 'suspended') void context.resume();
  const start = context.currentTime + 0.02;
  const period = 0.25;
  const count = Math.round(15 / period);
  for (let i = 0; i < count; i += 1) {
    const at = start + i * period;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.28, at + 0.01);
    gain.gain.setValueAtTime(0.28, at + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.2);
    gain.connect(context.destination);
    for (const [type, frequency] of [['square', 980], ['sawtooth', 1470]] as const) {
      const oscillator = context.createOscillator();
      oscillator.type = type;
      oscillator.frequency.setValueAtTime(frequency, at);
      oscillator.connect(gain);
      oscillator.start(at);
      oscillator.stop(at + 0.21);
      activeNodes.push(oscillator);
    }
  }
}
