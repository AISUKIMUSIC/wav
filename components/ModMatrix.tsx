import React from 'react';
import { ModMatrixEntry, MOD_SOURCES, MOD_DESTINATIONS } from '../types';

interface ModMatrixProps {
  entries: ModMatrixEntry[];
  onChange: (entries: ModMatrixEntry[]) => void;
}

const ModMatrix: React.FC<ModMatrixProps> = ({ entries, onChange }) => {
  const updateEntry = (index: number, key: keyof ModMatrixEntry, value: any) => {
    const newEntries = [...entries];
    newEntries[index] = { ...newEntries[index], [key]: value };
    onChange(newEntries);
  };

  return (
    <div className="h-full overflow-y-auto pr-2 custom-scrollbar">
      <table className="w-full text-left border-collapse">
        <thead className="text-[10px] text-gray-500 uppercase sticky top-0 bg-tech-800 z-10">
          <tr>
            <th className="p-2 border-b border-tech-600">On</th>
            <th className="p-2 border-b border-tech-600">Source</th>
            <th className="p-2 border-b border-tech-600 w-32 text-center">Amount</th>
            <th className="p-2 border-b border-tech-600">Destination</th>
          </tr>
        </thead>
        <tbody>
          {entries.map((entry, idx) => (
            <tr key={entry.id} className="text-xs hover:bg-tech-700/50 transition-colors border-b border-tech-700/30">
              <td className="p-2">
                <input 
                  type="checkbox" 
                  checked={entry.enabled} 
                  onChange={(e) => updateEntry(idx, 'enabled', e.target.checked)}
                  className="accent-tech-accent"
                />
              </td>
              <td className="p-2">
                <select 
                  className="bg-tech-900 border border-tech-600 rounded px-1 py-0.5 outline-none text-tech-accent w-full"
                  value={entry.source}
                  onChange={(e) => updateEntry(idx, 'source', e.target.value)}
                >
                  {MOD_SOURCES.map(s => <option key={s.id} value={s.id}>{s.label}</option>)}
                </select>
              </td>
              <td className="p-2 flex items-center gap-2 justify-center">
                 <input 
                    type="range" min="-1" max="1" step="0.01"
                    value={entry.amount}
                    onChange={(e) => updateEntry(idx, 'amount', parseFloat(e.target.value))}
                    className="w-20 h-1 bg-tech-600 rounded-lg appearance-none cursor-pointer"
                 />
                 <span className="w-8 text-right font-mono text-tech-500">{Math.round(entry.amount * 100)}</span>
              </td>
              <td className="p-2">
                <select 
                  className="bg-tech-900 border border-tech-600 rounded px-1 py-0.5 outline-none text-white w-full"
                  value={entry.destination}
                  onChange={(e) => updateEntry(idx, 'destination', e.target.value)}
                >
                  {MOD_DESTINATIONS.map(d => <option key={d.id} value={d.id}>{d.label}</option>)}
                </select>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="mt-2 text-[10px] text-gray-500 text-center italic">
         Matrix Slots 1-4 (Fixed for Demo)
      </div>
    </div>
  );
};

export default ModMatrix;
