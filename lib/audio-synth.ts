/**
 * High-Fidelity Web Audio Synthesizer for FocusFlow Premium Alarm Sounds & Sound Library
 * Procedurally generates 20 high-fidelity customizable alarm sounds, handles smooth 
 * volume fade-in and fade-out, drives browser speech synthesis, and manages persistent
 * client-side custom sound uploads via IndexedDB.
 */

export interface PresetSound {
  id: string;
  name: string;
  category: "Classic" | "Nature" | "Smartphone" | "Productivity" | "Relaxing" | "Urgent" | "Futuristic" | "Custom";
  icon: string; // lucide icon name reference
  description: string;
  isCustom?: boolean;
}

export const PRESET_SOUNDS: PresetSound[] = [
  // 5 Disturbing iPhone Alarms
  {
    id: "iPhone Radar Style",
    name: "iPhone Radar Style",
    category: "Smartphone",
    icon: "Smartphone",
    description: "Aggressive repeating high-intensity synthetic radar pulses. Impossible to sleep through.",
  },
  {
    id: "iPhone Marimba Style",
    name: "iPhone Marimba Style",
    category: "Smartphone",
    icon: "Smartphone",
    description: "Rapid high-pitched repeating marimba notes. Famous for raising mornings abruptly.",
  },
  {
    id: "iPhone Classic Bell",
    name: "iPhone Classic Bell",
    category: "Classic",
    icon: "BellRing",
    description: "Loud, persistent mechanical ring clanging. Fast attention-grabber.",
  },
  {
    id: "iPhone Presto Style",
    name: "iPhone Presto Style",
    category: "Smartphone",
    icon: "Activity",
    description: "Stretchy fast-paced synth patterns looping at top speed.",
  },
  {
    id: "iPhone Signal Style",
    name: "iPhone Signal Style",
    category: "Urgent",
    icon: "AlertTriangle",
    description: "Alternating shrill electronic sweep signals. High-alert emergency styling.",
  },

  // 5 Chill Alarms
  {
    id: "Android Fresh Start Style",
    name: "Android Fresh Start Style",
    category: "Smartphone",
    icon: "Sparkles",
    description: "Gentle ascending synth chords with progressive symmetry and warmth.",
  },
  {
    id: "Morning Birds",
    name: "Morning Birds",
    category: "Nature",
    icon: "Twitter",
    description: "Relaxing, sweet procedurally generated countryside bird chirps.",
  },
  {
    id: "Soft Piano",
    name: "Soft Piano",
    category: "Relaxing",
    icon: "Music",
    description: "Elegantly soft pentatonic piano notes. Dreamy, reassuring melody.",
  },
  {
    id: "Gentle Chime",
    name: "Gentle Chime",
    category: "Classic",
    icon: "Bell",
    description: "Muted pleasing metallic chiming waves for positive daily beginnings.",
  },
  {
    id: "Ocean Waves",
    name: "Ocean Waves",
    category: "Nature",
    icon: "Waves",
    description: "Healing low ocean swells under soft breeze noise. Extremely serene.",
  }
];

// Persistent IndexedDB Store for Client-side Custom Sound Files
class SoundDB {
  private dbName = "FocusFlowSoundDB";
  private dbVersion = 1;
  private storeName = "custom_sounds";

