import React from 'react';
import { OscillatorParams, WaveShape } from '../types';
import Knob from './Knob';

interface OscillatorProps {
  id: number;
  params: OscillatorParams;
  onChange: (params: OscillatorParams) => void;
}

const Oscillator: React.FC<OscillatorProps> = ({ id, params, onChange }) => {
  const update = (key: keyof OscillatorParams, value: any) => {
    onChange({ ...params, [key]: value });
  };

  // Simple waveform visualization using SVG path
  const getWavePath = (shape: WaveShape) => {
    switch (shape) {
        case WaveShape.SINE: return "M0 25 Q 12 0, 25 25 T 50 25";
        case WaveShape.SQUARE: return "M0 40 L 0 10 L 25 10 L 25 40 L 50 40";
        case WaveShape.SAWTOOTH: return "M0 40 L 25 10 L 25 40 L 50 10";
        case WaveShape.TRIANGLE: return "M0 40 L 12 10 L 25 40 L 37 10 L 50 40";
        default: return "M0 25 L 50 25";
    }
  };

  return (
    <div className={`bg-tech-700 border ${params.enabled ? 'border-tech-500' : 'border-red-900/30'} rounded-lg p-3 relative overflow-hidden transition-colors`}>
      <div className="flex justify-between items-center mb-3 border-b border-tech-600 pb-2">
        <div className="flex items-center gap-2">
            <input 
                type="checkbox" 
                checked={params.enabled}
                onChange={(e) => update('enabled', e.target.checked)}
                className="w-4 h-4 accent-tech-accent cursor-pointer"
            />
            <span className={`font-bold tracking-widest ${params.enabled ? 'text-white' : 'text-gray-600'}`}>OSC {id}</span>
        </div>
        <select 
            value={params.shape} 
            onChange={(e) => update('shape', e.target.value)}
            className="bg-tech-900 text-xs text-tech-accent border border-tech-600 rounded px-2 py-1 outline-none uppercase"
            disabled={!params.enabled}
        >
            {Object.values(WaveShape).map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </div>

      <div className="flex gap-4 relative z-10">
        <div className="bg-tech-900 w-20 h-20 rounded border border-tech-600 flex items-center justify-center opacity-80">
            <svg width="50" height="50" className="stroke-tech-accent fill-none stroke-2">
                <path d={getWavePath(params.shape)} />
            </svg>
        </div>

        <div className="grid grid-cols-2 gap-x-2 gap-y-2 flex-1">
            <Knob 
                label="Octave" value={params.octave} min={-3} max={3} step={1}
                onChange={(v) => update('octave', v)} size={40} color={params.enabled ? '#00e5ff' : '#555'}
            />
            <Knob 
                label="Semi" value={params.semitone} min={-12} max={12} step={1}
                onChange={(v) => update('semitone', v)} size={40} color={params.enabled ? '#00e5ff' : '#555'}
            />
            <Knob 
                label="Detune" value={params.detune} min={-50} max={50} 
                onChange={(v) => update('detune', v)} size={40} color={params.enabled ? '#00e5ff' : '#555'}
            />
             <Knob 
                label="Level" value={params.level} min={0} max={1} 
                onChange={(v) => update('level', v)} size={40} color={params.enabled ? '#00e5ff' : '#555'}
            />
        </div>
      </div>
    </div>
  );
};

export default Oscillator;