import { BiomeId } from './types';

/**
 * Procedural Web Audio API sound & adaptive Temple Run soundtrack engine.
 * Zero external audio files — 100% synthesized in real time:
 * - Driving tribal tom/djembe/shaker percussion bed that intensifies with sprint speed
 * - Seamless landscape-matched background music & ambience:
 *   - ICE: Shimmering crystalline bell arpeggio + icy polar breeze
 *   - JUNGLE: Classic Temple Run tribal congas + wooden marimba ostinato + bamboo panpipe swells
 *   - SAHARA: Hypnotic Phrygian Dominant desert oud/plucked motif + darbuka + warm sand wind
 *   - BERLIN: Driving twilight Berlin electronic synth bass & arpeggio pulse + subtle city hum
 * - Punchy tactile footsteps, jump whoosh, landing thud, gate pass swell, biome chimes & crash
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private masterGain: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private mariachiGain: GainNode | null = null;
  private tokyoGain: GainNode | null = null;
  private veniceGain: GainNode | null = null;
  private windGain: GainNode | null = null;
  private windFilter: BiquadFilterNode | null = null;

  private muted = false;
  private unlocked = false;
  private currentBiome: BiomeId = 'ICE';
  private speedRatio = 0;
  private isRunning = false;

  // Lightweight rhythmic step sequencer (8th-note grid)
  private stepTimer: number | null = null;
  private stepIndex = 0;
  private mariachiBarStep = 0;
  private nextStepTime = 0;

  public isMuted(): boolean {
    return this.muted;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : 0.72, this.ctx.currentTime, 0.04);
    }
    return this.muted;
  }

  public setState(biome: BiomeId, speedRatio: number, isRunning: boolean): void {
    this.currentBiome = biome;
    this.speedRatio = Math.max(0, Math.min(1.4, speedRatio));
    this.isRunning = isRunning;

    if (!this.ctx || !this.windGain || !this.windFilter || !this.musicGain) return;
    const t = this.ctx.currentTime;

    // Landscape-tuned ambient wind filter frequency!
    const baseWindFreq =
      biome === 'ICE'
        ? 880
        : biome === 'JUNGLE'
          ? 460
          : biome === 'SAHARA'
            ? 620
            : biome === 'MEXICO'
              ? 520
              : biome === 'TOKYO'
                ? 760
                : biome === 'VENICE'
                  ? 420
                  : 320;
    this.windFilter.frequency.setTargetAtTime(baseWindFreq + this.speedRatio * 750, t, 0.18);
    const windLevel = isRunning ? 0.04 + this.speedRatio * 0.08 : 0.025;
    this.windGain.gain.setTargetAtTime(windLevel, t, 0.18);

    // Smooth crossfade between standard biome music, Mexico mariachi, Tokyo city-pop synth, and Venice mandolin!
    const activeLevel = isRunning ? 0.56 + this.speedRatio * 0.22 : 0.24;
    if (biome === 'MEXICO') {
      this.musicGain.gain.setTargetAtTime(0.0001, t, 0.45);
      this.mariachiGain?.gain.setTargetAtTime(activeLevel * 1.05, t, 0.45);
      this.tokyoGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.veniceGain?.gain.setTargetAtTime(0.0001, t, 0.45);
    } else if (biome === 'TOKYO') {
      this.musicGain.gain.setTargetAtTime(0.0001, t, 0.45);
      this.mariachiGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.tokyoGain?.gain.setTargetAtTime(activeLevel * 1.08, t, 0.45);
      this.veniceGain?.gain.setTargetAtTime(0.0001, t, 0.45);
    } else if (biome === 'VENICE') {
      this.musicGain.gain.setTargetAtTime(0.0001, t, 0.45);
      this.mariachiGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.tokyoGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.veniceGain?.gain.setTargetAtTime(activeLevel * 1.06, t, 0.45);
    } else {
      this.musicGain.gain.setTargetAtTime(activeLevel, t, 0.45);
      this.mariachiGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.tokyoGain?.gain.setTargetAtTime(0.0001, t, 0.45);
      this.veniceGain?.gain.setTargetAtTime(0.0001, t, 0.45);
    }
  }

  public setWind(speedRatio: number): void {
    this.setState(this.currentBiome, speedRatio, this.isRunning);
  }

  public unlock(): void {
    if (this.unlocked) {
      if (this.ctx && this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      return;
    }

    try {
      const AudioCtx =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 0.72;
      this.masterGain.connect(this.ctx.destination);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = 0.25;
      this.musicGain.connect(this.masterGain);

      this.mariachiGain = this.ctx.createGain();
      this.mariachiGain.gain.value = 0.0001;
      this.mariachiGain.connect(this.masterGain);

      this.tokyoGain = this.ctx.createGain();
      this.tokyoGain.gain.value = 0.0001;
      this.tokyoGain.connect(this.masterGain);

      this.veniceGain = this.ctx.createGain();
      this.veniceGain.gain.value = 0.0001;
      this.veniceGain.connect(this.masterGain);

      // Shared 2-second white noise buffer for wind, shakers, footsteps, whoosh & crash
      const sampleRate = this.ctx.sampleRate;
      const length = sampleRate * 2;
      this.noiseBuffer = this.ctx.createBuffer(1, length, sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < length; i++) {
        data[i] = Math.random() * 2 - 1;
      }

      // Continuous biome-reactive ambient wind / air bed
      const windSource = this.ctx.createBufferSource();
      windSource.buffer = this.noiseBuffer;
      windSource.loop = true;

      this.windFilter = this.ctx.createBiquadFilter();
      this.windFilter.type = 'bandpass';
      this.windFilter.frequency.value = 600;
      this.windFilter.Q.value = 0.85;

      this.windGain = this.ctx.createGain();
      this.windGain.gain.value = 0.025;

      windSource.connect(this.windFilter);
      this.windFilter.connect(this.windGain);
      this.windGain.connect(this.masterGain);
      windSource.start();

      // Start Temple Run adaptive music sequencer!
      this.nextStepTime = this.ctx.currentTime + 0.05;
      this.stepTimer = window.setInterval(() => this.schedulerTick(), 30);

      this.unlocked = true;
    } catch {
      // Web Audio unavailable
    }
  }

  private schedulerTick(): void {
    if (!this.ctx || !this.musicGain || this.ctx.state !== 'running') return;
    const lookAhead = 0.11;
    // Dynamic tempo: 118 BPM idle/jogging up to thrilling 148 BPM at top speed!
    const bpm = this.isRunning ? 124 + this.speedRatio * 24 : 112;
    const stepDur = 60 / bpm / 2; // 8th-note grid

    while (this.nextStepTime < this.ctx.currentTime + lookAhead) {
      this.scheduleMusicStep(this.stepIndex, this.nextStepTime, stepDur);
      this.scheduleMariachiStep(this.mariachiBarStep, this.nextStepTime, stepDur);
      this.scheduleTokyoStep(this.mariachiBarStep, this.nextStepTime, stepDur);
      this.scheduleVeniceStep(this.mariachiBarStep, this.nextStepTime, stepDur);
      this.nextStepTime += stepDur;
      this.stepIndex = (this.stepIndex + 1) % 16;
      this.mariachiBarStep = (this.mariachiBarStep + 1) % 32;
    }
  }

  private scheduleMusicStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.musicGain || this.muted) return;
    const biome = this.currentBiome;
    if (biome === 'MEXICO' || biome === 'TOKYO' || biome === 'VENICE') return; // Dedicated crossfade buses!

    // 1. Driving Temple Run Tribal Percussion Foundation (active while running, faint pulse at idle)
    const drumVol = this.isRunning ? 0.24 : 0.055;
    if (biome === 'ICE') {
      // Crisp Arctic pulse: deep glacial thump + metallic rim ticks
      if (step % 4 === 0) this.playTom(time, 78, 42, drumVol * 0.9, 0.18);
      if (step % 4 === 2 && this.isRunning) this.playShaker(time, 0.075, 4800);
      if (step % 2 === 1 && this.isRunning) this.playShaker(time, 0.04, 6500);
    } else if (biome === 'JUNGLE') {
      // Iconic Temple Run tribal tom/conga groove!
      const pattern = [1, 0, 0.55, 0.7, 0.9, 0, 0.65, 0, 1, 0.45, 0, 0.8, 0.7, 0.5, 0.85, 0.4];
      const hit = pattern[step];
      if (hit > 0) {
        const isLow = step % 4 === 0;
        this.playTom(time, isLow ? 105 : 185 + (step % 3) * 32, isLow ? 52 : 95, drumVol * hit * 1.1, isLow ? 0.2 : 0.12);
      }
      if (this.isRunning) this.playShaker(time, step % 2 === 0 ? 0.065 : 0.04, 3400);
    } else if (biome === 'SAHARA') {
      // Classic Middle-Eastern Darbuka / Dum-Tek-Ka groove!
      if (step === 0 || step === 8 || step === 10) this.playTom(time, 92, 46, drumVol * 1.05, 0.19);
      if (step === 4 || step === 12 || step === 14) this.playTom(time, 265, 165, drumVol * 0.72, 0.09);
      if (this.isRunning && step % 2 === 1) this.playShaker(time, 0.055, 2900);
    } else {
      // BERLIN: Iconic driving 4-on-the-floor twilight techno/arcade kick + crisp hat!
      if (step % 2 === 0) {
        this.playTom(time, 120, 40, drumVol * 1.2, 0.14);
      }
      if (step % 2 === 1 && this.isRunning) {
        this.playShaker(time, 0.095, 7200);
      }
    }

    // 2. Landscape-Matched Melodic & Harmonic Voice
    if (biome === 'ICE') {
      // Shimmering D-minor crystalline bell arpeggio
      const scale = [587.33, 698.46, 880.0, 1046.5, 880.0, 698.46, 523.25, 659.25];
      if (step % 2 === 0) {
        const freq = scale[(step / 2) % scale.length];
        this.playPluck(time, freq, 'sine', 0.065, stepDur * 2.4, 2400);
      }
    } else if (biome === 'JUNGLE') {
      // Energetic wooden marimba / balafon adventure riff!
      const notes = [293.66, 0, 349.23, 440, 0, 392, 349.23, 0, 293.66, 349.23, 440, 523.25, 440, 0, 392, 329.63];
      const f = notes[step];
      if (f > 0) {
        this.playPluck(time, f, 'triangle', 0.105, 0.16, 1600);
      }
      // Subtle airy bamboo flute pad on bar starts
      if (step === 0 || step === 8) {
        this.playFlutePad(time, step === 0 ? 587.33 : 440, stepDur * 6);
      }
    } else if (biome === 'SAHARA') {
      // Hypnotic Phrygian Dominant (Hijaz) desert oud motif!
      const notes = [293.66, 311.13, 369.99, 392.0, 440.0, 392.0, 369.99, 311.13, 293.66, 0, 369.99, 440.0, 466.16, 440.0, 392.0, 369.99];
      const f = notes[step];
      if (f > 0) {
        this.playPluck(time, f, 'sawtooth', 0.062, 0.22, 1350);
      }
    } else {
      // BERLIN: Punchy rolling analog synth bassline + twilight arpeggio!
      const bassNotes = [73.42, 73.42, 87.31, 73.42, 110.0, 110.0, 98.0, 87.31];
      const bf = bassNotes[Math.floor(step / 2) % bassNotes.length];
      if (step % 2 === 1) {
        this.playPluck(time, bf, 'sawtooth', 0.12, stepDur * 1.1, 460);
      }
      const leadNotes = [293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 329.63, 440.0];
      if (this.isRunning && step % 2 === 0) {
        this.playPluck(time, leadNotes[(step / 2) % leadNotes.length], 'square', 0.038, stepDur * 1.2, 1450);
      }
    }
  }

  /**
   * Lively upbeat Mexican mariachi/fiesta 4-bar loop (G major -> D7 -> C -> D7 -> G):
   * Bright brass trumpet duet in thirds, acoustic vihuela strumming, bouncy guitarrón bass & maracas!
   */
  private scheduleMariachiStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.mariachiGain || this.muted) return;
    // Keep silent if outside Mexico and gain already faded down
    if (this.currentBiome !== 'MEXICO' && this.mariachiGain.gain.value < 0.008) return;

    const bus = this.mariachiGain;

    // 1. Crisp maraca shaker percussion (every 8th note, accented on off-beats!)
    const maracaVol = step % 2 === 1 ? 0.085 : 0.045;
    this.playShakerTo(bus, time, maracaVol, 5200);

    // 2. Bouncy Guitarrón bassline (root-fifth polka/son bounce on G, D, C, D)
    const bassProg: Record<number, number> = {
      0: 98.0,   // G2
      4: 146.83, // D3
      8: 110.0,  // A2 / passing
      10: 146.83,// D3
      12: 73.42, // D2
      16: 130.81,// C3
      20: 98.0,  // G2
      24: 146.83,// D3
      28: 110.0, // A2
      30: 98.0,  // G2
    };
    const bf = bassProg[step];
    if (bf) {
      this.playPluckTo(bus, time, bf, 'triangle', 0.24, stepDur * 1.6, 480);
    }

    // 3. Acoustic Guitar / Vihuela brisk upbeat chord strums on off-beats (2, 6, 10, 14...)
    if (step % 2 === 1) {
      const chords: number[][] = [
        [196.0, 246.94, 293.66], // G major
        [146.83, 220.0, 293.66, 369.99], // D7/D
        [130.81, 196.0, 261.63, 329.63], // C major
        [146.83, 220.0, 293.66, 369.99], // D
      ];
      const bar = Math.floor(step / 8);
      const strum = chords[bar];
      strum.forEach((f, idx) => {
        // Rapid upward rasgueado stagger!
        this.playPluckTo(bus, time + idx * 0.011, f, 'sawtooth', 0.042, stepDur * 0.85, 2200);
      });
    }

    // 4. Bright celebratory mariachi trumpet duet lead melody (harmonized in thirds!)
    const melodyLead: (number | 0)[] = [
      392.0, 493.88, 587.33, 0, 587.33, 659.25, 587.33, 493.88,
      587.33, 0, 523.25, 493.88, 440.0, 0, 493.88, 440.0,
      392.0, 523.25, 659.25, 0, 659.25, 783.99, 659.25, 523.25,
      587.33, 0, 659.25, 587.33, 523.25, 493.88, 440.0, 0,
    ];
    const melodyThird: (number | 0)[] = [
      329.63, 392.0, 493.88, 0, 493.88, 523.25, 493.88, 392.0,
      493.88, 0, 440.0, 392.0, 369.99, 0, 392.0, 369.99,
      329.63, 392.0, 523.25, 0, 523.25, 659.25, 523.25, 392.0,
      493.88, 0, 523.25, 493.88, 440.0, 392.0, 369.99, 0,
    ];
    const leadF = melodyLead[step];
    const harmF = melodyThird[step];
    if (leadF > 0) {
      const noteDur = step % 4 === 2 ? stepDur * 1.85 : stepDur * 1.05;
      this.playTrumpet(bus, time, leadF, 0.082, noteDur);
      if (harmF > 0) {
        this.playTrumpet(bus, time, harmF, 0.056, noteDur);
      }
    }
  }

  /**
   * Energetic Japanese City-Pop / Anime-OP synth loop using classic "Royal Road" (Ōdō Shinkō) chords:
   * Fmaj7 -> G7 -> Em7 -> Am7 (32-step 8th-note loop)
   * Punchy octave synth bass, shimmering electric-piano chords, bright arpeggiated neon lead & driving beat!
   */
  private scheduleTokyoStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.tokyoGain || this.muted) return;
    if (this.currentBiome !== 'TOKYO' && this.tokyoGain.gain.value < 0.008) return;

    const bus = this.tokyoGain;

    // 1. Crisp driving anime-OP drum beat (4-on-the-floor kick, snappy backbeat snare, sizzling 8th-note hats!)
    if (step % 2 === 0) {
      this.playTomTo(bus, time, 148, 44, this.isRunning ? 0.34 : 0.12, 0.15);
    }
    if (step % 4 === 2 && this.isRunning) {
      this.playSnareTo(bus, time, 0.18);
    }
    this.playShakerTo(bus, time, step % 2 === 1 ? 0.08 : 0.042, 8200);

    // 2. Punchy retro octave-jumping synth bassline (F2 -> G2 -> E2 -> A2)
    const bassRoots = [87.31, 98.0, 82.41, 110.0];
    const bar = Math.floor(step / 8);
    const localStep = step % 8;
    const root = bassRoots[bar];
    const bassFreq = localStep % 2 === 1 ? root * 2 : root;
    this.playPluckTo(bus, time, bassFreq, 'sawtooth', 0.16, stepDur * 0.9, 680);

    // 3. Shimmering electric-piano (Rhodes-style) 7th chords on bar hits + syncopated upbeat stab!
    if (localStep === 0 || localStep === 3 || localStep === 6) {
      const chords: number[][] = [
        [349.23, 440.0, 523.25, 659.25], // Fmaj7
        [392.0, 493.88, 587.33, 698.46], // G7
        [329.63, 392.0, 493.88, 587.33], // Em7
        [440.0, 523.25, 659.25, 783.99], // Am7
      ];
      chords[bar].forEach((cf) => {
        this.playEpianoNote(bus, time, cf, localStep === 0 ? 0.042 : 0.028, stepDur * 2.2);
      });
    }

    // 4. Sparkling arpeggiated neon synth lead melody!
    const leadMelody: (number | 0)[] = [
      659.25, 783.99, 880.0, 1046.5, 880.0, 783.99, 659.25, 523.25,
      698.46, 783.99, 987.77, 1174.66, 987.77, 783.99, 698.46, 587.33,
      659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 659.25, 493.88,
      783.99, 880.0, 1046.5, 1318.51, 1046.5, 880.0, 783.99, 659.25,
    ];
    const lf = leadMelody[step];
    if (lf > 0 && this.isRunning) {
      this.playPluckTo(bus, time, lf, 'square', 0.046, stepDur * 0.92, 3200);
      this.playPluckTo(bus, time, lf * 0.5, 'triangle', 0.036, stepDur * 1.1, 2400);
    }
  }

  private playEpianoNote(dest: AudioNode, time: number, freq: number, vol: number, dur: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, time);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playSnareTo(dest: AudioNode, time: number, vol: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = 1850;
    bp.Q.value = 0.9;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.11);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start(time, Math.random(), 0.12);

    const body = this.ctx.createOscillator();
    const bGain = this.ctx.createGain();
    body.type = 'triangle';
    body.frequency.setValueAtTime(210, time);
    body.frequency.exponentialRampToValueAtTime(95, time + 0.075);
    bGain.gain.setValueAtTime(vol * 0.55, time);
    bGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
    body.connect(bGain);
    bGain.connect(dest);
    body.start(time);
    body.stop(time + 0.085);
  }

  /**
   * Lively romantic Italian Venetian mandolin & accordion loop (Am -> Dm -> E7 -> Am, 32-step grid):
   * Sparkling plucked mandolin tremolo melody, tarantella/waltz bass, accordion pads & canal water lap!
   */
  private scheduleVeniceStep(step: number, time: number, stepDur: number): void {
    if (!this.ctx || !this.veniceGain || this.muted) return;
    if (this.currentBiome !== 'VENICE' && this.veniceGain.gain.value < 0.008) return;

    const bus = this.veniceGain;
    const bar = Math.floor(step / 8);
    const local = step % 8;

    // 1. Subtle gentle canal water-lapping swell every half bar
    if (local === 0 || local === 4) {
      this.playWaterLap(bus, time, stepDur * 3.8);
    }

    // 2. Warm tarantella / waltz alternating acoustic bass (Am -> Dm -> E7 -> Am)
    const bassRoots = [110.0, 146.83, 82.41, 110.0];
    const bassFifths = [164.81, 220.0, 123.47, 164.81];
    if (local === 0) {
      this.playPluckTo(bus, time, bassRoots[bar], 'triangle', 0.24, stepDur * 1.8, 460);
    } else if (local === 4) {
      this.playPluckTo(bus, time, bassFifths[bar], 'triangle', 0.19, stepDur * 1.6, 520);
    }

    // 3. Light warm accordion-style chord pad on bar starts & gentle off-beat pulse
    if (local === 0 || local === 2 || local === 6) {
      const chords: number[][] = [
        [220.0, 261.63, 329.63], // Am
        [293.66, 349.23, 440.0], // Dm
        [246.94, 329.63, 415.3], // E
        [220.0, 261.63, 329.63], // Am
      ];
      const vol = local === 0 ? 0.032 : 0.022;
      const dur = local === 0 ? stepDur * 3.2 : stepDur * 1.4;
      chords[bar].forEach((cf) => this.playAccordionVoice(bus, time, cf, vol, dur));
    }

    // 4. Sparkling plucked mandolin tremolo lead melody!
    const mandolinLead: (number | 0)[] = [
      659.25, 0, 587.33, 523.25, 493.88, 523.25, 659.25, 0,
      698.46, 0, 659.25, 587.33, 523.25, 587.33, 698.46, 0,
      659.25, 587.33, 523.25, 493.88, 415.3, 493.88, 587.33, 659.25,
      523.25, 0, 493.88, 440.0, 329.63, 440.0, 523.25, 0,
    ];
    const mf = mandolinLead[step];
    if (mf > 0) {
      // Authentic mandolin double-course shimmer tremolo!
      const isLong = step % 8 === 0 || step % 8 === 6;
      const reps = isLong ? 3 : 2;
      for (let r = 0; r < reps; r++) {
        this.playPluckTo(bus, time + r * (stepDur * 0.34), mf, 'triangle', 0.095, stepDur * 0.65, 2900);
        this.playPluckTo(bus, time + r * (stepDur * 0.34), mf * 1.004, 'sawtooth', 0.035, stepDur * 0.55, 2400);
      }
    }
  }

  private playAccordionVoice(dest: AudioNode, time: number, freq: number, vol: number, dur: number): void {
    if (!this.ctx) return;
    const osc1 = this.ctx.createOscillator();
    const osc2 = this.ctx.createOscillator();
    osc1.type = 'triangle';
    osc2.type = 'sine';
    osc1.frequency.setValueAtTime(freq * 0.997, time);
    osc2.frequency.setValueAtTime(freq * 1.003, time);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1150;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.08);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc1.connect(lp);
    osc2.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc1.start(time);
    osc2.start(time);
    osc1.stop(time + dur + 0.03);
    osc2.stop(time + dur + 0.03);
  }

  private playWaterLap(dest: AudioNode, time: number, dur: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(320, time);
    bp.frequency.exponentialRampToValueAtTime(760, time + dur * 0.45);
    bp.frequency.exponentialRampToValueAtTime(240, time + dur);
    bp.Q.value = 1.6;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.04, time + dur * 0.38);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    src.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    src.start(time, Math.random(), dur + 0.05);
  }

  private playTrumpet(dest: AudioNode, time: number, freq: number, vol: number, dur: number): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(freq, time);
    // Subtle authentic brass lip vibrato on held notes
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 5.8;
    lfoGain.gain.value = freq * 0.011;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, time);
    filter.frequency.exponentialRampToValueAtTime(2800, time + 0.03);
    filter.frequency.exponentialRampToValueAtTime(1400, time + dur);
    filter.Q.value = 2.0;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.022);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    lfo.start(time);
    osc.stop(time + dur + 0.03);
    lfo.stop(time + dur + 0.03);
  }

  private playTom(time: number, startFreq: number, endFreq: number, vol: number, dur: number): void {
    if (!this.musicGain) return;
    this.playTomTo(this.musicGain, time, startFreq, endFreq, vol, dur);
  }

  private playTomTo(
    dest: AudioNode,
    time: number,
    startFreq: number,
    endFreq: number,
    vol: number,
    dur: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(startFreq, time);
    osc.frequency.exponentialRampToValueAtTime(endFreq, time + dur * 0.75);
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playShaker(time: number, vol: number, freq: number): void {
    if (!this.musicGain) return;
    this.playShakerTo(this.musicGain, time, vol, freq);
  }

  private playShakerTo(dest: AudioNode, time: number, vol: number, freq: number): void {
    if (!this.ctx || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const hp = this.ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = freq;
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(vol, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + 0.045);
    src.connect(hp);
    hp.connect(gain);
    gain.connect(dest);
    src.start(time, Math.random(), 0.055);
  }

  private playPluck(
    time: number,
    freq: number,
    type: OscillatorType,
    vol: number,
    dur: number,
    cutoff: number,
  ): void {
    if (!this.musicGain) return;
    this.playPluckTo(this.musicGain, time, freq, type, vol, dur, cutoff);
  }

  private playPluckTo(
    dest: AudioNode,
    time: number,
    freq: number,
    type: OscillatorType,
    vol: number,
    dur: number,
    cutoff: number,
  ): void {
    if (!this.ctx) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(cutoff * 1.35, time);
    lp.frequency.exponentialRampToValueAtTime(Math.max(180, cutoff * 0.35), time + dur);
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(vol, time + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private playFlutePad(time: number, freq: number, dur: number): void {
    if (!this.ctx || !this.musicGain) return;
    const osc = this.ctx.createOscillator();
    const lp = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, time);
    lp.type = 'lowpass';
    lp.frequency.value = 1100;
    gain.gain.setValueAtTime(0.001, time);
    gain.gain.linearRampToValueAtTime(0.045, time + 0.16);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(lp);
    lp.connect(gain);
    gain.connect(this.musicGain);
    osc.start(time);
    osc.stop(time + dur + 0.03);
  }

  public playFootstep(biome: BiomeId, speedRatio: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const vol = 0.17 + Math.min(0.11, speedRatio * 0.08);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const offset = Math.random() * 1.4;
    const filter = this.ctx.createBiquadFilter();
    const gain = this.ctx.createGain();

    if (biome === 'ICE') {
      filter.type = 'bandpass';
      filter.frequency.value = 2600 + Math.random() * 700;
      filter.Q.value = 1.6;
      gain.gain.setValueAtTime(vol * 0.9, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.085);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t, offset, 0.1);

      const tick = this.ctx.createOscillator();
      const tickGain = this.ctx.createGain();
      tick.type = 'triangle';
      tick.frequency.setValueAtTime(1400 + Math.random() * 350, t);
      tick.frequency.exponentialRampToValueAtTime(620, t + 0.032);
      tickGain.gain.setValueAtTime(vol * 0.25, t);
      tickGain.gain.exponentialRampToValueAtTime(0.001, t + 0.035);
      tick.connect(tickGain);
      tickGain.connect(this.masterGain);
      tick.start(t);
      tick.stop(t + 0.04);
    } else if (biome === 'JUNGLE') {
      // Punchier Temple Run carved-stone footstep slap!
      filter.type = 'lowpass';
      filter.frequency.value = 980 + Math.random() * 250;
      gain.gain.setValueAtTime(vol * 0.85, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.072);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t, offset, 0.08);

      const osc = this.ctx.createOscillator();
      const oGain = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(175 + Math.random() * 28, t);
      osc.frequency.exponentialRampToValueAtTime(65, t + 0.068);
      oGain.gain.setValueAtTime(vol * 0.95, t);
      oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);
      osc.connect(oGain);
      oGain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.08);
    } else if (biome === 'SAHARA') {
      filter.type = 'bandpass';
      filter.frequency.value = 1150 + Math.random() * 450;
      filter.Q.value = 0.75;
      gain.gain.setValueAtTime(vol * 0.85, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t, offset, 0.13);
    } else {
      filter.type = 'highpass';
      filter.frequency.value = 700 + Math.random() * 200;
      gain.gain.setValueAtTime(vol * 0.62, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.05);
      src.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);
      src.start(t, offset, 0.06);

      const tap = this.ctx.createOscillator();
      const tapGain = this.ctx.createGain();
      tap.type = 'triangle';
      tap.frequency.setValueAtTime(225 + Math.random() * 40, t);
      tap.frequency.exponentialRampToValueAtTime(90, t + 0.048);
      tapGain.gain.setValueAtTime(vol * 0.75, t);
      tapGain.gain.exponentialRampToValueAtTime(0.001, t + 0.052);
      tap.connect(tapGain);
      tapGain.connect(this.masterGain);
      tap.start(t);
      tap.stop(t + 0.055);
    }
  }

  public playJump(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;

    // Punchy Temple Run vocal-like breath whoosh + crisp leap tone
    const osc = this.ctx.createOscillator();
    const oscGain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(180, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.15);
    oscGain.gain.setValueAtTime(0.22, t);
    oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(480, t);
    filter.frequency.exponentialRampToValueAtTime(2100, t + 0.16);
    filter.Q.value = 1.25;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.18, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t, Math.random(), 0.18);
  }

  public playLand(biome: BiomeId, intensity: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;
    const strength = Math.max(0.45, Math.min(1.0, intensity));

    const osc = this.ctx.createOscillator();
    const oGain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(biome === 'ICE' ? 145 : 118, t);
    osc.frequency.exponentialRampToValueAtTime(38, t + 0.15);
    oGain.gain.setValueAtTime(0.32 * strength, t);
    oGain.gain.exponentialRampToValueAtTime(0.001, t + 0.17);
    osc.connect(oGain);
    oGain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.18);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = biome === 'ICE' ? 'bandpass' : 'lowpass';
    filter.frequency.value = biome === 'ICE' ? 2400 : biome === 'SAHARA' ? 1100 : 760;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.19 * strength, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t, Math.random(), 0.15);
  }

  public playBiomeChime(biome: BiomeId): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const chords: Record<BiomeId, number[]> = {
      ICE: [587.33, 698.46, 880.0, 1174.66],
      JUNGLE: [440, 554.37, 659.25, 880],
      SAHARA: [392.0, 493.88, 587.33, 739.99],
      BERLIN: [440, 523.25, 659.25, 880],
      MEXICO: [392.0, 493.88, 587.33, 783.99],
      TOKYO: [523.25, 659.25, 783.99, 1046.5],
      VENICE: [440.0, 523.25, 659.25, 880.0],
    };
    const notes = chords[biome];
    notes.forEach((freq, i) => {
      if (!this.ctx || !this.masterGain) return;
      const start = t + i * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.025);
      gain.gain.exponentialRampToValueAtTime(0.0008, start + 0.95);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(start);
      osc.stop(start + 1.0);
    });
  }

  public playGatePass(): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(400, t);
    bp.frequency.exponentialRampToValueAtTime(1600, t + 0.18);
    bp.frequency.exponentialRampToValueAtTime(320, t + 0.55);
    bp.Q.value = 1.4;
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.001, t);
    nGain.gain.linearRampToValueAtTime(0.2, t + 0.1);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
    src.connect(bp);
    bp.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t, Math.random() * 0.8, 0.6);

    [293.66, 440, 587.33].forEach((freq) => {
      if (!this.ctx || !this.masterGain) return;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, t + 0.04);
      gain.gain.setValueAtTime(0.001, t + 0.04);
      gain.gain.linearRampToValueAtTime(0.1, t + 0.12);
      gain.gain.exponentialRampToValueAtTime(0.0008, t + 1.15);
      osc.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t + 0.04);
      osc.stop(t + 1.2);
    });
  }

  public playCrash(isFall: boolean): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer || this.muted) return;
    const t = this.ctx.currentTime;

    if (isFall) {
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'sawtooth';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = 500;
      osc.frequency.setValueAtTime(290, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.55);
      gain.gain.setValueAtTime(0.24, t);
      gain.gain.exponentialRampToValueAtTime(0.001, t + 0.58);
      osc.connect(lp);
      lp.connect(gain);
      gain.connect(this.masterGain);
      osc.start(t);
      osc.stop(t + 0.6);
      return;
    }

    const sub = this.ctx.createOscillator();
    const sGain = this.ctx.createGain();
    sub.type = 'sawtooth';
    sub.frequency.setValueAtTime(145, t);
    sub.frequency.exponentialRampToValueAtTime(32, t + 0.34);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 420;
    sGain.gain.setValueAtTime(0.38, t);
    sGain.gain.exponentialRampToValueAtTime(0.001, t + 0.36);
    sub.connect(lp);
    lp.connect(sGain);
    sGain.connect(this.masterGain);
    sub.start(t);
    sub.stop(t + 0.38);

    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, t);
    filter.frequency.exponentialRampToValueAtTime(220, t + 0.3);
    const nGain = this.ctx.createGain();
    nGain.gain.setValueAtTime(0.34, t);
    nGain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);
    src.connect(filter);
    filter.connect(nGain);
    nGain.connect(this.masterGain);
    src.start(t, 0, 0.34);
  }

  public playRestart(): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(330, t);
    osc.frequency.exponentialRampToValueAtTime(520, t + 0.09);
    gain.gain.setValueAtTime(0.12, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.11);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(t);
    osc.stop(t + 0.12);
  }

  public dispose(): void {
    if (this.stepTimer !== null) {
      window.clearInterval(this.stepTimer);
      this.stepTimer = null;
    }
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
    }
    this.noiseBuffer = null;
    this.masterGain = null;
    this.musicGain = null;
    this.mariachiGain = null;
    this.tokyoGain = null;
    this.veniceGain = null;
    this.windGain = null;
    this.windFilter = null;
    this.unlocked = false;
  }
}
