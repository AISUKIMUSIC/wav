import { SynthState, WaveShape, ADSR, ModMatrixEntry } from '../types';

const MASTER_GAIN_MAX = 0.5;

class Voice {
  ctx: AudioContext;
  dest: AudioNode;
  state: SynthState;
  
  // Audio Nodes
  osc1: OscillatorNode;
  osc2: OscillatorNode | null = null;
  subOsc: OscillatorNode | null = null;
  osc1Gain: GainNode;
  osc2Gain: GainNode;
  osc1Pan: StereoPannerNode;
  osc2Pan: StereoPannerNode;
  subGain: GainNode;
  noiseGain: GainNode;
  filter: BiquadFilterNode;
  ampGain: GainNode; 
  
  // Modulation Sources
  env1: ConstantSourceNode; // Amp Envelope Signal
  env2: ConstantSourceNode; // Filter Envelope Signal
  lfo1: OscillatorNode;
  lfo2: OscillatorNode;
  
  // Modulation Routing
  modGains: GainNode[] = [];
  
  note: number;
  velocity: number;
  modWheel: number;
  pitchBend: number;

  constructor(
    ctx: AudioContext, 
    dest: AudioNode, 
    note: number, 
    velocity: number, 
    state: SynthState,
    modWheel: number,
    pitchBend: number
  ) {
    this.ctx = ctx;
    this.dest = dest;
    this.state = state;
    this.note = note;
    this.velocity = velocity;
    this.modWheel = modWheel;
    this.pitchBend = pitchBend;

    const freq = this.midiToFreq(note);

    // --- Signal Generation ---

    // Envelopes (Using ConstantSource for routing capability)
    this.env1 = ctx.createConstantSource();
    this.env1.offset.value = 0;
    this.env1.start();
    
    this.env2 = ctx.createConstantSource();
    this.env2.offset.value = 0;
    this.env2.start();

    // LFOs
    this.lfo1 = ctx.createOscillator();
    this.lfo1.type = state.lfo1.shape as OscillatorType;
    this.lfo1.frequency.value = state.lfo1.rate;
    this.lfo1.start();

    this.lfo2 = ctx.createOscillator();
    this.lfo2.type = state.lfo2.shape as OscillatorType;
    this.lfo2.frequency.value = state.lfo2.rate;
    this.lfo2.start();

    // Amp Gain (VCA)
    this.ampGain = ctx.createGain();
    this.ampGain.gain.value = 0;
    this.ampGain.connect(dest);

    // Wire Env1 to Amp (Hardwired base connection)
    // We connect the Env1 signal to ampGain.gain
    // Velocity scales the envelope amount
    const ampScale = ctx.createGain();
    ampScale.gain.value = velocity; 
    this.env1.connect(ampScale);
    ampScale.connect(this.ampGain.gain);

    // Filter
    this.filter = ctx.createBiquadFilter();
    this.filter.type = state.filter.type;
    this.filter.Q.value = state.filter.resonance;
    this.filter.frequency.value = state.filter.cutoff;
    this.filter.connect(this.ampGain);

    // Oscillators
    this.osc1 = this.createOsc(state.osc1, freq);
    this.osc1Gain = ctx.createGain();
    this.osc1Gain.gain.value = state.osc1.level;
    this.osc1Pan = ctx.createStereoPanner();
    this.osc1Pan.pan.value = state.osc1.pan;
    
    this.osc1.connect(this.osc1Gain);
    this.osc1Gain.connect(this.osc1Pan);
    this.osc1Pan.connect(state.filter.enabled ? this.filter : this.ampGain);

    if (state.osc2.enabled) {
      this.osc2 = this.createOsc(state.osc2, freq);
      this.osc2Gain = ctx.createGain();
      this.osc2Gain.gain.value = state.osc2.level;
      this.osc2Pan = ctx.createStereoPanner();
      this.osc2Pan.pan.value = state.osc2.pan;

      this.osc2.connect(this.osc2Gain);
      this.osc2Gain.connect(this.osc2Pan);
      this.osc2Pan.connect(state.filter.enabled ? this.filter : this.ampGain);
    } else {
        this.osc2Gain = ctx.createGain(); // Dummy
        this.osc2Pan = ctx.createStereoPanner(); // Dummy
    }

    if (state.subOsc.enabled) {
        this.subOsc = ctx.createOscillator();
        this.subOsc.type = 'sine';
        this.subOsc.frequency.value = this.midiToFreq(note + (state.subOsc.octave * 12));
        this.subGain = ctx.createGain();
        this.subGain.gain.value = state.subOsc.level;
        this.subOsc.connect(this.subGain);
        this.subGain.connect(this.ampGain); // Sub typically bypasses filter for clean low end
        this.subOsc.start();
    } else {
        this.subGain = ctx.createGain();
    }
    
    this.noiseGain = ctx.createGain();

    // --- Modulation Routing ---
    this.applyModulation();

    // --- Envelopes Trigger ---
    this.triggerADSR(this.env1, state.envelope);
    this.triggerADSR(this.env2, state.filterEnvelope);
  }