  private getDB(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      if (typeof window === "undefined" || !window.indexedDB) {
        reject("IndexedDB not supported");
        return;
      }
      const request = indexedDB.open(this.dbName, this.dbVersion);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => resolve(request.result);
      request.onupgradeneeded = (e) => {
        const db = request.result;
        if (!db.objectStoreNames.contains(this.storeName)) {
          db.createObjectStore(this.storeName, { keyPath: "id" });
        }
      };
    });
  }

  public async getAll(): Promise<any[]> {
    try {
      const db = await this.getDB();
      return new Promise((resolve, reject) => {
        const tx = db.transaction(this.storeName, "readonly");
        const store = tx.objectStore(this.storeName);
        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      });
    } catch (e) {
      console.warn("IndexedDB Error:", e);
      return [];
    }
  }

  public async save(sound: { id: string; name: string; category: string; dataUrl: string; size: string; icon: string; description: string }): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, "readwrite");
      const store = tx.objectStore(this.storeName);
      const request = store.put(sound);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }

  public async delete(id: string): Promise<void> {
    const db = await this.getDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(this.storeName, "readwrite");
      const store = tx.objectStore(this.storeName);
      const request = store.delete(id);
      request.onsuccess = () => resolve();
      request.onerror = () => reject(request.error);
    });
  }
}

export const soundDb = new SoundDB();

class AudioSynthEngine {
  private ctx: AudioContext | null = null;
  private currentSource: AudioNode | null = null;
  private oscs: OscillatorNode[] = [];
  private masterGain: GainNode | null = null;
  private isPreviewPlaying = false;
  private timerId: any = null;
  private currentCustomAudio: HTMLAudioElement | null = null;

  private init() {
    if (typeof window === "undefined") return;
    if (!this.ctx) {
      this.ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }
    if (this.ctx && this.ctx.state === "suspended") {
      this.ctx.resume();
    }
  }

  public stopAll() {
    // 1. Cancel Speech
    if (typeof window !== "undefined" && window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }

    // 2. Clear sequential timers
    if (this.timerId) {
      clearTimeout(this.timerId);
      this.timerId = null;
    }

    // 3. Stop HTML5 custom audios with smooth volume fade-out
    if (this.currentCustomAudio) {
      const aud = this.currentCustomAudio;
      let fadeCount = 10;
      const fadeTimer = setInterval(() => {
        if (fadeCount > 0 && aud.volume > 0.05) {
          aud.volume -= aud.volume / 3;
          fadeCount--;
        } else {
          clearInterval(fadeTimer);
          try {
            aud.pause();
            aud.currentTime = 0;
          } catch(e) {}
        }
      }, 40);
      this.currentCustomAudio = null;
    }

    // 4. Fade out master synthesizer volume before cutting oscillators
    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      try {
        this.masterGain.gain.setValueAtTime(this.masterGain.gain.value, now);
        this.masterGain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
      } catch (e) {}

      // Keep reference to elements to stop after fade-out
      const oscillatorsToStop = [...this.oscs];
      const sourceToStop = this.currentSource;

      this.oscs = [];
      this.currentSource = null;

      setTimeout(() => {
        oscillatorsToStop.forEach((osc) => {
          try {
            osc.stop();
          } catch (e) {}
        });
        if (sourceToStop && (sourceToStop as any).stop) {
          try {
            (sourceToStop as any).stop();
          } catch (e) {}
        }
      }, 400);
    } else {
      this.oscs.forEach((osc) => {
        try {
          osc.stop();
        } catch (e) {}
      });
      this.oscs = [];
      if (this.currentSource) {
        try {
          (this.currentSource as any).stop();
        } catch (e) {}
        this.currentSource = null;
      }
    }

