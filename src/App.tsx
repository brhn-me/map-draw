import { useState, useMemo, useEffect, useRef } from 'react';
import { MapContainer, TileLayer, useMapEvents, GeoJSON, Polyline, useMap, ZoomControl, Marker } from 'react-leaflet';
import L, { LatLng } from 'leaflet';
import * as turf from '@turf/turf';
import {
  Pencil, Eraser, Undo2, Redo2, Trash2,
  Search, X, Activity, MousePointer2, Settings2,
  Check, Save, FolderOpen, Download, Image as ImageIcon, FileJson
} from 'lucide-react';
import html2canvas from 'html2canvas';
import clsx from 'clsx';
import './App.css';

// --- Types ---
type ShapeData = {
  id: string;
  geoJSON: any;
  originalPoints: number[][]; // [lng, lat]
  color: string;
  lineType: 'straight' | 'curved';
  width: number;
  smoothness?: number;
};

type SearchResult = {
  place_id: number;
  lat: string;
  lon: string;
  display_name: string;
};

// --- Map Sub-components ---

function MapEvents({
  mode,
  onMapClick
}: {
  mode: 'draw' | 'erase' | 'pan';
  onMapClick: (latlng: LatLng) => void;
}) {
  useMapEvents({
    click(e) {
      if (mode === 'draw') {
        onMapClick(e.latlng);
      }
    },
  });
  return null;
}

function FlyToLocation({ location }: { location: LatLng | null }) {
  const map = useMap();
  useEffect(() => {
    if (location) {
      map.flyTo(location, 13);
    }
  }, [location, map]);
  return null;
}

