import React from 'react';
import { FXParams } from '../types';
import Knob from './Knob';

interface FXRackProps {
    params: FXParams;
    onChange: (p: FXParams) => void;
}

const FXRack: React.FC<FXRackProps> = ({ params, onChange }) => {
    const update = (fxName: keyof FXParams, key: string, val: any) => {
        onChange({
            ...params,
            [fxName]: { ...params[fxName], [key]: val }
        });
    };

    return (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 h-full">
            {/* Delay */}
            <div className="bg-tech-700 border border-tech-600 rounded p-2 flex flex-col items-center">
                <div className="w-full flex justify-between items-center mb-2 border-b border-tech-600 pb-1">
                    <span className="font-bold text-xs text-tech-accent">DELAY</span>
                    <input type="checkbox" checked={params.delay.enabled} onChange={(e)=>update('delay', 'enabled', e.target.checked)} className="accent-tech-accent"/>
                </div>
                <div className="flex gap-2">
                    <Knob label="Time" value={params.delay.time} min={0.01} max={1} onChange={(v)=>update('delay', 'time', v)} size={40} color="#00e5ff" />
                    <Knob label="Fdbk" value={params.delay.feedback} min={0} max={0.9} onChange={(v)=>update('delay', 'feedback', v)} size={40} color="#00e5ff" />
                </div>
            </div>

            {/* Reverb */}
            <div className="bg-tech-700 border border-tech-600 rounded p-2 flex flex-col items-center">
                <div className="w-full flex justify-between items-center mb-2 border-b border-tech-600 pb-1">
                    <span className="font-bold text-xs text-tech-accent">REVERB</span>
                    <input type="checkbox" checked={params.reverb.enabled} onChange={(e)=>update('reverb', 'enabled', e.target.checked)} className="accent-tech-accent"/>
                </div>
                <div className="flex gap-2">
                     <Knob label="Decay" value={params.reverb.decay} min={0.1} max={5} onChange={(v)=>update('reverb', 'decay', v)} size={40} color="#00e5ff" />
                     <Knob label="Mix" value={params.reverb.mix} min={0} max={1} onChange={(v)=>update('reverb', 'mix', v)} size={40} color="#00e5ff" />
                </div>
            </div>
            
            {/* Distortion Placeholder */}
            <div className="bg-tech-700 border border-tech-600 rounded p-2 flex flex-col items-center opacity-70">
                <div className="w-full flex justify-between items-center mb-2 border-b border-tech-600 pb-1">
                    <span className="font-bold text-xs text-gray-400">DIST</span>
                    <input type="checkbox" checked={false} readOnly className="accent-tech-accent"/>
                </div>
                 <div className="flex gap-2 grayscale">
                     <Knob label="Drive" value={0.5} min={0} max={1} onChange={()=>{}} size={40} color="#555" />
                     <Knob label="Mix" value={0} min={0} max={1} onChange={()=>{}} size={40} color="#555" />
                </div>
            </div>

            {/* Chorus Placeholder */}
             <div className="bg-tech-700 border border-tech-600 rounded p-2 flex flex-col items-center opacity-70">
                <div className="w-full flex justify-between items-center mb-2 border-b border-tech-600 pb-1">
                    <span className="font-bold text-xs text-gray-400">CHORUS</span>
                    <input type="checkbox" checked={false} readOnly className="accent-tech-accent"/>
                </div>
                 <div className="flex gap-2 grayscale">
                     <Knob label="Rate" value={0.5} min={0} max={1} onChange={()=>{}} size={40} color="#555" />
                     <Knob label="Depth" value={0} min={0} max={1} onChange={()=>{}} size={40} color="#555" />
                </div>
            </div>
        </div>
    );
};

export default FXRack;