    this.isPreviewPlaying = false;
  }

  public playSound(soundType: string, volume: number = 0.5, loop = false, customDataUrl?: string) {
    this.init();
    this.stopAll();

    // Support legacy names mapped gracefully to new ones
    let targetSound = soundType;
    if (soundType === "Classic Bell") targetSound = "Gentle Chime";
    if (soundType === "Digital Alarm") targetSound = "Digital Alarm Clock";
    if (soundType === "Nature Forest") targetSound = "Forest Morning";
    if (soundType === "Rain Sounds") targetSound = "Rain Ambience";
    if (soundType === "Electronic Alert") targetSound = "Space Sci-Fi Alarm";
    if (soundType === "Motivational Wake Up") targetSound = "Motivational Voice Alarm";

    // Play user uploaded custom sound
    if (customDataUrl || soundType.startsWith("custom-") || targetSound === "Custom Upload") {
      const playUrl = customDataUrl || (typeof window !== "undefined" ? localStorage.getItem(`custom-path-${soundType}`) : null);
      if (playUrl) {
        try {
          const audio = new Audio();
          audio.src = playUrl;
          audio.loop = loop;
          audio.volume = 0.01; // Start very low for smooth fade-in
          this.currentCustomAudio = audio;
          
          audio.play().catch(e => console.warn("Custom sound play error:", e));

          // Smooth fade-in
          let fadeInCount = 0;
          const maxFadeSteps = 15;
          const fadeInterval = setInterval(() => {
            if (!this.currentCustomAudio || audio !== this.currentCustomAudio) {
              clearInterval(fadeInterval);
              return;
            }
            if (fadeInCount < maxFadeSteps) {
              audio.volume = Math.min(volume, (fadeInCount / maxFadeSteps) * volume);
              fadeInCount++;
            } else {
              audio.volume = volume;
              clearInterval(fadeInterval);
            }
          }, 35);
        } catch (err) {
          console.error("HTML5 Audio Playback error:", err);
        }
        return;
      }
    }

    if (!this.ctx) return;
    const ctx = this.ctx;

    // Create custom master gain node to support premium volume rampings
    const masterGain = ctx.createGain();
    this.masterGain = masterGain;
    
    // Smooth Fade-In effect over 0.6 seconds
    masterGain.gain.setValueAtTime(0.001, ctx.currentTime);
    masterGain.gain.linearRampToValueAtTime(volume * 0.45, ctx.currentTime + 0.6);
    masterGain.connect(ctx.destination);

    this.isPreviewPlaying = true;

    // Trigger Browser Text-to-Speech if applicable
    const triggerSpeech = (text: string, isRobotic = false) => {
      if (typeof window !== "undefined" && window.speechSynthesis) {
        window.speechSynthesis.cancel(); // Clears queue
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.volume = volume;
        if (isRobotic) {
          utterance.rate = 0.85;
          utterance.pitch = 0.65;
        } else {
          utterance.rate = 0.95;
          utterance.pitch = 1.0;
        }
        window.speechSynthesis.speak(utterance);
      }
    };

    const playSequence = () => {
      if (!this.isPreviewPlaying) return;

      switch (targetSound) {
        case "iPhone Radar Style": {
          // Rapid smart-modulated ringing dual chime beats
          const now = ctx.currentTime;
          for (let beat = 0; beat < 3; beat++) {
            const beatStart = now + beat * 0.45;
            [750, 890].forEach((f, idx) => {
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "sine";
              osc.frequency.setValueAtTime(f, beatStart + idx * 0.04);
              
              gain.gain.setValueAtTime(0.4, beatStart);
              gain.gain.exponentialRampToValueAtTime(0.001, beatStart + 0.22);
              
              osc.connect(gain);
              gain.connect(masterGain);
              osc.start(beatStart);
              osc.stop(beatStart + 0.25);
              this.oscs.push(osc);
            });
          }
          break;
        }

        case "iPhone Marimba Style": {
          // Bouncy wooden marimba sequence (fast-paced digital pings)
          const now = ctx.currentTime;
          const notes = [523.25, 659.25, 783.99, 1046.50];
          notes.forEach((f, idx) => {
            const start = now + idx * 0.14;
            const osc1 = ctx.createOscillator();
            const gain1 = ctx.createGain();
            osc1.type = "sine";
            osc1.frequency.setValueAtTime(f, start);
            
            const osc2 = ctx.createOscillator();
            const gain2 = ctx.createGain();
            osc2.type = "triangle";
            osc2.frequency.setValueAtTime(f * 2.0, start);
            
            gain1.gain.setValueAtTime(0.45, start);
            gain1.gain.exponentialRampToValueAtTime(0.001, start + 0.12);
            
            gain2.gain.setValueAtTime(0.2, start);
            gain2.gain.exponentialRampToValueAtTime(0.001, start + 0.07);
            
            osc1.connect(gain1);
            gain1.connect(masterGain);
            osc2.connect(gain2);
            gain2.connect(masterGain);
            
            osc1.start(start);
            osc2.start(start);
            osc1.stop(start + 0.18);
            osc2.stop(start + 0.18);
            this.oscs.push(osc1, osc2);
          });
          break;
        }

        case "iPhone Classic Bell": {
          // Loud, fast mechanical telephone / alarm bell clanging
          const now = ctx.currentTime;
          for (let i = 0; i < 28; i++) {
            const strikeStart = now + i * 0.065;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(i % 2 === 0 ? 1000 : 1200, strikeStart);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.5, strikeStart);
            gain.gain.exponentialRampToValueAtTime(0.001, strikeStart + 0.14);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(strikeStart);
            osc.stop(strikeStart + 0.18);
            this.oscs.push(osc);
          }
          break;
        }

        case "iPhone Presto Style": {
          // Fast repeating double-tone electronic beep motif
          const now = ctx.currentTime;
          const pitches = [880, 1046.50, 1318.51, 1567.98];
          for (let cycle = 0; cycle < 3; cycle++) {
            const cycleStart = now + cycle * 0.45;
            pitches.forEach((f, idx) => {
              const start = cycleStart + idx * 0.07;
              const osc = ctx.createOscillator();
              const gain = ctx.createGain();
              osc.type = "triangle";
              osc.frequency.setValueAtTime(f, start);

              gain.gain.setValueAtTime(0, now);
              gain.gain.setValueAtTime(0.4, start);
              gain.gain.exponentialRampToValueAtTime(0.001, start + 0.1);

              osc.connect(gain);
              gain.connect(masterGain);
              osc.start(start);
              osc.stop(start + 0.12);
              this.oscs.push(osc);
            });
          }
          break;
        }

        case "iPhone Signal Style": {
          // Sweeping high-intensity alternating pitch sirens
          const now = ctx.currentTime;
          for (let i = 0; i < 6; i++) {
            const start = now + i * 0.28;
            const len = 0.25;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(i % 2 === 0 ? 880 : 1320, start);
            osc.frequency.exponentialRampToValueAtTime(i % 2 === 0 ? 440 : 880, start + len);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.42, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + len);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + len + 0.02);
            this.oscs.push(osc);
          }
          break;
        }

        case "Android Fresh Start Style": {
          // Warm gradual chord swells looping softly
          const now = ctx.currentTime;
          const freqs = [329.63, 392.00, 523.25, 659.25, 783.99]; // E4, G4, C5, E5, G5
          freqs.forEach((f, idx) => {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            // Sweep pitch slightly upward
            osc.frequency.setValueAtTime(f - 15, now + idx * 0.15);
            osc.frequency.exponentialRampToValueAtTime(f, now + idx * 0.15 + 0.8);

            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.3, now + idx * 0.15 + 0.3);
            gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.15 + 1.8);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(now + idx * 0.15);
            osc.stop(now + idx * 0.15 + 2.0);
            this.oscs.push(osc);
          });
          break;
        }

        case "Ascending Alarm": {
          // Starts whispering soft and rises sharply in volume and tone pitch
          const now = ctx.currentTime;
          const baseFreq = 180; // G3
          const segments = 12;
          for (let i = 0; i < segments; i++) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "triangle";
            
            const start = now + i * 0.16;
            const freq = baseFreq * Math.pow(1.15, i); // exponential pitch increase
            osc.frequency.setValueAtTime(freq, start);
            
            // Gain ramps up gradually throughout sequence
            const maxVol = 0.05 + (i / segments) * 0.8;
            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(maxVol, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 0.3);
            this.oscs.push(osc);
          }
          break;
        }

        case "Morning Birds": {
          // Natural sweet bird swoop sounds
          const now = ctx.currentTime;
          for (let chirp = 0; chirp < 4; chirp++) {
            const start = now + chirp * 0.5 + Math.random() * 0.1;
            const osc = ctx.createOscillator();
            const lfo = ctx.createOscillator();
            const lfoGain = ctx.createGain();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(2200, start);
            osc.frequency.exponentialRampToValueAtTime(3600, start + 0.1);
            osc.frequency.exponentialRampToValueAtTime(2400, start + 0.24);

            lfo.frequency.setValueAtTime(28, start);
            lfoGain.gain.setValueAtTime(160, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.linearRampToValueAtTime(0.35, start + 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

            lfo.connect(lfoGain);
            lfoGain.connect(osc.frequency);
            osc.connect(gain);
            gain.connect(masterGain);

            lfo.start(start);
            osc.start(start);
            lfo.stop(start + 0.28);
            osc.stop(start + 0.28);

            this.oscs.push(osc, lfo);
          }
          break;
        }

        case "Soft Piano": {
          const now = ctx.currentTime;
          const notes = [261.63, 329.63, 392.00, 493.88, 523.25]; // C4, E4, G4, B4, C5
          notes.forEach((f, i) => {
            const start = now + i * 0.28;
            const dur = 1.8;

            const osc1 = ctx.createOscillator();
            const osc2 = ctx.createOscillator();
            const gain = ctx.createGain();

            osc1.type = "sine";
            osc1.frequency.setValueAtTime(f, start);

            osc2.type = "triangle";
            osc2.frequency.setValueAtTime(f * 2, start); // pleasant octave harmonic

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.45, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + dur);

            osc1.connect(gain);
            osc2.connect(gain);
            gain.connect(masterGain);

            osc1.start(start);
            osc2.start(start);
            osc1.stop(start + dur + 0.1);
            osc2.stop(start + dur + 0.1);
            this.oscs.push(osc1, osc2);
          });
          break;
        }

        case "Gentle Chime": {
          // Acoustic bells structure decaying gracefully
          const now = ctx.currentTime;
          const chords = [587.33, 659.25, 783.99, 880.00, 987.77]; // D5, E5, G5, A5, B5
          chords.forEach((f, index) => {
            const start = now + index * 0.35;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(f, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.5, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 1.4);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 1.5);
            this.oscs.push(osc);
          });
          break;
        }

        case "Ocean Waves": {
          // Brownian low-frequency wave swells
          const now = ctx.currentTime;
          const bufferSize = ctx.sampleRate * 4;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let lastOut = 0;
          for (let i = 0; i < bufferSize; i++) {
            const white = Math.random() * 2 - 1;
            data[i] = (lastOut + 0.04 * white) / 1.04;
            lastOut = data[i];
            data[i] *= 3.5;
          }

          const noiseNode = ctx.createBufferSource();
          noiseNode.buffer = buffer;
          noiseNode.loop = true;

          const filter = ctx.createBiquadFilter();
          filter.type = "lowpass";
          filter.frequency.setValueAtTime(180, now);

          // Slowly swing biquad passband frequency
          filter.frequency.linearRampToValueAtTime(400, now + 2.0);
          filter.frequency.linearRampToValueAtTime(180, now + 4.0);

          const waveGain = ctx.createGain();
          waveGain.gain.setValueAtTime(0.06, now);
          waveGain.gain.linearRampToValueAtTime(0.55, now + 2.0);
          waveGain.gain.linearRampToValueAtTime(0.06, now + 4.0);

          noiseNode.connect(filter);
          filter.connect(waveGain);
          waveGain.connect(masterGain);

          noiseNode.start(now);
          this.currentSource = noiseNode;
          break;
        }

        case "Rain Ambience": {
          // Bandpass weather sound + randomized droplets snaps
          const now = ctx.currentTime;
          const bufferSize = ctx.sampleRate * 2;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          for (let i = 0; i < bufferSize; i++) {
            data[i] = Math.random() * 2 - 1;
          }

          const noise = ctx.createBufferSource();
          noise.buffer = buffer;
          noise.loop = true;

          const hpFilter = ctx.createBiquadFilter();
          hpFilter.type = "bandpass";
          hpFilter.frequency.setValueAtTime(900, now);
          hpFilter.Q.setValueAtTime(0.9, now);

          const rainGain = ctx.createGain();
          rainGain.gain.setValueAtTime(0.4, now);

          noise.connect(hpFilter);
          hpFilter.connect(rainGain);
          rainGain.connect(masterGain);

          noise.start(now);
          this.currentSource = noise;

          // Droplets
          for (let t = 0; t < 12; t++) {
            const dropStart = now + t * 0.2 + Math.random() * 0.08;
            const dropOsc = ctx.createOscillator();
            const dropGain = ctx.createGain();

            dropOsc.type = "sine";
            dropOsc.frequency.setValueAtTime(1800, dropStart);
            dropOsc.frequency.exponentialRampToValueAtTime(1200, dropStart + 0.015);

            dropGain.gain.setValueAtTime(0, now);
            dropGain.gain.setValueAtTime(0.12, dropStart);
            dropGain.gain.exponentialRampToValueAtTime(0.001, dropStart + 0.02);

            dropOsc.connect(dropGain);
            dropGain.connect(masterGain);
            dropOsc.start(dropStart);
            dropOsc.stop(dropStart + 0.03);
            this.oscs.push(dropOsc);
          }
          break;
        }

        case "Digital Alarm Clock": {
          // Nostalgic B5 square wave pulsed ringing calls
          const now = ctx.currentTime;
          for (let i = 0; i < 4; i++) {
            const bStart = now + i * 0.4;
            const len = 0.18;

            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "square";
            osc.frequency.setValueAtTime(987.77, bStart); // B5 note

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.5, bStart);
            gain.gain.exponentialRampToValueAtTime(0.001, bStart + len);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(bStart);
            osc.stop(bStart + len + 0.05);
            this.oscs.push(osc);
          }
          break;
        }

        case "Emergency Alert": {
          // Piercing rapid sirens dual tones
          const now = ctx.currentTime;
          const speed = 0.22;
          for (let i = 0; i < 8; i++) {
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            const start = now + i * speed;

            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(i % 2 === 0 ? 820 : 1050, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.55, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + speed - 0.02);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + speed);
            this.oscs.push(osc);
          }
          break;
        }

        case "Forest Morning": {
          // Low ambient forest backdrop with beautiful bird sweeps
          const now = ctx.currentTime;
          const bufferSize = ctx.sampleRate * 3;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let l = 0;
          for (let i = 0; i < bufferSize; i++) {
            const w = Math.random() * 2 - 1;
            data[i] = (l + 0.02 * w) / 1.02;
            l = data[i];
          }
          const breeze = ctx.createBufferSource();
          breeze.buffer = buffer;
          breeze.loop = true;
          const breezeFilter = ctx.createBiquadFilter();
          breezeFilter.type = "lowpass";
          breezeFilter.frequency.setValueAtTime(600, now);
          const breezeGain = ctx.createGain();
          breezeGain.gain.setValueAtTime(0.24, now);

          breeze.connect(breezeFilter);
          breezeFilter.connect(breezeGain);
          breezeGain.connect(masterGain);
          breeze.start(now);
          this.currentSource = breeze;

          // Organic high bird sounds
          [now + 0.2, now + 1.1, now + 1.8].forEach((t, index) => {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = "sine";
            o.frequency.setValueAtTime(1400 + index * 400, t);
            o.frequency.exponentialRampToValueAtTime(2600 - index * 200, t + 0.18);
            
            g.gain.setValueAtTime(0, now);
            g.gain.setValueAtTime(0.18, t);
            g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);

            o.connect(g);
            g.connect(masterGain);
            o.start(t);
            o.stop(t + 0.25);
            this.oscs.push(o);
          });
          break;
        }

        case "Wind Chimes": {
          // Sparkly harmonic metal tubes triggered randomly
          const now = ctx.currentTime;
          const chimePitches = [880, 987.77, 1174.66, 1318.51, 1567.98, 1760];
          chimePitches.forEach((freq, idx) => {
            const startStamp = now + idx * 0.35 + Math.random() * 0.15;
            const osc = ctx.createOscillator();
            const gainNode = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(freq, startStamp);

            gainNode.gain.setValueAtTime(0, now);
            gainNode.gain.setValueAtTime(0.4, startStamp);
            gainNode.gain.exponentialRampToValueAtTime(0.001, startStamp + 1.8);

            osc.connect(gainNode);
            gainNode.connect(masterGain);
            osc.start(startStamp);
            osc.stop(startStamp + 2.0);
            this.oscs.push(osc);
          });
          break;
        }

        case "Coffee Shop Ambience": {
          // Coffee brewing hiss & cup chime micro clinks
          const now = ctx.currentTime;
          const bufferSize = ctx.sampleRate * 2.5;
          const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
          const data = buffer.getChannelData(0);
          let l = 0;
          for (let i = 0; i < bufferSize; i++) {
            data[i] = (l + 0.08 * (Math.random() * 2 - 1)) / 1.08;
            l = data[i];
          }
          const hum = ctx.createBufferSource();
          hum.buffer = buffer;
          hum.loop = true;
          const humFilter = ctx.createBiquadFilter();
          humFilter.type = "bandpass";
          humFilter.frequency.setValueAtTime(220, now);
          humFilter.Q.setValueAtTime(1.2, now);
          const humGain = ctx.createGain();
          humGain.gain.setValueAtTime(0.3, now);

          hum.connect(humFilter);
          humFilter.connect(humGain);
          humGain.connect(masterGain);
          hum.start(now);
          this.currentSource = hum;

          // Tiny ceramic clicks
          for (let c = 0; c < 5; c++) {
            const cStart = now + c * 0.5 + Math.random() * 0.15;
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(2600 + Math.random() * 800, cStart);

            g.gain.setValueAtTime(0, now);
            g.gain.setValueAtTime(0.06, cStart);
            g.gain.exponentialRampToValueAtTime(0.001, cStart + 0.015);

            osc.connect(g);
            g.connect(masterGain);
            osc.start(cStart);
            osc.stop(cStart + 0.03);
            this.oscs.push(osc);
          }
          break;
        }

        case "Space Sci-Fi Alarm": {
          // Cyberpunk rapid frequency swoops
          const now = ctx.currentTime;
          for (let p = 0; p < 6; p++) {
            const start = now + p * 0.35;
            const len = 0.28;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(1200, start);
            osc.frequency.exponentialRampToValueAtTime(150, start + len);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.44, start);
            gain.gain.linearRampToValueAtTime(0.1, start + len - 0.04);
            gain.gain.exponentialRampToValueAtTime(0.001, start + len);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + len + 0.02);
            this.oscs.push(osc);
          }
          break;
        }

        case "Retro Arcade Alarm": {
          // Fast retro 8-bit run chime
          const now = ctx.currentTime;
          const frequencies = [261.63, 311.13, 392.00, 466.16, 523.25, 622.25, 783.99, 1046.50]; // quick arpeggio
          frequencies.forEach((f, idx) => {
            const noteStart = now + idx * 0.08;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "square";
            osc.frequency.setValueAtTime(f, noteStart);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.3, noteStart);
            gain.gain.exponentialRampToValueAtTime(0.001, noteStart + 0.12);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(noteStart);
            osc.stop(noteStart + 0.15);
            this.oscs.push(osc);
          });
          break;
        }

        case "Mechanical Clock Bell": {
          // Fast clapper ringing alternating frequencies
          const now = ctx.currentTime;
          const dur = 1.8;
          for (let step = 0; step < 36; step++) {
            const strikeStart = now + step * 0.055;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            // Alternate clanger dome rings
            osc.frequency.setValueAtTime(step % 2 === 0 ? 680 : 710, strikeStart);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.35, strikeStart);
            gain.gain.exponentialRampToValueAtTime(0.001, strikeStart + 0.12);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(strikeStart);
            osc.stop(strikeStart + 0.15);
            this.oscs.push(osc);
          }
          break;
        }

        case "Motivational Voice Alarm": {
          // Speaks loud motivating lines and plays a warm major chord
          const now = ctx.currentTime;
          triggerSpeech("Good morning! Time to start your day! You have goals to achieve today!");

          const harmonicFrequencies = [196.00, 246.94, 293.66, 392.00, 493.88]; // warm major chord G, B, D, G, B
          harmonicFrequencies.forEach((f, idx) => {
            const start = now + idx * 0.14;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(f, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.3, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 2.0);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 2.1);
            this.oscs.push(osc);
          });
          break;
        }

        case "School Bell": {
          // Super hyper metallic rapid bell alert
          const now = ctx.currentTime;
          const strikeLen = 2.0;
          for (let i = 0; i < 50; i++) {
            const t = now + i * 0.038;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            
            osc.type = "sawtooth";
            osc.frequency.setValueAtTime(1150, t);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.45, t);
            gain.gain.exponentialRampToValueAtTime(0.001, t + 0.075);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(t);
            osc.stop(t + 0.08);
            this.oscs.push(osc);
          }
          break;
        }

        case "Train Station Announcement": {
          // Train announcer chime e.g. ding-dong
          const now = ctx.currentTime;
          const chords = [554.37, 440]; // ding, dong
          chords.forEach((f, idx) => {
            const start = now + idx * 0.44;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(f, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.5, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 1.2);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 1.3);
            this.oscs.push(osc);
          });
          setTimeout(() => {
            triggerSpeech("Attention please, routine timeline check. Your Focus-flow session is currently scheduled.");
          }, 1100);
          break;
        }

        case "AI Assistant Voice": {
          // Futuristic companion voice chime and speech callout
          const now = ctx.currentTime;
          const frequencies = [880, 1318.51, 1760]; // digital clean triad
          frequencies.forEach((f, idx) => {
            const start = now + idx * 0.12;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();

            osc.type = "sine";
            osc.frequency.setValueAtTime(f, start);

            gain.gain.setValueAtTime(0, now);
            gain.gain.setValueAtTime(0.35, start);
            gain.gain.exponentialRampToValueAtTime(0.001, start + 0.65);

            osc.connect(gain);
            gain.connect(masterGain);
            osc.start(start);
            osc.stop(start + 0.75);
            this.oscs.push(osc);
          });
          setTimeout(() => {
            triggerSpeech("Hello. AuraPlan assistant online. Your scheduled routine is active.", true);
          }, 600);
          break;
        }

        default: {
          // Play fallback simple beeps
          const now = ctx.currentTime;
          const osc = ctx.createOscillator();
          const gainNode = ctx.createGain();
          osc.type = "sine";
          osc.frequency.setValueAtTime(800, now);
          gainNode.gain.setValueAtTime(0.5, now);
          gainNode.gain.exponentialRampToValueAtTime(0.001, now + 1.0);
          osc.connect(gainNode);
          gainNode.connect(masterGain);
          osc.start(now);
          osc.stop(now + 1.1);
          this.oscs.push(osc);
          break;
        }
      }

      if (loop && this.isPreviewPlaying) {
        this.timerId = setTimeout(playSequence, targetSound === "Ocean Waves" ? 4000 : targetSound === "Forest Morning" ? 3000 : 2500);
      }
    };

    playSequence();
  }
}

export const synth = new AudioSynthEngine();