function App() {
  // --- State ---
  const [shapes, setShapes] = useState<ShapeData[]>([]);
  const [history, setHistory] = useState<ShapeData[][]>([]);
  const [redoStack, setRedoStack] = useState<ShapeData[][]>([]);

  const [currentPoints, setCurrentPoints] = useState<LatLng[]>([]);
  const [isDrawing, setIsDrawing] = useState<boolean>(false);

  // UI State
  const [isToolbarExpanded, setIsToolbarExpanded] = useState(true);
  const [showSearch, setShowSearch] = useState(false);
  const [showSaveMenu, setShowSaveMenu] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(true);

  const [searchQuery, setSearchQuery] = useState('');
  const [suggestions, setSuggestions] = useState<SearchResult[]>([]);
  const [flyLocation, setFlyLocation] = useState<LatLng | null>(null);

  // Tool Configuration
  const [mode, setMode] = useState<'draw' | 'erase' | 'pan'>('pan');
  const [color, setColor] = useState<string>('#3b82f6');
  const [lineWidth, setLineWidth] = useState<number>(100);
  const [lineType, setLineType] = useState<'straight' | 'curved'>('straight');
  const [smoothness, setSmoothness] = useState<number>(0.5);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // --- Logic ---

  // Inject dynamic cursor styles for maximum override power
  useEffect(() => {
    const styleId = 'dynamic-cursor-styles';
    let styleTag = document.getElementById(styleId);
    if (!styleTag) {
      styleTag = document.createElement('style');
      styleTag.id = styleId;
      document.head.appendChild(styleTag);
    }

    if (mode === 'draw') {
      styleTag.innerHTML = `
        .leaflet-container, .leaflet-interactive, .leaflet-grab, .leaflet-marker-icon {
          cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23000000" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(1px 1px 0px white);"><path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z"/><path d="m15 5 4 4"/></svg>') 0 24, crosshair !important;
        }
      `;
    } else if (mode === 'erase') {
      styleTag.innerHTML = `
        .leaflet-container, .leaflet-interactive, .leaflet-grab, .leaflet-marker-icon {
          cursor: url('data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="%23ef4444" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="filter: drop-shadow(1px 1px 0px white);"><path d="m7 21-4.3-4.3c-1-1-1-2.5 0-3.4l9.6-9.6c1-1 2.5-1 3.4 0l5.6 5.6c1 1 1 2.5 0 3.4L13 21"/><path d="M22 21H7"/><path d="m5 11 9 9"/></svg>') 10 20, pointer !important;
        }
      `;
    } else {
      styleTag.innerHTML = ''; // Reset to default
    }

    return () => {
      // Cleanup if needed, though we reuse the tag
    };
  }, [mode]);

  // Search Debounce
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length > 2) {
        try {
          const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}`);
          const data = await res.json();
          setSuggestions(data.slice(0, 5));
        } catch (e) {
          console.error("Search error", e);
        }
      } else {
        setSuggestions([]);
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const handleSelectLocation = (result: SearchResult) => {
    setFlyLocation(new LatLng(parseFloat(result.lat), parseFloat(result.lon)));
    setSearchQuery('');
    setSuggestions([]);
    setShowSearch(false);
  };

  const pushToHistory = (newShapes: ShapeData[]) => {
    setHistory(prev => [...prev, shapes]);
    setRedoStack([]);
    setShapes(newShapes);
  };

  const undo = () => {
    // Smart Undo: Point vs Shape
    if (isDrawing && currentPoints.length > 0) {
      setCurrentPoints(prev => prev.slice(0, -1));
      return;
    }
    if (history.length === 0) return;
    const previous = history[history.length - 1];
    setRedoStack(prev => [...prev, shapes]);
    setShapes(previous);
    setHistory(prev => prev.slice(0, -1));
  };

  const redo = () => {
    if (redoStack.length === 0) return;
    const next = redoStack[redoStack.length - 1];
    setHistory(prev => [...prev, shapes]);
    setShapes(next);
    setRedoStack(prev => prev.slice(0, -1));
  };

  // Tool Switching
  const activateTool = (newMode: 'draw' | 'erase' | 'pan') => {
    setMode(newMode);
    setShowSaveMenu(false); // Close save menu if open
    if (newMode === 'draw') {
      setIsDrawing(true);
      setIsSettingsOpen(true);
      if (currentPoints.length === 0) setIsDrawing(true);
    } else {
      if (newMode === 'erase') {
        setIsDrawing(false);
        setCurrentPoints([]);
      }
    }
  };

  const handleFinishDrawing = () => {
    if (activeShapeGeoJSON) {
      const newShape: ShapeData = {
        id: crypto.randomUUID(),
        geoJSON: activeShapeGeoJSON,
        originalPoints: currentPoints.map(p => [p.lng, p.lat]),
        color,
        lineType,
        width: lineWidth,
        smoothness
      };
      pushToHistory([...shapes, newShape]);
    }
    setCurrentPoints([]);
  };

  const handleCancelDrawing = () => {
    setCurrentPoints([]);
    setIsDrawing(false);
    setMode('pan');
  };

  const handleClearAll = () => {
    if (confirm('Clear all drawings?')) {
      pushToHistory([]);
      setCurrentPoints([]);
      setIsDrawing(false);
      setMode('pan');
    }
  };

  const handleMapClick = (latlng: LatLng) => {
    if (mode === 'draw') {
      setCurrentPoints([...currentPoints, latlng]);
    }
  };

  const handleDeleteShape = (shapeId: string) => {
    if (mode === 'erase') {
      const newShapes = shapes.filter(s => s.id !== shapeId);
      pushToHistory(newShapes);
    }
  };

  // --- Save / Load Logic ---

  const handleSaveJSON = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(shapes));
    const downloadAnchorNode = document.createElement('a');
    downloadAnchorNode.setAttribute("href", dataStr);
    downloadAnchorNode.setAttribute("download", "map-draw-project.json");
    document.body.appendChild(downloadAnchorNode);
    downloadAnchorNode.click();
    downloadAnchorNode.remove();
    setShowSaveMenu(false);
  };

  const handleSaveImage = async () => {
    // Hide UI elements temporarily or select map container
    const mapElement = document.querySelector('.leaflet-container') as HTMLElement;
    if (!mapElement) return;

    try {
      const canvas = await html2canvas(mapElement, {
        useCORS: true,
        allowTaint: true,
        logging: false
      });
      const image = canvas.toDataURL("image/png");
      const link = document.createElement('a');
      link.download = "map-draw-export.png";
      link.href = image;
      link.click();
    } catch (e) {
      console.error("Image export failed", e);
      alert("Could not export image. Note: External map tiles may block export due to CORS depending on browser/network.");
    }
    setShowSaveMenu(false);
  };

  const handleLoadClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const loadedShapes = JSON.parse(event.target?.result as string);
        if (Array.isArray(loadedShapes)) {
          pushToHistory(loadedShapes); // Save current as history before load
          setMode('pan');
        } else {
          alert("Invalid file format.");
        }
      } catch (err) {
        console.error(err);
        alert("Failed to load file.");
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset
  };


  // Buffer Logic
  const activeShapeGeoJSON = useMemo(() => {
    if (currentPoints.length < 2) return null;
    try {
      const coordinates = currentPoints.map(p => [p.lng, p.lat]);
      const uniqueCoords = coordinates.filter((p, i, arr) => {
        if (i === 0) return true;
        const prev = arr[i - 1];
        return p[0] !== prev[0] || p[1] !== prev[1];
      });

      if (uniqueCoords.length < 2) return null;

      let line = turf.lineString(uniqueCoords);
      if (lineType === 'curved' && uniqueCoords.length >= 3) {
        line = turf.bezierSpline(line, { resolution: 10000, sharpness: smoothness });
      }
      return turf.buffer(line, lineWidth / 2, { units: 'meters' });
    } catch (e) { return null; }
  }, [currentPoints, lineWidth, lineType, smoothness]);

  // Point Drag Handler
  const handlePointDrag = (index: number, latlng: LatLng) => {
    const newPoints = [...currentPoints];
    newPoints[index] = latlng;
    setCurrentPoints(newPoints);
  };

  // Custom Icon for Draggable Points
  const pointIcon = useMemo(() => L.divIcon({
    className: 'bg-white border-2 border-blue-500 rounded-full w-3 h-3 shadow-sm hover:scale-125 transition-transform !w-3 !h-3 !ml-[-6px] !mt-[-6px]',
    iconSize: [12, 12],
    iconAnchor: [6, 6]
  }), []);

  const shapesRef = useRef(shapes);
  useEffect(() => {
    shapesRef.current = shapes;
  }, [shapes]);

  // Handle Right-click to Edit
  const handleShapeContextMenu = (e: L.LeafletMouseEvent, shapeId: string) => {
    L.DomEvent.preventDefault(e as any);
    L.DomEvent.stopPropagation(e as any);

    const shapeToEdit = shapesRef.current.find(s => s.id === shapeId);
    if (!shapeToEdit) return;

    if (confirm('Edit this shape?')) {
      // Restore settings
      setColor(shapeToEdit.color);
      setLineWidth(shapeToEdit.width);
      setLineType(shapeToEdit.lineType);
      if (shapeToEdit.smoothness) setSmoothness(shapeToEdit.smoothness);

      // Restore points
      const restoredPoints = shapeToEdit.originalPoints.map(p => new LatLng(p[1], p[0]));
      setCurrentPoints(restoredPoints);

      // Remove from finished shapes (so it moves back to being "active")
      const newShapes = shapesRef.current.filter(s => s.id !== shapeId);
      pushToHistory(newShapes); // Save state before edit

      // Enter draw mode
      setIsDrawing(true);
      setMode('draw');
      setIsSettingsOpen(true);
    }
  };

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-900 font-sans text-gray-100">

      {/* Hidden File Input */}
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />

      {/* ==================== LEFT TOOLBAR ==================== */}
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

        {/* TOOLS WRAPPER - Always rendered but hidden via CSS for smooth transition */}
        <div className={clsx(
          "flex flex-col gap-3 w-full px-2 items-center transition-all duration-500 ease-in-out w-full flex-1",
          isToolbarExpanded
            ? "opacity-100 translate-y-0 pt-6 delay-100" // Delayed fade in
            : "opacity-0 -translate-y-4 pt-0 pointer-events-none"
        )}>

          <div className="flex flex-col gap-3 w-full animate-in fade-in slide-in-from-top-5 duration-300">
            {/* Tool Buttons... */}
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
            <button onClick={undo} disabled={history.length === 0 && currentPoints.length === 0} className="p-3 w-full rounded-xl text-gray-400 hover:bg-gray-700 hover:text-white transition-all disabled:opacity-30 group relative flex justify-center items-center">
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

      {/* --- Rest of Search / Settings Panels --- */}
      {showSearch && (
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
      )}

      {mode === 'draw' && isSettingsOpen && (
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
      )}

      {/* Floating Action Pill */}
      {isDrawing && currentPoints.length > 0 && (
        <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-[2000] flex gap-2 animate-in slide-in-from-bottom-5 p-1 bg-gray-900/60 backdrop-blur-xl rounded-full shadow-2xl border border-white/10">
          <button onClick={undo} className="p-2 text-gray-400 hover:bg-gray-700 hover:text-white rounded-full transition-colors" title="Undo Point"><Undo2 size={18} /></button>
          <button onClick={redo} disabled={redoStack.length === 0} className="p-2 text-gray-400 hover:bg-gray-700 hover:text-white rounded-full transition-colors disabled:opacity-30" title="Redo"><Redo2 size={18} /></button>
          <div className="w-[1px] bg-gray-700 my-1 mx-1"></div>
          <button onClick={handleFinishDrawing} disabled={currentPoints.length < 2} className="bg-blue-600 hover:bg-blue-500 text-white px-5 py-2 rounded-full shadow-lg shadow-blue-500/20 text-sm font-semibold flex items-center gap-2 transition-all disabled:opacity-50"><Check size={16} /> Finish</button>
          <button onClick={handleCancelDrawing} className="text-gray-400 hover:bg-white/10 hover:text-white px-4 py-2 rounded-full text-sm font-medium transition-all">Cancel</button>
        </div>
      )}

      {/* Map */}
      <MapContainer
        center={[23.8103, 90.4125]}
        zoom={13}
        zoomControl={false}
        className={clsx(
          "absolute inset-0 w-full h-full z-[1]",
          mode === 'draw' && "cursor-pencil",
          mode === 'erase' && "cursor-eraser",
          mode === 'pan' && "!cursor-grab active:!cursor-grabbing"
        )}
      >
        <ZoomControl position="topright" />
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          crossOrigin="anonymous"
        />

        <MapEvents mode={mode} onMapClick={handleMapClick} />
        <FlyToLocation location={flyLocation} />

        {shapes.map((shape) => (
          <GeoJSON
            key={shape.id}
            data={shape.geoJSON}
            style={{ color: shape.color, weight: 1, fillColor: shape.color, fillOpacity: 0.5 }}
            onEachFeature={(feature, layer) => {
              layer.on('click', () => handleDeleteShape(shape.id));
              layer.on('contextmenu', (e) => handleShapeContextMenu(e, shape.id)); // Right-click to edit
              layer.on('mouseover', () => {
                if (mode === 'erase') {
                  // @ts-ignore
                  layer._path.style.cursor = 'crosshair';
                  // @ts-ignore
                  layer.setStyle({ fillOpacity: 0.8 });
                } else {
                  // @ts-ignore
                  layer._path.style.cursor = 'grab';
                }
              });
              layer.on('mouseout', () => {
                // @ts-ignore
                layer.setStyle({ fillOpacity: 0.5 });
              });
            }}
          />
        ))}

        {activeShapeGeoJSON && isDrawing && (
          <GeoJSON key={`active-${currentPoints.length}`} data={activeShapeGeoJSON} style={{ color: color, weight: 1, fillColor: color, fillOpacity: 0.5 }} />
        )}

        {currentPoints.length > 0 && isDrawing && (
          <>
            {currentPoints.length > 1 && (
              <Polyline positions={currentPoints} color="black" dashArray="5, 10" weight={1} opacity={0.3} />
            )}
            {currentPoints.map((pos, idx) => (
              <Marker
                key={`point-${idx}`}
                position={pos}
                icon={pointIcon}
                draggable={mode === 'draw'}
                eventHandlers={{
                  drag: (e) => handlePointDrag(idx, e.target.getLatLng()),
                  click: (e) => L.DomEvent.stopPropagation(e) // Prevent creating new point on click
                }}
              />
            ))}
          </>
        )}
      </MapContainer>
    </div>
  );
}

export default App;
