import React from 'react';
import { Undo2, Redo2, Check } from 'lucide-react';

interface FloatingActionsProps {
    isDrawing: boolean;
    currentPointsLength: number;
    undo: () => void;
    redo: () => void;
    redoStackLength: number;
    handleFinishDrawing: () => void;
    handleCancelDrawing: () => void;
}

export const FloatingActions: React.FC<FloatingActionsProps> = ({
    isDrawing,
    currentPointsLength,
    undo,
    redo,
    redoStackLength,
    handleFinishDrawing,
    handleCancelDrawing
}) => {
    if (!isDrawing || currentPointsLength === 0) return null;

    return (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[2000] flex gap-2 animate-in slide-in-from-bottom-5 p-1 bg-gray-900/60 backdrop-blur-xl rounded-full shadow-2xl border border-white/10">
            <button onClick={undo} className="p-2 text-gray-400 hover:bg-gray-700 hover:text-white rounded-full transition-colors" title="Undo Point"><Undo2 size={18} /></button>
            <button onClick={redo} disabled={redoStackLength === 0} className="p-2 text-gray-400 hover:bg-gray-700 hover:text-white rounded-full transition-colors disabled:opacity-30" title="Redo"><Redo2 size={18} /></button>
            <div className="w-[1px] bg-gray-700 my-1 mx-1"></div>
            <button onClick={handleFinishDrawing} disabled={currentPointsLength < 2} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-full shadow-lg shadow-blue-500/20 text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-50"><Check size={16} /> Finish</button>
            <button onClick={handleCancelDrawing} className="text-gray-400 hover:bg-white/10 hover:text-white px-4 py-2 rounded-full text-sm font-medium transition-all">Cancel</button>
        </div>
    );
};
