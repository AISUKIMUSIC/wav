import { SynthState, WaveShape, FilterType } from './types';

export const INITIAL_SYNTH_STATE: SynthState = {
  masterVolume: 0.6,
  bpm: 120,
  macros: [0, 0, 0, 0],
  osc1: {
    enabled: true,
    shape: WaveShape.SAWTOOTH,
    detune: 0,
    octave: 0,
    semitone: 0,
    level: 0.7,
    pan: 0,
  },
  osc2: {
    enabled: true,
    shape: WaveShape.SQUARE,
    detune: 5,
    octave: 1,
    semitone: 0,
    level: 0.5, 
    pan: 0,
  },
  subOsc: {
    enabled: true,
    level: 0.3,
    octave: -1
  },
  noise: {
    enabled: false,
    level: 0.2
  },
  filter: {
    enabled: true,
    type: FilterType.LOWPASS,
    cutoff: 800,
    resonance: 1.5,
    drive: 0.2
  },
  envelope: {
    attack: 0.05,
    decay: 0.2,
    sustain: 0.6,
    release: 0.5
  },
  filterEnvelope: {
    attack: 0.1,
    decay: 0.4,
    sustain: 0.0,
    release: 0.4
  },
  lfo1: {
    rate: 2,
    depth: 1,
    shape: WaveShape.TRIANGLE,
    sync: true
  },
  lfo2: {
    rate: 4,
    depth: 1,
    shape: WaveShape.SINE,
    sync: false
  },
  modMatrix: [
    { id: '1', enabled: true, source: 'LFO1', destination: 'FILTER_CUTOFF', amount: 0.4 },
    { id: '2', enabled: true, source: 'LFO2', destination: 'OSC1_LEVEL', amount: 0.5 },
    { id: '3', enabled: true, source: 'LFO2', destination: 'OSC2_LEVEL', amount: 0.5 },
    { id: '4', enabled: false, source: 'MODWHEEL', destination: 'FILTER_CUTOFF', amount: 0.2 },
  ],
  fx: {
    delay: { enabled: true, time: 0.375, feedback: 0.4, mix: 0.3 },
    reverb: { enabled: true, decay: 3.0, mix: 0.25 },
    distortion: { enabled: false, drive: 0.5, mix: 0.5 },
    chorus: { enabled: false, rate: 1.5, depth: 0.3, mix: 0.4 }
  }
};