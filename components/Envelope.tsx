import React from 'react';
import { ADSR } from '../types';
import Knob from './Knob';

interface EnvelopeProps {
  label: string;
  adsr: ADSR;
  onChange: (val: ADSR) => void;
  color?: string;
}

const Envelope: React.FC<EnvelopeProps> = ({ label, adsr, onChange, color = '#00e5ff' }) => {
  const update = (key: keyof ADSR, value: number) => {
    onChange({ ...adsr, [key]: value });
  };

  const w = 180;
  const h = 80;
  const totalDuration = 3; 
  
  const scaleX = (val: number) => Math.min((val / totalDuration) * w, w);
  const scaleY = (val: number) => h - (val * h);

  const xA = scaleX(adsr.attack);
  const xD = xA + scaleX(adsr.decay);
  const yS = scaleY(adsr.sustain);
  const xR = xD + scaleX(adsr.release);
  
  const pathData = `M0,${h} L${xA},0 L${xD},${yS} L${Math.min(xR, w)},${h}`;

  return (
    <div className="bg-tech-800 rounded-lg p-2 border border-tech-600 flex flex-col h-full">
      <div className="text-xs font-bold text-gray-400 mb-2 uppercase flex justify-between">
          <span>{label}</span>
      </div>
      
      <div className="bg-tech-900 h-24 rounded mb-2 border border-tech-700 relative overflow-hidden">
          <svg width="100%" height="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="none">
             <defs>
                <linearGradient id={`grad-${label}`} x1="0" x2="0" y1="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.5"/>
                    <stop offset="100%" stopColor={color} stopOpacity="0"/>
                </linearGradient>
             </defs>
             <path d={pathData} fill={`url(#grad-${label})`} stroke={color} strokeWidth="2" />
          </svg>
          
          <div className="absolute inset-0 pointer-events-none opacity-20">
              <div className="w-1/4 h-full border-r border-gray-500 absolute left-0 top-0"></div>
              <div className="w-1/4 h-full border-r border-gray-500 absolute left-1/4 top-0"></div>
              <div className="w-1/4 h-full border-r border-gray-500 absolute left-2/4 top-0"></div>
          </div>
      </div>

      <div className="flex justify-between gap-1 px-1">
        <Knob label="Atk" value={adsr.attack} min={0.001} max={2} onChange={(v) => update('attack', v)} size={36} color={color} />
        <Knob label="Dec" value={adsr.decay} min={0.001} max={2} onChange={(v) => update('decay', v)} size={36} color={color} />
        <Knob label="Sus" value={adsr.sustain} min={0} max={1} onChange={(v) => update('sustain', v)} size={36} color={color} />
        <Knob label="Rel" value={adsr.release} min={0.001} max={5} onChange={(v) => update('release', v)} size={36} color={color} />
      </div>
    </div>
  );
};

export default Envelope;