  createOsc(params: any, freq: number) {
      const osc = this.ctx.createOscillator();
      osc.type = params.shape;
      
      const semitones = params.octave * 12 + params.semitone;
      const detune = params.detune;
      
      osc.frequency.value = freq;
      osc.detune.value = (semitones * 100) + detune + (this.pitchBend * 200); 
      osc.start();
      return osc;
  }

  updatePitchBend(val: number) {
      const bendCents = val * 200; 
      if(this.osc1) {
          const base1 = (this.state.osc1.octave * 12 + this.state.osc1.semitone) * 100 + this.state.osc1.detune;
          this.osc1.detune.setTargetAtTime(base1 + bendCents, this.ctx.currentTime, 0.05);
      }
      if(this.osc2) {
          const base2 = (this.state.osc2.octave * 12 + this.state.osc2.semitone) * 100 + this.state.osc2.detune;
          this.osc2.detune.setTargetAtTime(base2 + bendCents, this.ctx.currentTime, 0.05);
      }
  }

  applyModulation() {
      // Map String IDs to Nodes/Params
      const sources: Record<string, AudioNode | number> = {
          'LFO1': this.lfo1,
          'LFO2': this.lfo2,
          'ENV1': this.env1,
          'ENV2': this.env2,
          'VELOCITY': this.createConst(this.velocity),
          'MODWHEEL': this.createConst(this.modWheel),
          'MACRO1': this.createConst(this.state.macros[0]),
          'MACRO2': this.createConst(this.state.macros[1]),
      };

      const destinations: Record<string, AudioParam> = {
          'OSC1_PITCH': this.osc1.detune,
          'OSC1_FINE': this.osc1.detune,
          'OSC1_LEVEL': this.osc1Gain.gain,
          'OSC1_PAN': this.osc1Pan.pan,
          'OSC2_PITCH': this.osc2 ? this.osc2.detune : this.osc1.detune,
          'OSC2_FINE': this.osc2 ? this.osc2.detune : this.osc1.detune,
          'OSC2_LEVEL': this.osc2Gain.gain,
          'OSC2_PAN': this.osc2Pan.pan,
          'FILTER_CUTOFF': this.filter.frequency,
          'FILTER_RES': this.filter.Q,
          'MASTER_VOL': this.ampGain.gain, // Maps to voice VCA, effectively volume
      };

      this.state.modMatrix.forEach(entry => {
          if (!entry.enabled || entry.source === 'NONE' || entry.destination === 'NONE') return;

          const src = sources[entry.source];
          const dest = destinations[entry.destination];
          
          if (src && dest) {
              const gain = this.ctx.createGain();
              let amount = entry.amount;
              
              if (entry.destination.includes('PITCH')) amount *= 1200; // 12 semitones
              if (entry.destination.includes('FINE')) amount *= 100; // 1 semitone
              if (entry.destination.includes('CUTOFF')) amount *= 5000; // 5000Hz range
              if (entry.destination.includes('RES')) amount *= 10;
              
              gain.gain.value = amount;

              if (src instanceof AudioNode) {
                  src.connect(gain);
              } 
              
              gain.connect(dest);
              this.modGains.push(gain);
          }
      });
  }

  createConst(val: number) {
      const n = this.ctx.createConstantSource();
      n.offset.value = val;
      n.start();
      return n;
  }

  midiToFreq(note: number) {
    return 440 * Math.pow(2, (note - 69) / 12);
  }

  triggerADSR(node: ConstantSourceNode, adsr: ADSR) {
    const now = this.ctx.currentTime;
    node.offset.cancelScheduledValues(now);
    node.offset.setValueAtTime(0, now);
    node.offset.linearRampToValueAtTime(1, now + adsr.attack);
    node.offset.linearRampToValueAtTime(adsr.sustain, now + adsr.attack + adsr.decay);
  }

  triggerRelease(adsr: ADSR) {
    const now = this.ctx.currentTime;
    // Env1 release
    this.env1.offset.cancelScheduledValues(now);
    this.env1.offset.setValueAtTime(this.env1.offset.value, now);
    this.env1.offset.exponentialRampToValueAtTime(0.0001, now + adsr.release);
    
    // Env2 release
    this.env2.offset.cancelScheduledValues(now);
    this.env2.offset.setValueAtTime(this.env2.offset.value, now);
    this.env2.offset.linearRampToValueAtTime(0, now + adsr.release);

    // Stop nodes after release
    const stopTime = now + adsr.release + 0.1;
    this.osc1.stop(stopTime);
    if(this.osc2) this.osc2.stop(stopTime);
    if(this.subOsc) this.subOsc.stop(stopTime);
    
    this.lfo1.stop(stopTime);
    this.lfo2.stop(stopTime);
    this.env1.stop(stopTime);
    this.env2.stop(stopTime);
  }
}

