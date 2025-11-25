import React, { useState, useEffect, useCallback, useRef } from 'react';
import { INITIAL_SYNTH_STATE } from './constants';
import { SynthState, OscillatorParams, ADSR, FilterParams, ModMatrixEntry, FXParams } from './types';
import { audioEngine } from './services/AudioEngine';
import Oscillator from './components/Oscillator';
import Filter from './components/Filter';
import Envelope from './components/Envelope';
import Knob from './components/Knob';
import Visualizer from './components/Visualizer';
import ModMatrix from './components/ModMatrix';
import FXRack from './components/FXRack';

enum Tab {
  OSC = 'OSC',
  MATRIX = 'MATRIX',
  FX = 'FX',
  GLOBAL = 'GLOBAL'
}

const App: React.FC = () => {
  const [state, setState] = useState<SynthState>(INITIAL_SYNTH_STATE);
  const [activeTab, setActiveTab] = useState<Tab>(Tab.OSC);
  const [midiStatus, setMidiStatus] = useState<string>('MIDI Offline');
  const [midiActive, setMidiActive] = useState(false);
  const [audioInitialized, setAudioInitialized] = useState(false);
  
  // Refs for throttling MIDI UI updates
  const midiTimeoutRef = useRef<number | null>(null);

  const handleInit = () => {
      audioEngine.init(state);
      setAudioInitialized(true);
  };

  useEffect(() => {
    // Initial global listener to capture first interaction
    const initListener = () => {
        if (!audioInitialized) {
            handleInit();
        }
        window.removeEventListener('click', initListener);
        window.removeEventListener('keydown', initListener);
    };
    window.addEventListener('click', initListener);
    window.addEventListener('keydown', initListener);
    return () => {
        window.removeEventListener('click', initListener);
        window.removeEventListener('keydown', initListener);
    };
  }, [audioInitialized]);

  useEffect(() => {
    audioEngine.updateState(state);
  }, [state]);

  // Robust MIDI Setup
  useEffect(() => {
    if (!navigator.requestMIDIAccess) {
        setMidiStatus('WebMIDI Not Supported');
        return;
    }

    const onMIDIMessage = (message: any) => {
        const data = message.data; // Uint8Array
        const status = data[0];
        
        // Ignore System Realtime messages (Clock 0xF8, Start 0xFA, Continue 0xFB, Stop 0xFC, Active Sensing 0xFE, Reset 0xFF)
        if (status >= 0xF8) return;

        // Visual Feedback (Throttled)
        if (!midiTimeoutRef.current) {
            setMidiActive(true);
            midiTimeoutRef.current = window.setTimeout(() => {
                setMidiActive(false);
                midiTimeoutRef.current = null;
            }, 100);
        }

        const cmd = status & 0xf0; // Mask channel
        const note = data[1];
        const velocity = data.length > 2 ? data[2] : 0;

        // Note On (144/0x90)
        if (cmd === 144 && velocity > 0) {
            audioEngine.playNote(note, velocity / 127);
        } 
        // Note Off (128/0x80) or Note On with 0 velocity
        else if (cmd === 128 || (cmd === 144 && velocity === 0)) {
            audioEngine.stopNote(note);
        } 
        // Control Change (176/0xB0)
        else if (cmd === 176) {
            if (note === 1) { // Mod Wheel
                audioEngine.setMidiState('modWheel', velocity / 127);
            }
            else if (note === 7) { // Volume (CC 7)
                const vol = velocity / 127;
                setState(prev => ({ ...prev, masterVolume: vol }));
            }
            else if (note === 10) { // Pan (CC 10) - Maps to both Osc Pans for convenience
                const pan = (velocity / 127) * 2 - 1; // -1 to 1
                setState(prev => ({ 
                    ...prev, 
                    osc1: { ...prev.osc1, pan },
                    osc2: { ...prev.osc2, pan }
                }));
            }
            // Add custom mapping hooks here if needed
        } 
        // Pitch Bend (224/0xE0)
        else if (cmd === 224) {
             const val = (velocity << 7) | note;
             const norm = (val - 8192) / 8192; 
             audioEngine.setMidiState('pitchBend', norm);
        }
    };

    const onMIDIInit = (access: any) => {
        setMidiStatus('MIDI Ready');
        
        // Add listeners to existing inputs
        for (const input of access.inputs.values()) {
            input.onmidimessage = onMIDIMessage;
        }

        // Listen for hot-plugging
        access.onstatechange = (e: any) => {
            if (e.port.type === 'input') {
                if (e.port.state === 'connected') {
                    setMidiStatus(`MIDI Connected: ${e.port.name}`);
                    e.port.onmidimessage = onMIDIMessage;
                } else {
                    setMidiStatus('MIDI Disconnected');
                }
            }
        };
    };

    navigator.requestMIDIAccess({ sysex: false })
        .then(onMIDIInit)
        .catch((err) => {
            console.error("MIDI Access Failed:", err);
            setMidiStatus('MIDI Denied/Error');
        });
        
    return () => {
        if(midiTimeoutRef.current) clearTimeout(midiTimeoutRef.current);
    }
  }, []);

  // Keyboard Hooks
  useEffect(() => {
      const keyMap: {[key: string]: number} = {
          'a': 60, 'w': 61, 's': 62, 'e': 63, 'd': 64, 'f': 65, 't': 66, 'g': 67, 'y': 68, 'h': 69, 'u': 70, 'j': 71, 'k': 72,
          'z': 48, 'x': 50, 'c': 52, 'v': 53, 'b': 55, 'n': 57, 'm': 59
      };
      const handleKeyDown = (e: KeyboardEvent) => {
          if (e.repeat || e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
          const note = keyMap[e.key];
          if (note) audioEngine.playNote(note, 1);
      };
      const handleKeyUp = (e: KeyboardEvent) => {
          if (e.target instanceof HTMLInputElement || e.target instanceof HTMLSelectElement) return;
          const note = keyMap[e.key];
          if (note) audioEngine.stopNote(note);
      };
      window.addEventListener('keydown', handleKeyDown);
      window.addEventListener('keyup', handleKeyUp);
      return () => {
          window.removeEventListener('keydown', handleKeyDown);
          window.removeEventListener('keyup', handleKeyUp);
      };
  }, []);

  // Update Handlers (Memoized to prevent unnecessary re-renders)
  const updateOsc1 = useCallback((p: OscillatorParams) => setState(prev => ({ ...prev, osc1: p })), []);
  const updateOsc2 = useCallback((p: OscillatorParams) => setState(prev => ({ ...prev, osc2: p })), []);
  const updateFilter = useCallback((p: FilterParams) => setState(prev => ({ ...prev, filter: p })), []);
  const updateEnv = useCallback((p: ADSR) => setState(prev => ({ ...prev, envelope: p })), []);
  const updateFilterEnv = useCallback((p: ADSR) => setState(prev => ({ ...prev, filterEnvelope: p })), []);
  const updateMatrix = useCallback((m: ModMatrixEntry[]) => setState(prev => ({ ...prev, modMatrix: m })), []);
  const updateFX = useCallback((f: FXParams) => setState(prev => ({ ...prev, fx: f })), []);
  const updateMacro = useCallback((idx: number, val: number) => {
      setState(prev => {
          const newMacros = [...prev.macros];
          newMacros[idx] = val;
          return {...prev, macros: newMacros};
      });
  }, []);

  return (
    <div className="min-h-screen bg-tech-900 text-gray-200 p-2 md:p-4 font-sans select-none flex flex-col items-center relative">
      
      {/* Click to Start Overlay */}
      {!audioInitialized && (
        <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center backdrop-blur-sm" onClick={handleInit}>
            <div className="bg-tech-800 border-2 border-tech-accent p-8 rounded-xl shadow-[0_0_30px_rgba(0,229,255,0.3)] text-center cursor-pointer animate-pulse">
                <h1 className="text-4xl font-bold text-white mb-2">WAVETABLE-X</h1>
                <p className="text-tech-accent text-lg">CLICK ANYWHERE TO START AUDIO ENGINE</p>
                <p className="text-gray-500 text-sm mt-4">Enable MIDI & Audio Context</p>
            </div>
        </div>
      )}

      {/* Top Bar */}
      <div className="w-full max-w-6xl bg-tech-800 border-b border-tech-600 p-2 flex justify-between items-center rounded-t-lg shadow-xl mb-1">
        <div className="flex items-center gap-4">
            <h1 className="text-2xl font-bold tracking-tighter text-white italic">
                <span className="text-tech-accent">WAVETABLE</span>-X
            </h1>
            <div className="hidden md:flex gap-1">
                 {Object.values(Tab).map(tab => (
                     <button 
                        key={tab}
                        onClick={() => setActiveTab(tab)}
                        className={`px-4 py-1 text-sm font-bold rounded border ${activeTab === tab ? 'bg-tech-accent text-black border-tech-accent' : 'bg-tech-700 text-gray-400 border-tech-600 hover:text-white'}`}
                     >
                         {tab}
                     </button>
                 ))}
            </div>
        </div>
        <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 bg-black/40 px-3 py-1 rounded border border-white/10">
                <Knob 
                    value={state.masterVolume} min={0} max={1} 
                    onChange={(v) => setState(s => ({...s, masterVolume: v}))} 
                    size={32} label="MST"
                />
                <div className="w-24 h-8">
                     <Visualizer />
                </div>
            </div>
            <div className={`flex items-center gap-2 text-[10px] px-2 py-1 rounded font-mono border ${midiStatus.includes('Connected') || midiStatus.includes('Ready') ? 'bg-tech-accent/20 text-tech-accent border-tech-accent/30' : 'bg-red-900/20 text-red-400 border-red-900/30'}`}>
                {midiActive && <div className="w-2 h-2 rounded-full bg-white animate-ping mr-1"></div>}
                {midiStatus}
            </div>
        </div>
      </div>

      <div className="w-full max-w-6xl flex gap-1 mb-1 md:hidden overflow-x-auto">
             {Object.values(Tab).map(tab => (
                 <button 
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`flex-1 px-2 py-1 text-xs font-bold rounded border ${activeTab === tab ? 'bg-tech-accent text-black border-tech-accent' : 'bg-tech-700 text-gray-400 border-tech-600'}`}
                 >
                     {tab}
                 </button>
             ))}
      </div>

      {/* Main Content Area */}
      <div className="w-full max-w-6xl bg-tech-800/50 p-2 rounded-b-lg grid grid-cols-12 gap-2 h-[500px]">
        
        {/* Left Panel: Macros & LFOs (Fixed) */}
        <div className="col-span-12 md:col-span-3 flex flex-col gap-2">
            {/* Macros */}
            <div className="bg-tech-800 border border-tech-600 rounded p-2 grid grid-cols-2 gap-2">
                {state.macros.map((m, i) => (
                    <div key={i} className="flex flex-col items-center bg-tech-700/50 rounded p-1">
                        <Knob 
                            value={m} min={0} max={1} 
                            onChange={(v) => updateMacro(i, v)} 
                            size={45} label={`MACRO ${i+1}`} color="#00e5ff" 
                        />
                    </div>
                ))}
            </div>
            
            {/* LFO 1 */}
            <div className="bg-tech-800 border border-tech-600 rounded p-2 flex flex-col flex-1">
                <div className="text-[10px] font-bold text-gray-400 mb-2 uppercase">LFO 1</div>
                <div className="bg-tech-900 h-16 rounded mb-2 border border-tech-700 relative flex items-center justify-center overflow-hidden">
                     <svg width="100%" height="100%" preserveAspectRatio="none">
                         <path d="M0,32 L20,0 L40,64 L60,0 L80,64 L100,0" stroke="#00e5ff" fill="none" vectorEffect="non-scaling-stroke"/>
                     </svg>
                </div>
                <div className="grid grid-cols-2 gap-2 mt-auto">
                    <Knob label="Rate" value={state.lfo1.rate} min={0.1} max={20} onChange={(v) => setState(s => ({...s, lfo1: {...s.lfo1, rate: v}}))} size={40} format={v => `${v.toFixed(1)}Hz`} />
                    <Knob label="Depth" value={state.lfo1.depth} min={0} max={1} onChange={(v) => setState(s => ({...s, lfo1: {...s.lfo1, depth: v}}))} size={40} />
                </div>
            </div>
             {/* LFO 2 */}
            <div className="bg-tech-800 border border-tech-600 rounded p-2 flex flex-col flex-1">
                 <div className="text-[10px] font-bold text-gray-400 mb-2 uppercase">LFO 2</div>
                 <div className="grid grid-cols-2 gap-2 mt-auto">
                    <Knob label="Rate" value={state.lfo2.rate} min={0.1} max={20} onChange={(v) => setState(s => ({...s, lfo2: {...s.lfo2, rate: v}}))} size={40} format={v => `${v.toFixed(1)}Hz`} />
                    <Knob label="Depth" value={state.lfo2.depth} min={0} max={1} onChange={(v) => setState(s => ({...s, lfo2: {...s.lfo2, depth: v}}))} size={40} />
                </div>
            </div>
        </div>

        {/* Center Panel: Tabbed Content */}
        <div className="col-span-12 md:col-span-9 flex flex-col gap-2">
            
            {/* OSC TAB */}
            {activeTab === Tab.OSC && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2 h-full">
                     <div className="flex flex-col gap-2">
                        <Oscillator id={1} params={state.osc1} onChange={updateOsc1} />
                        <Oscillator id={2} params={state.osc2} onChange={updateOsc2} />
                        <div className="bg-tech-700 p-2 rounded border border-tech-600 flex items-center justify-between">
                             <span className="font-bold text-xs">SUB OSC</span>
                             <Knob label="Lev" value={state.subOsc.level} min={0} max={1} onChange={(v) => setState(s => ({...s, subOsc: {...s.subOsc, level: v}}))} size={30} />
                             <Knob label="Oct" value={state.subOsc.octave} min={-2} max={0} step={1} onChange={(v) => setState(s => ({...s, subOsc: {...s.subOsc, octave: v}}))} size={30} />
                        </div>
                     </div>
                     <div className="flex flex-col gap-2">
                        <div className="flex-1">
                            <Filter params={state.filter} onChange={updateFilter} />
                        </div>
                        <div className="h-1/2 flex gap-2">
                             <Envelope label="AMP ENV" adsr={state.envelope} onChange={updateEnv} />
                             <Envelope label="FILT ENV" adsr={state.filterEnvelope} onChange={updateFilterEnv} color="#ff9900" />
                        </div>
                     </div>
                </div>
            )}

            {/* MATRIX TAB */}
            {activeTab === Tab.MATRIX && (
                <div className="bg-tech-800 border border-tech-600 rounded p-4 h-full">
                    <h2 className="text-sm font-bold text-tech-accent mb-4">MODULATION MATRIX</h2>
                    <ModMatrix entries={state.modMatrix} onChange={updateMatrix} />
                </div>
            )}

            {/* FX TAB */}
            {activeTab === Tab.FX && (
                <div className="bg-tech-800 border border-tech-600 rounded p-4 h-full">
                    <FXRack params={state.fx} onChange={updateFX} />
                </div>
            )}
             {/* GLOBAL TAB placeholder */}
             {activeTab === Tab.GLOBAL && (
                 <div className="bg-tech-800 border border-tech-600 rounded p-4 h-full flex items-center justify-center text-gray-500">
                     GLOBAL SETTINGS
                 </div>
             )}
        </div>
      </div>
    </div>
  );
};

export default App;