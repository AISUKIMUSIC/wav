import React from 'react';
import { FilterParams, FilterType } from '../types';
import Knob from './Knob';

interface FilterProps {
    params: FilterParams;
    onChange: (p: FilterParams) => void;
}

const Filter: React.FC<FilterProps> = ({ params, onChange }) => {
    const update = (key: keyof FilterParams, value: any) => {
        onChange({ ...params, [key]: value });
    };

    return (
        <div className="bg-tech-700 border border-tech-500 rounded-lg p-3 relative h-full flex flex-col">
            <div className="flex justify-between items-center mb-4 border-b border-tech-600 pb-2">
                <div className="flex items-center gap-2">
                     <input 
                        type="checkbox" 
                        checked={params.enabled}
                        onChange={(e) => update('enabled', e.target.checked)}
                        className="w-4 h-4 accent-tech-accent"
                    />
                    <span className="font-bold text-white tracking-widest">FILTER</span>
                </div>
                <select 
                    className="bg-tech-900 text-xs text-tech-accent border border-tech-600 rounded outline-none uppercase"
                    value={params.type}
                    onChange={(e) => update('type', e.target.value)}
                >
                    {Object.values(FilterType).map(t => <option key={t} value={t}>{t}</option>)}
                </select>
            </div>

            <div className="flex-1 flex items-center justify-around">
                <Knob 
                    label="Cutoff" 
                    value={params.cutoff} 
                    min={20} 
                    max={20000} 
                    step={10} // Logarithmic scale would be better but linear is easier for demo
                    onChange={(v) => update('cutoff', v)} 
                    size={80} 
                    color="#ff9900"
                    format={(v) => `${Math.round(v)} Hz`}
                />
                <div className="flex flex-col gap-4">
                     <Knob 
                        label="Res" 
                        value={params.resonance} 
                        min={0} 
                        max={20} 
                        onChange={(v) => update('resonance', v)} 
                        size={50} 
                        color="#ff9900"
                    />
                     <Knob 
                        label="Drive" 
                        value={params.drive} 
                        min={0} 
                        max={1} 
                        onChange={(v) => update('drive', v)} 
                        size={50} 
                        color="#ff9900"
                    />
                </div>
            </div>
            
            <div className="mt-2 text-center text-[10px] text-gray-500">
                LADDER 24dB
            </div>
        </div>
    );
};

export default Filter;