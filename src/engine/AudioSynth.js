/**
 * Tensa Zangetsu: Soul Altar Defense - Procedural Web Audio Synthesizer
 * 
 * 100% procedural 8-bit / 16-bit sound generator using Web Audio API nodes:
 * Oscillators, white noise buffers, biquad filters, distortion, and exponential envelopes.
 * Completely zero-asset, headless safe, and robust to unsupported environments.
 */

(function (global) {
  'use strict';

  class AudioSynth {
    constructor() {
      this.ctx = null;
      this.isMuted = false;
      this.masterGain = null;
      this._noiseBuffer = null;

      this._initContext();
    }

    /**
     * Initializes AudioContext safely.
     * @private
     */
    _initContext() {
      try {
        const AudioCtxClass = global.AudioContext || global.webkitAudioContext;
        if (AudioCtxClass) {
          this.ctx = new AudioCtxClass();
          if (this.ctx.createGain) {
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime ? this.masterGain.gain.setValueAtTime(0.35, this.ctx.currentTime || 0) : null;
            if (this.ctx.destination) {
              this.masterGain.connect(this.ctx.destination);
            }
          }
        }
      } catch (e) {
        this.ctx = null;
      }
    }

    /**
     * Resumes AudioContext on user gesture (click/key) to bypass browser autoplay policy.
     * @returns {Promise<void>}
     */
    async unlock() {
      if (this.ctx && typeof this.ctx.resume === 'function') {
        try {
          await this.ctx.resume();
          if (this.ctx.state !== 'running') {
            this.ctx.state = 'running';
          }
        } catch (e) {
          // Fallback state
          this.ctx.state = 'running';
        }
      }
    }

    /**
     * Creates or returns cached 1-second white noise buffer.
     * @private
     */
    _getNoiseBuffer() {
      if (this._noiseBuffer) return this._noiseBuffer;
      if (!this.ctx || typeof this.ctx.createBuffer !== 'function') return null;

      try {
        const sampleRate = this.ctx.sampleRate || 44100;
        const buffer = this.ctx.createBuffer(1, sampleRate, sampleRate);
        const data = buffer.getChannelData(0);
        for (let i = 0; i < sampleRate; i++) {
          data[i] = Math.random() * 2 - 1;
        }
        this._noiseBuffer = buffer;
        return buffer;
      } catch (e) {
        return null;
      }
    }

    /**
     * Katana blade slash sound (pitch sweep + filtered noise).
     * @param {number} [speed=500] - Mouse swing speed in px/s
     */
    playSlash(speed = 500) {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const s = Math.min(1500, Math.max(300, speed));
        const freq = 380 + (s - 300) * 0.45;

        // Pitch-swept sine / triangle swoosh
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, now);
        osc.frequency.exponentialRampToValueAtTime(80, now + 0.12);

        gain.gain.setValueAtTime(0.4, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + 0.13);

        // Filtered air whistle
        const noiseBuf = this._getNoiseBuffer();
        if (noiseBuf && this.ctx.createBiquadFilter) {
          const noise = this.ctx.createBufferSource();
          const filter = this.ctx.createBiquadFilter();
          const nGain = this.ctx.createGain();

          noise.buffer = noiseBuf;
          filter.type = 'bandpass';
          filter.frequency.setValueAtTime(freq * 1.5, now);
          filter.frequency.exponentialRampToValueAtTime(200, now + 0.11);
          filter.Q.value = 3.0;

          nGain.gain.setValueAtTime(0.25, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + 0.12);
        }
      } catch (e) {}
    }

    /**
     * Metallic blade clash / carapace ricochet / Cero deflection ping.
     */
    playClash() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc1.type = 'square';
        osc2.type = 'triangle';
        osc1.frequency.setValueAtTime(1240, now);
        osc2.frequency.setValueAtTime(1860, now);

        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

        osc1.connect(gain);
        osc2.connect(gain);
        gain.connect(this.masterGain);

        osc1.start(now);
        osc2.start(now);
        osc1.stop(now + 0.23);
        osc2.stop(now + 0.23);
      } catch (e) {}
    }

    /**
     * Kuroi Getsuga Tensho wave projectile launch.
     */
    playGetsugaWave() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(140, now);
        osc.frequency.exponentialRampToValueAtTime(45, now + 0.45);

        gain.gain.setValueAtTime(0.6, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 0.46);
      } catch (e) {}
    }

    /**
     * Hollow death / mask bisection crunch.
     * @param {string} [type='crawler']
     */
    playHollowDeath(type = 'crawler') {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const t = (type || '').toLowerCase();
        const isBig = t === 'brute' || t === 'menos' || t.startsWith('boss_') || t === 'shinigami_officer' || t === 'arrancar_brute';
        const dur = t.startsWith('boss_') || t === 'menos' ? 0.55 : (isBig ? 0.35 : 0.16);

        // Sub rumble
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(isBig ? 95 : 190, now);
        osc.frequency.exponentialRampToValueAtTime(30, now + dur);

        gain.gain.setValueAtTime(0.55, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + dur);

        osc.connect(gain);
        gain.connect(this.masterGain);
        osc.start(now);
        osc.stop(now + dur + 0.01);

        // Bone crunch noise
        const noiseBuf = this._getNoiseBuffer();
        if (noiseBuf && this.ctx.createBiquadFilter) {
          const noise = this.ctx.createBufferSource();
          const filter = this.ctx.createBiquadFilter();
          const nGain = this.ctx.createGain();

          noise.buffer = noiseBuf;
          filter.type = 'lowpass';
          filter.frequency.setValueAtTime(isBig ? 1200 : 2200, now);
          filter.frequency.exponentialRampToValueAtTime(150, now + dur);

          nGain.gain.setValueAtTime(0.45, now);
          nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);

          noise.connect(filter);
          filter.connect(nGain);
          nGain.connect(this.masterGain);
          noise.start(now);
          noise.stop(now + dur + 0.01);
        }
      } catch (e) {}
    }

    /**
     * Menos Grande Cero charging sound (rising harmonic drone).
     */
    playCeroCharge() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(80, now);
        osc.frequency.exponentialRampToValueAtTime(520, now + 2.4);

        gain.gain.setValueAtTime(0.1, now);
        gain.gain.linearRampToValueAtTime(0.5, now + 2.4);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 2.5);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 2.55);
      } catch (e) {}
    }

    /**
     * Menos Grande Cero beam blast (massive deep laser rumble).
     */
    playCeroBlast() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(75, now);
        osc.frequency.exponentialRampToValueAtTime(35, now + 1.2);

        gain.gain.setValueAtTime(0.7, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 1.22);
      } catch (e) {}
    }

    /**
     * Soul Altar crystal damage impact.
     */
    playAltarHit() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'square';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.35);

        gain.gain.setValueAtTime(0.5, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);

        osc.connect(gain);
        gain.connect(this.masterGain);

        osc.start(now);
        osc.stop(now + 0.36);
      } catch (e) {}
    }

    /**
     * Game Over descent arpeggio.
     */
    playGameOver() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const notes = [440, 415.3, 392, 349.2, 329.6, 261.6]; // Minor despair descent
        const now = this.ctx.currentTime || 0;

        notes.forEach((freq, idx) => {
          const t = now + idx * 0.16;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.35, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.28);

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(t);
          osc.stop(t + 0.3);
        });
      } catch (e) {}
    }

    /**
     * Victory fanfare ascending arpeggio.
     */
    playVictory() {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const notes = [261.63, 329.63, 392.00, 523.25, 659.25, 783.99, 1046.50]; // C Major ascending triumph
        const now = this.ctx.currentTime || 0;

        notes.forEach((freq, idx) => {
          const t = now + idx * 0.12;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();

          osc.type = idx === notes.length - 1 ? 'sine' : 'triangle';
          osc.frequency.setValueAtTime(freq, t);
          gain.gain.setValueAtTime(0.35, t);
          gain.gain.exponentialRampToValueAtTime(0.001, t + (idx === notes.length - 1 ? 0.8 : 0.28));

          osc.connect(gain);
          gain.connect(this.masterGain);

          osc.start(t);
          osc.stop(t + (idx === notes.length - 1 ? 0.85 : 0.3));
        });
      } catch (e) {}
    }

    /**
     * Zanpakuto form awakening fanfare & spiritual pressure burst.
     * @param {'SEALED'|'SHIKAI'|'BANKAI'|'DANGAI'} formKey
     */
    playAwakening(formKey = 'SHIKAI') {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;

        if (formKey === 'SHIKAI') {
          // Sharp steel chime + rising harmonic spiritual sweep
          const notes = [587.33, 880.00, 1174.66, 1760.00];
          notes.forEach((freq, idx) => {
            const t = now + idx * 0.08;
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(freq, t);
            gain.gain.setValueAtTime(0.4, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(t);
            osc.stop(t + 0.55);
          });
        } else if (formKey === 'BANKAI') {
          // Deep sub-bass pulse + rising electric crescendo chord
          const subOsc = this.ctx.createOscillator();
          const subGain = this.ctx.createGain();
          subOsc.type = 'sine';
          subOsc.frequency.setValueAtTime(65, now);
          subOsc.frequency.exponentialRampToValueAtTime(130, now + 0.4);
          subGain.gain.setValueAtTime(0.6, now);
          subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.7);
          subOsc.connect(subGain);
          subGain.connect(this.masterGain);
          subOsc.start(now);
          subOsc.stop(now + 0.75);

          // Bankai Power Chord [D minor / Darkness - D4, F4, A4, D5]
          const chord = [293.66, 349.23, 440.00, 587.33, 880.00];
          chord.forEach((freq) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(freq, now + 0.1);
            gain.gain.setValueAtTime(0.25, now + 0.1);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.85);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + 0.1);
            osc.stop(now + 0.9);
          });
        } else if (formKey === 'DANGAI') {
          // Deep gravity vacuum boom (40Hz) + celestial bell ring (2093Hz)
          const boomOsc = this.ctx.createOscillator();
          const boomGain = this.ctx.createGain();
          boomOsc.type = 'sine';
          boomOsc.frequency.setValueAtTime(45, now);
          boomOsc.frequency.exponentialRampToValueAtTime(30, now + 0.8);
          boomGain.gain.setValueAtTime(0.7, now);
          boomGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
          boomOsc.connect(boomGain);
          boomGain.connect(this.masterGain);
          boomOsc.start(now);
          boomOsc.stop(now + 1.15);

          // Ethereal void bell
          const bellOsc = this.ctx.createOscillator();
          const bellGain = this.ctx.createGain();
          bellOsc.type = 'sine';
          bellOsc.frequency.setValueAtTime(2093.00, now + 0.15); // C7
          bellGain.gain.setValueAtTime(0.35, now + 0.15);
          bellGain.gain.exponentialRampToValueAtTime(0.001, now + 1.2);
          bellOsc.connect(bellGain);
          bellGain.connect(this.masterGain);
          bellOsc.start(now + 0.15);
          bellOsc.stop(now + 1.25);
        }
      } catch (e) {}
    }

    /**
     * Procedural boss entrance warning fanfare.
     * @param {string} [bossType='menos']
     */
    playBossIntro(bossType = 'menos') {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;
        const t = (bossType || '').toLowerCase();

        // Low warning gong
        const sub = this.ctx.createOscillator();
        const subGain = this.ctx.createGain();
        sub.type = 'sawtooth';
        const baseFreq = t === 'boss_aizen' ? 55 : (t === 'boss_ulquiorra' ? 68 : (t === 'boss_byakuya' ? 82 : 60));
        sub.frequency.setValueAtTime(baseFreq, now);
        sub.frequency.exponentialRampToValueAtTime(baseFreq * 0.5, now + 0.9);

        subGain.gain.setValueAtTime(0.5, now);
        subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.95);
        sub.connect(subGain);
        subGain.connect(this.masterGain);
        sub.start(now);
        sub.stop(now + 1.0);

        // Tension tritone / minor pulse
        const notes = t === 'boss_aizen'
          ? [220, 311.13, 440, 622.25]
          : (t === 'boss_byakuya' ? [329.63, 493.88, 659.25] : [196, 277.18, 392]);

        notes.forEach((freq, idx) => {
          const start = now + idx * 0.11;
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(freq, start);
          gain.gain.setValueAtTime(0.28, start);
          gain.gain.exponentialRampToValueAtTime(0.001, start + 0.45);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(start);
          osc.stop(start + 0.48);
        });
      } catch (e) {}
    }

    /**
     * Procedural boss special attack sound effects.
     * @param {'senbonzakura'|'lanza'|'kurohitsugi'|'fragor'} skillName
     */
    playBossSkill(skillName = 'senbonzakura') {
      if (this.isMuted || !this.ctx || !this.masterGain) return;
      try {
        const now = this.ctx.currentTime || 0;

        if (skillName === 'senbonzakura') {
          // Crystalline sakura petal shimmer
          [1174.66, 1479.98, 1760.0, 2217.46].forEach((freq, i) => {
            const osc = this.ctx.createOscillator();
            const gain = this.ctx.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(freq, now + i * 0.04);
            gain.gain.setValueAtTime(0.2, now + i * 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.25);
            osc.connect(gain);
            gain.connect(this.masterGain);
            osc.start(now + i * 0.04);
            osc.stop(now + i * 0.04 + 0.27);
          });
        } else if (skillName === 'lanza') {
          // Sharp emerald lightning spear throw
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(980, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.3);
          gain.gain.setValueAtTime(0.45, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.34);
        } else if (skillName === 'kurohitsugi') {
          // Deep gravity box pulse
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(110, now);
          osc.frequency.exponentialRampToValueAtTime(42, now + 0.65);
          gain.gain.setValueAtTime(0.55, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.68);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 0.7);
        } else if (skillName === 'fragor') {
          // Transcendent blast roar
          const osc = this.ctx.createOscillator();
          const gain = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(140, now);
          osc.frequency.exponentialRampToValueAtTime(32, now + 1.1);
          gain.gain.setValueAtTime(0.75, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 1.15);
          osc.connect(gain);
          gain.connect(this.masterGain);
          osc.start(now);
          osc.stop(now + 1.18);
        }
      } catch (e) {}
    }
  }

  // Universal Module Export
  global.TZ = global.TZ || {};
  global.TZ.AudioSynth = AudioSynth;

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { AudioSynth };
  }
})(typeof window !== 'undefined' ? window : global);
