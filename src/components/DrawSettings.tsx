import React from 'react';
import { Settings2, X } from 'lucide-react';
import clsx from 'clsx';

interface DrawSettingsProps {
    color: string;
    setColor: (c: string) => void;
    lineWidth: number;
    setLineWidth: (w: number) => void;
    lineType: 'straight' | 'curved';
    setLineType: (t: 'straight' | 'curved') => void;
    smoothness: number;
    setSmoothness: (s: number) => void;
    isSettingsOpen: boolean;
    setIsSettingsOpen: (open: boolean) => void;
}

export const DrawSettings: React.FC<DrawSettingsProps> = ({
    color, setColor,
    lineWidth, setLineWidth,
    lineType, setLineType,
    smoothness, setSmoothness,
    isSettingsOpen, setIsSettingsOpen
}) => {
    if (!isSettingsOpen) return null;

    return (
        <div className="absolute left-24 top-20 bg-gray-900/60 backdrop-blur-xl rounded-xl shadow-2xl z-[1999] border border-white/10 animate-in slide-in-from-left-5 fade-in min-w-[260px] overflow-hidden">
            <div className="flex items-center gap-2 p-4 border-b border-white/10 bg-gray-800/40">
                <Settings2 size={16} className="text-blue-400" />
                <span className="text-xs font-bold text-gray-200 uppercase tracking-wider flex-1">Draw Settings</span>
                <button onClick={() => setIsSettingsOpen(false)} className="text-gray-400 hover:text-white hover:bg-gray-700/50 p-1 rounded-lg transition-all">
                    <X size={14} />
                </button>
            </div>

            <div className="p-5 space-y-6">
                {/* Color */}
                <div>
                    <label className="text-xs font-medium text-gray-400 mb-3 block">Stroke Color</label>
                    <div className="flex flex-wrap gap-3">
                        {['#3b82f6', '#ef4444', '#10b981', '#f59e0b', '#000000', '#ffffff'].map(c => (
                            <button
                                key={c} onClick={() => setColor(c)}
                                className={clsx(
                                    "w-7 h-7 rounded-full border border-gray-600 shadow-sm transition-transform hover:scale-110 relative",
                                    color === c ? "ring-2 ring-offset-2 ring-offset-gray-900 ring-blue-500 scale-110" : "ring-0"
                                )}
                                style={{ backgroundColor: c }}
                            />
                        ))}
                        <label className="w-7 h-7 rounded-full border border-gray-600 overflow-hidden cursor-pointer hover:scale-110 transition-transform relative">
                            <input type="color" value={color} onChange={e => setColor(e.target.value)} className="opacity-0 absolute inset-0 w-full h-full cursor-pointer" />
                            <div className="w-full h-full" style={{ backgroundColor: color }}></div>
                        </label>
                    </div>
                </div>

                {/* Width */}
                <div>
                    <div className="flex justify-between mb-2">
                        <label className="text-xs font-medium text-gray-400">Width</label>
                        <span className="text-xs font-mono bg-gray-800 px-2 py-0.5 rounded text-blue-400 border border-gray-700">{lineWidth}m</span>
                    </div>
                    <input type="range" min="1" max="500" value={lineWidth} onChange={e => setLineWidth(Number(e.target.value))} className="w-full h-1.5 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-blue-500" />
                </div>

                {/* Type */}
                <div>
                    <label className="text-xs font-medium text-gray-300 mb-2 block">Line Style</label>
                    <div className="flex bg-gray-800/80 p-1 rounded-lg border border-gray-700">
                        <button onClick={() => setLineType('straight')} className={clsx("flex-1 py-1.5 text-xs font-medium rounded-md transition-all", lineType === 'straight' ? "bg-gray-600/80 text-white shadow-sm" : "text-gray-400 hover:text-gray-200")}>Straight</button>
                        <button onClick={() => setLineType('curved')} className={clsx("flex-1 py-1.5 text-xs font-medium rounded-md transition-all", lineType === 'curved' ? "bg-gray-600/80 text-white shadow-sm" : "text-gray-400 hover:text-gray-200")}>Curved</button>
                    </div>
                    {lineType === 'curved' && (
                        <div className="mt-3 animate-in fade-in slide-in-from-top-1">
                            <div className="flex justify-between mb-1">
                                <label className="text-[10px] text-gray-400 uppercase tracking-wider font-semibold">Smoothness</label>
                                <span className="text-[10px] text-gray-400">{smoothness}</span>
                            </div>
                            <input type="range" min="0" max="1" step="0.1" value={smoothness} onChange={e => setSmoothness(Number(e.target.value))} className="w-full h-1 bg-gray-700 rounded-lg appearance-none cursor-pointer accent-purple-500" />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
};
