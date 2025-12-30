import React from 'react';
import { Search, X } from 'lucide-react';
import type { SearchResult } from '../types';

interface SearchPanelProps {
    showSearch: boolean;
    setShowSearch: (show: boolean) => void;
    searchQuery: string;
    setSearchQuery: (q: string) => void;
    suggestions: SearchResult[];
    handleSelectLocation: (res: SearchResult) => void;
}

export const SearchPanel: React.FC<SearchPanelProps> = ({
    showSearch, setShowSearch,
    searchQuery, setSearchQuery,
    suggestions, handleSelectLocation
}) => {
    if (!showSearch) return null;

    return (
        <div className="absolute left-24 top-4 w-80 bg-gray-900/60 backdrop-blur-xl rounded-xl shadow-2xl p-4 z-[2000] border border-white/10 animate-in slide-in-from-left-2 fade-in">
            <div className="relative">
                <input
                    autoFocus
                    placeholder="Find a location..."
                    className="w-full pl-10 pr-4 py-2.5 bg-gray-800/80 rounded-lg text-gray-100 placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm border border-gray-700"
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                />
                <Search size={16} className="absolute left-3.5 top-3 text-gray-400" />
                <button onClick={() => setShowSearch(false)} className="absolute right-2 top-2 p-1 text-gray-400 hover:text-gray-200 hover:bg-gray-700 rounded-md transition-all">
                    <X size={14} />
                </button>
            </div>
            {suggestions.length > 0 && (
                <ul className="mt-3 bg-gray-800/90 rounded-lg border border-gray-700 overflow-hidden shadow-lg">
                    {suggestions.map(res => (
                        <li key={res.place_id} onClick={() => handleSelectLocation(res)} className="px-4 py-2.5 text-xs text-gray-300 hover:bg-gray-700 hover:text-white cursor-pointer border-b border-gray-700 last:border-none truncate transition-colors">
                            {res.display_name}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
};
