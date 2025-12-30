import React from 'react';
import {
    MousePointer2, Search, Pencil, Eraser, Undo2, Redo2,
    FolderOpen, Save, FileJson, Image as ImageIcon, Trash2
} from 'lucide-react';
import clsx from 'clsx';
import type { Mode, ShapeData } from '../types';

interface ToolbarProps {
    isToolbarExpanded: boolean;
    setIsToolbarExpanded: (expanded: boolean) => void;
    mode: Mode;
    activateTool: (mode: Mode) => void;
    showSearch: boolean;
    setShowSearch: (show: boolean) => void;
    undo: () => void;
    redo: () => void;
    history: ShapeData[][];
    currentPointsLength: number;
    redoStack: ShapeData[][];
    handleLoadClick: () => void;
    showSaveMenu: boolean;
    setShowSaveMenu: (show: boolean) => void;
    handleSaveJSON: () => void;
    handleSaveImage: () => void;
    handleClearAll: () => void;
}

export const Toolbar: React.FC<ToolbarProps> = ({
    isToolbarExpanded,
    setIsToolbarExpanded,
    mode,
    activateTool,
    showSearch,
    setShowSearch,
    undo,
    redo,
    history,
    currentPointsLength,
    redoStack,
    handleLoadClick,
    showSaveMenu,
    setShowSaveMenu,
    handleSaveJSON,
    handleSaveImage,
    handleClearAll,
}) => {
    return (
        <div className={clsx(
            "absolute left-4 top-4 z-[2000] flex flex-col items-center w-16 rounded-2xl transition-all duration-500 ease-in-out overflow-hidden border border-white/10 shadow-2xl",
            isToolbarExpanded
                ? "h-[calc(100vh-2rem)] bg-gray-900/60 backdrop-blur-xl py-4"
                : "h-[4.5rem] bg-transparent border-transparent shadow-none py-4"
        )}>

            {/* LOGO / TOGGLE */}
            <div
                onClick={() => setIsToolbarExpanded(!isToolbarExpanded)}
                className="p-2 bg-blue-600 rounded-lg shadow-lg shadow-blue-500/30 cursor-pointer hover:bg-blue-500 transition-colors flex-shrink-0 z-10 relative"
                title="Toggle Toolbar"
            >
                <img src="/logo.svg" alt="App Logo" className="w-6 h-6 invert" />
            </div>

            {/* TOOLS WRAPPER */}
            <div className={clsx(
                "flex flex-col gap-3 w-full px-2 items-center transition-all duration-500 ease-in-out w-full flex-1",
                isToolbarExpanded
                    ? "opacity-100 translate-y-0 pt-6 delay-100" // Delayed fade in
                    : "opacity-0 -translate-y-4 pt-0 pointer-events-none"
            )}>

                <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-top-5 duration-300">
                    {/* Tool Buttons */}
                    <button onClick={() => activateTool('pan')} className={clsx("p-3 w-full rounded-xl transition-all flex justify-center items-center group relative", mode === 'pan' ? "bg-white text-gray-900 shadow-md" : "text-gray-400 hover:bg-gray-700 hover:text-white")}>
                        <MousePointer2 size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Pan</span>
                    </button>

                    <button onClick={() => setShowSearch(!showSearch)} className={clsx("p-3 w-full rounded-xl transition-all flex justify-center items-center group relative", showSearch ? "bg-blue-500/20 text-blue-400" : "text-gray-400 hover:bg-gray-700 hover:text-white")}>
                        <Search size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Search</span>
                    </button>

                    <button onClick={() => activateTool('draw')} className={clsx("p-3 w-full rounded-xl transition-all flex justify-center items-center group relative", mode === 'draw' ? "bg-white text-gray-900 shadow-md" : "text-gray-400 hover:bg-gray-700 hover:text-white")}>
                        <Pencil size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Draw</span>
                    </button>

                    <button onClick={() => activateTool('erase')} className={clsx("p-3 w-full rounded-xl transition-all flex justify-center items-center group relative", mode === 'erase' ? "bg-red-500 text-white shadow-md shadow-red-900/40" : "text-gray-400 hover:bg-gray-700 hover:text-white")}>
                        <Eraser size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Erase</span>
                    </button>
                </div>

                <div className="w-8 h-[1px] bg-gray-700 my-2 flex-shrink-0"></div>

                {/* ACTIONS */}
                <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-bottom-5 duration-300">
                    <button onClick={undo} disabled={history.length === 0 && currentPointsLength === 0} className="p-3 w-full rounded-xl text-gray-400 hover:bg-gray-700 hover:text-white transition-all disabled:opacity-30 group relative flex justify-center items-center">
                        <Undo2 size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Undo</span>
                    </button>
                    <button onClick={redo} disabled={redoStack.length === 0} className="p-3 w-full rounded-xl text-gray-400 hover:bg-gray-700 hover:text-white transition-all disabled:opacity-30 group relative flex justify-center items-center">
                        <Redo2 size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Redo</span>
                    </button>
                </div>

                <div className="w-8 h-[1px] bg-gray-700 my-2 flex-shrink-0"></div>

                {/* FILE ACTIONS */}
                <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-bottom-5 duration-300 relative">

                    {/* Load */}
                    <button onClick={handleLoadClick} className="p-3 w-full rounded-xl text-gray-400 hover:bg-gray-700 hover:text-white transition-all relative group flex justify-center items-center">
                        <FolderOpen size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Load Project</span>
                    </button>

                    {/* Save */}
                    <button
                        onClick={() => setShowSaveMenu(!showSaveMenu)}
                        className={clsx("p-3 w-full rounded-xl transition-all relative group flex justify-center items-center", showSaveMenu ? "bg-blue-500/20 text-blue-400" : "text-gray-400 hover:bg-gray-700 hover:text-white")}
                    >
                        <Save size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Save / Export</span>
                    </button>

                    {/* Save Context Dropdown */}
                    {showSaveMenu && (
                        <div className="absolute left-16 bottom-0 w-48 bg-gray-900/90 backdrop-blur-xl border border-white/10 rounded-xl shadow-2xl overflow-hidden animate-in slide-in-from-left-2 fade-in z-[3000]">
                            <button onClick={handleSaveJSON} className="w-full text-left px-4 py-3 hover:bg-gray-700 flex items-center gap-3 text-sm text-gray-200 transition-colors">
                                <FileJson size={16} className="text-blue-400" /> Save as JSON
                            </button>
                            <div className="h-[1px] bg-white/10 w-full"></div>
                            <button onClick={handleSaveImage} className="w-full text-left px-4 py-3 hover:bg-gray-700 flex items-center gap-3 text-sm text-gray-200 transition-colors">
                                <ImageIcon size={16} className="text-purple-400" /> Export PNG
                            </button>
                        </div>
                    )}
                </div>

                {/* BOTTOM */}
                <div className="mt-auto w-full animate-in fade-in transition-opacity">
                    <button onClick={handleClearAll} className="p-3 w-full rounded-xl text-red-400 hover:bg-gray-700 hover:text-red-400 transition-all flex justify-center items-center group relative">
                        <Trash2 size={20} />
                        <span className="absolute left-14 bg-black text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity z-50 whitespace-nowrap">Clear Map</span>
                    </button>
                </div>
            </div>
        </div>
    );
};
