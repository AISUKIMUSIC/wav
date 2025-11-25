export enum WaveShape {
  SINE = 'sine',
  SQUARE = 'square',
  SAWTOOTH = 'sawtooth',
  TRIANGLE = 'triangle',
  CUSTOM = 'custom'
}

export enum FilterType {
  LOWPASS = 'lowpass',
  HIGHPASS = 'highpass',
  BANDPASS = 'bandpass',
  NOTCH = 'notch'
}

export interface ADSR {
  attack: number;
  decay: number;
  sustain: number;
  release: number;
}

export interface OscillatorParams {
  enabled: boolean;
  shape: WaveShape;
  detune: number;
  octave: number;
  semitone: number;
  level: number;
  pan: number;
}

export interface FilterParams {
  enabled: boolean;
  type: FilterType;
  cutoff: number;
  resonance: number;
  drive: number;
}

export interface LFOParams {
  rate: number;
  depth: number;
  shape: WaveShape;
  sync: boolean; // Sync to BPM (simulated)
}

export interface ModMatrixEntry {
  id: string;
  enabled: boolean;
  source: string;
  destination: string;
  amount: number; // -1 to 1
}

export interface FXParams {
  delay: { enabled: boolean; time: number; feedback: number; mix: number };
  reverb: { enabled: boolean; decay: number; mix: number };
  distortion: { enabled: boolean; drive: number; mix: number };
  chorus: { enabled: boolean; rate: number; depth: number; mix: number };
}

export interface SynthState {
  masterVolume: number;
  bpm: number;
  macros: number[]; // Array of 4 macro values (0-1)
  osc1: OscillatorParams;
  osc2: OscillatorParams;
  subOsc: { enabled: boolean; level: number; octave: number };
  noise: { enabled: boolean; level: number };
  filter: FilterParams;
  envelope: ADSR;
  filterEnvelope: ADSR;
  lfo1: LFOParams;
  lfo2: LFOParams;
  modMatrix: ModMatrixEntry[];
  fx: FXParams;
}

export const MOD_SOURCES = [
  { id: 'NONE', label: '---' },
  { id: 'LFO1', label: 'LFO 1' },
  { id: 'LFO2', label: 'LFO 2' },
  { id: 'ENV1', label: 'Env 1 (Amp)' },
  { id: 'ENV2', label: 'Env 2' },
  { id: 'VELOCITY', label: 'Velocity' },
  { id: 'MODWHEEL', label: 'Mod Wheel' },
  { id: 'MACRO1', label: 'Macro 1' },
  { id: 'MACRO2', label: 'Macro 2' },
];

export const MOD_DESTINATIONS = [
  { id: 'NONE', label: '---' },
  { id: 'OSC1_PITCH', label: 'Osc A Coarse' },
  { id: 'OSC1_FINE', label: 'Osc A Fine' },
  { id: 'OSC1_LEVEL', label: 'Osc A Level' },
  { id: 'OSC1_PAN', label: 'Osc A Pan' },
  { id: 'OSC2_PITCH', label: 'Osc B Coarse' },
  { id: 'OSC2_FINE', label: 'Osc B Fine' },
  { id: 'OSC2_LEVEL', label: 'Osc B Level' },
  { id: 'FILTER_CUTOFF', label: 'Filter Cutoff' },
  { id: 'FILTER_RES', label: 'Filter Res' },
  { id: 'MASTER_VOL', label: 'Master Vol' },
];
