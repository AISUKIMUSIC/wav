import React, { useState, useEffect, useCallback, useRef } from 'react';

interface KnobProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label?: string;
  size?: number;
  color?: string;
  step?: number;
  format?: (v: number) => string;
}

const Knob: React.FC<KnobProps> = ({ 
  value, 
  min, 
  max, 
  onChange, 
  label, 
  size = 60, 
  color = '#00e5ff',
  step = 0.01,
  format
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const startYRef = useRef<number>(0);
  const startValueRef = useRef<number>(0);
  const sensitivity = 150; // Pixels to move full range

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    setIsDragging(true);
    startYRef.current = e.clientY;
    startValueRef.current = value;
  };

  const handleTouchStart = (e: React.TouchEvent) => {
      // e.preventDefault(); 
      setIsDragging(true);
      startYRef.current = e.touches[0].clientY;
      startValueRef.current = value;
  }

  const handleMove = useCallback((clientY: number) => {
    const deltaY = startYRef.current - clientY;
    const range = max - min;
    const deltaValue = (deltaY / sensitivity) * range;
    
    let newValue = startValueRef.current + deltaValue;
    newValue = Math.max(min, Math.min(max, newValue));
    
    // Snap to step
    if(step) {
        newValue = Math.round(newValue / step) * step;
    }

    onChange(newValue);
  }, [max, min, onChange, sensitivity, step]);

  useEffect(() => {
    const onMouseMove = (e: MouseEvent) => {
      if (isDragging) handleMove(e.clientY);
    };
    const onMouseUp = () => setIsDragging(false);
    
    const onTouchMove = (e: TouchEvent) => {
        if (isDragging) handleMove(e.touches[0].clientY);
    }
    const onTouchEnd = () => setIsDragging(false);

    if (isDragging) {
      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
      window.addEventListener('touchmove', onTouchMove);
      window.addEventListener('touchend', onTouchEnd);
    }
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [isDragging, handleMove]);

  // SVG Calculation
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  // Arc logic: 270 degrees (leaving 90 degrees gap at bottom)
  const arcLength = circumference * 0.75;
  const rotationOffset = 135; // Start from bottom left
  
  const percentage = (value - min) / (max - min);
  const strokeDashoffset = arcLength - (percentage * arcLength);

  const displayValue = format ? format(value) : Math.round(value * 100) / 100;

  return (
    <div className="flex flex-col items-center justify-center gap-1">
      <div 
        className="relative cursor-ns-resize group"
        style={{ width: size, height: size }}
        onMouseDown={handleMouseDown}
        onTouchStart={handleTouchStart}
      >
        <svg width={size} height={size} className="transform rotate-90">
             {/* Background Track */}
            <circle
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke="#1f2937"
                strokeWidth={strokeWidth}
                strokeDasharray={`${arcLength} ${circumference}`}
                transform={`rotate(${rotationOffset} ${size/2} ${size/2})`}
                strokeLinecap="round"
            />
            {/* Active Value */}
            <circle
                className="knob-ring"
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="transparent"
                stroke={color}
                strokeWidth={strokeWidth}
                strokeDasharray={`${arcLength} ${circumference}`}
                strokeDashoffset={strokeDashoffset}
                transform={`rotate(${rotationOffset} ${size/2} ${size/2})`}
                strokeLinecap="round"
            />
        </svg>
        
        {/* Inner shadow/body of knob */}
        <div className="absolute inset-0 m-auto rounded-full bg-tech-800 shadow-[inset_0_2px_4px_rgba(0,0,0,0.6)]" style={{ width: size * 0.7, height: size * 0.7 }}>
             {/* Indicator Line */}
             <div 
                className="absolute w-1 h-1/2 bg-white top-0 left-1/2 -translate-x-1/2 origin-bottom rounded-full"
                style={{ 
                    height: '40%', 
                    transform: `translateX(-50%) rotate(${135 + (percentage * 270)}deg)` 
                }} 
             />
        </div>
      </div>
      
      <div className="text-center select-none">
        {label && <div className="text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-0.5">{label}</div>}
        <div className="text-xs font-mono text-cyan-200 bg-black/40 px-1 rounded border border-white/10">{displayValue}</div>
      </div>
    </div>
  );
};

export default Knob;