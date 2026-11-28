/** Web Audio로 만든 짧은 효과음 (외부 파일 없음) */
export class AudioSystem {
  private context: AudioContext | null = null;
  muted = false;

  constructor() {
    const unlock = () => {
      void this.unlock();
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
    window.addEventListener('pointerdown', unlock);
    window.addEventListener('keydown', unlock);
  }

  private async unlock(): Promise<void> {
    if (this.context) return;
    const Ctor = window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    this.context = new Ctor();
    await this.context.resume().catch(() => undefined);
  }

  private ready(): AudioContext | null {
    if (this.muted || !this.context || this.context.state !== 'running') return null;
    return this.context;
  }

  private tone(freq: number, start: number, duration: number, type: OscillatorType, volume: number, endFreq?: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + start;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (endFreq) osc.frequency.exponentialRampToValueAtTime(endFreq, t + duration);
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(volume, t + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
    osc.connect(gain).connect(ctx.destination);
    osc.start(t);
    osc.stop(t + duration + 0.05);
  }

  private noise(start: number, duration: number, volume: number, filterFreq: number): void {
    const ctx = this.ready();
    if (!ctx) return;
    const t = ctx.currentTime + start;
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * duration), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = filterFreq;
    const gain = ctx.createGain();
    gain.gain.value = volume;
    src.connect(filter).connect(gain).connect(ctx.destination);
    src.start(t);
  }

  paper(): void {
    this.noise(0, 0.18, 0.5, 2400);
    this.noise(0.1, 0.12, 0.3, 3200);
  }

  collect(): void {
    this.paper();
    this.tone(660, 0.05, 0.12, 'triangle', 0.06);
    this.tone(990, 0.13, 0.18, 'triangle', 0.05);
  }

  run(): void {
    this.tone(420, 0, 0.06, 'square', 0.025);
  }

  error(): void {
    this.tone(180, 0, 0.18, 'sawtooth', 0.05, 120);
  }

  wrong(): void {
    this.tone(320, 0, 0.12, 'square', 0.04);
    this.tone(240, 0.13, 0.2, 'square', 0.04);
  }

  success(): void {
    [523, 659, 784].forEach((f, i) => this.tone(f, i * 0.09, 0.3, 'triangle', 0.07));
  }

  lockOpen(): void {
    this.tone(1400, 0, 0.08, 'square', 0.04, 900);
    this.noise(0.02, 0.1, 0.6, 5000);
    [392, 523, 659, 784].forEach((f, i) => this.tone(f, 0.25 + i * 0.1, 0.5, 'triangle', 0.06));
  }

  door(): void {
    this.tone(90, 0, 1.6, 'sawtooth', 0.03, 140);
    [523, 659, 784, 1047].forEach((f, i) => this.tone(f, 0.8 + i * 0.14, 0.9, 'sine', 0.07));
  }

  dispose(): void {
    void this.context?.close();
    this.context = null;
  }
}