export class AudioEngine {
  ctx: AudioContext | null = null;
  masterGain: GainNode | null = null;
  analyser: AnalyserNode | null = null;
  
  // FX Chain
  delayNode: DelayNode | null = null;
  delayFeedback: GainNode | null = null;
  delayWet: GainNode | null = null;
  
  reverbNode: ConvolverNode | null = null;
  reverbWet: GainNode | null = null;
  
  activeVoices: Map<number, Voice> = new Map();
  currentState: SynthState | null = null;
  
  modWheel = 0;
  pitchBend = 0;

  init(state: SynthState) {
    if (this.ctx) return;
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    this.ctx = new AudioContextClass();
    
    this.masterGain = this.ctx.createGain();
    this.analyser = this.ctx.createAnalyser();
    this.analyser.fftSize = 2048;

    // --- CRITICAL AUDIO GRAPH CONNECTION ---
    // Voices connect to MasterGain
    // MasterGain connects to Analyser
    // Analyser connects to Destination (Speakers)
    this.masterGain.connect(this.analyser);
    this.analyser.connect(this.ctx.destination);
    
    // Initialize FX
    this.setupFX();

    this.updateState(state);
  }

  setupFX() {
      if(!this.ctx || !this.masterGain || !this.analyser) return;

      // DELAY
      this.delayNode = this.ctx.createDelay(5.0);
      this.delayFeedback = this.ctx.createGain();
      this.delayWet = this.ctx.createGain();
      
      // Delay Routing (Send Style)
      // MasterGain -> DelayNode -> Feedback -> DelayNode
      // DelayNode -> DelayWet -> Analyser
      this.masterGain.connect(this.delayNode);
      this.delayNode.connect(this.delayFeedback);
      this.delayFeedback.connect(this.delayNode);
      this.delayNode.connect(this.delayWet);
      this.delayWet.connect(this.analyser);

      // REVERB
      this.reverbNode = this.ctx.createConvolver();
      this.reverbWet = this.ctx.createGain();
      this.generateImpulse();
      
      // Reverb Routing (Send Style)
      // MasterGain -> ReverbNode -> ReverbWet -> Analyser
      this.masterGain.connect(this.reverbNode);
      this.reverbNode.connect(this.reverbWet);
      this.reverbWet.connect(this.analyser);
  }
  
  generateImpulse() {
      if(!this.ctx || !this.reverbNode) return;
      const sampleRate = this.ctx.sampleRate;
      const len = sampleRate * 3;
      const buf = this.ctx.createBuffer(2, len, sampleRate);
      for(let c=0;c<2;c++) {
          const d = buf.getChannelData(c);
          for(let i=0;i<len;i++) d[i] = (Math.random()*2-1) * Math.pow(1-i/len, 3);
      }
      this.reverbNode.buffer = buf;
  }

  updateState(newState: SynthState) {
    this.currentState = newState;
    if (!this.ctx || !this.masterGain) return;

    this.masterGain.gain.setTargetAtTime(newState.masterVolume * MASTER_GAIN_MAX, this.ctx.currentTime, 0.05);
    
    // FX Updates
    if(this.delayNode && this.delayFeedback && this.delayWet) {
        this.delayNode.delayTime.value = newState.fx.delay.time;
        this.delayFeedback.gain.value = newState.fx.delay.feedback;
        this.delayWet.gain.value = newState.fx.delay.enabled ? newState.fx.delay.mix : 0;
    }
    
    if(this.reverbWet && this.reverbNode) {
         this.reverbWet.gain.value = newState.fx.reverb.enabled ? newState.fx.reverb.mix : 0;
         // Impulse regeneration is expensive, only do if decay changes significantly or simple IR scaling? 
         // For demo, we leave fixed IR.
    }
  }

  playNote(note: number, velocity: number) {
    // Attempt to resume if suspended (important for MIDI triggers)
    if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume().catch(e => console.warn('AudioContext resume failed', e));
    }

    if (!this.ctx || !this.currentState || !this.masterGain) return;
    
    if (this.activeVoices.has(note)) this.stopNote(note);

    const voice = new Voice(this.ctx, this.masterGain, note, velocity, this.currentState, this.modWheel, this.pitchBend);
    this.activeVoices.set(note, voice);
  }

  stopNote(note: number) {
    const voice = this.activeVoices.get(note);
    if (voice && this.currentState) {
      voice.triggerRelease(this.currentState.envelope);
      setTimeout(() => {
        if(this.activeVoices.get(note) === voice) this.activeVoices.delete(note);
      }, (this.currentState.envelope.release * 1000) + 200);
    }
  }

  setMidiState(type: 'modWheel' | 'pitchBend', value: number) {
      if(type === 'modWheel') this.modWheel = value;
      if(type === 'pitchBend') {
          this.pitchBend = value; // -1 to 1
          this.activeVoices.forEach(v => v.updatePitchBend(value));
      }
  }

  getAnalyser() { return this.analyser; }
}

export const audioEngine = new AudioEngine();