import { useState, useMemo, useEffect, useRef } from 'react';
import { LatLng } from 'leaflet';
import L from 'leaflet';
import * as turf from '@turf/turf';
import html2canvas from 'html2canvas';

import './App.css';
import type { Mode, ShapeData, SearchResult } from './types';

// Components
import { Toolbar } from './components/Toolbar';
import { DrawSettings } from './components/DrawSettings';
import { SearchPanel } from './components/SearchPanel';
import { FloatingActions } from './components/FloatingActions';
import { MapCanvas } from './components/MapCanvas';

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
  const [mode, setMode] = useState<Mode>('pan');
  const [color, setColor] = useState<string>('#3b82f6');
  const [lineWidth, setLineWidth] = useState<number>(100);
  const [lineType, setLineType] = useState<'straight' | 'curved'>('straight');
  const [smoothness, setSmoothness] = useState<number>(0.5);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // UseRef for stale closure fix in event handlers
  const shapesRef = useRef(shapes);
  useEffect(() => {
    shapesRef.current = shapes;
  }, [shapes]);

  // --- Logic ---

  // Inject dynamic cursor styles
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
      styleTag.innerHTML = '';
    }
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

  const activateTool = (newMode: Mode) => {
    setMode(newMode);
    setShowSaveMenu(false);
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

  const handleShapeContextMenu = (e: L.LeafletMouseEvent, shapeId: string) => {
    L.DomEvent.preventDefault(e as any);
    L.DomEvent.stopPropagation(e as any);

    const shapeToEdit = shapesRef.current.find(s => s.id === shapeId);
    if (!shapeToEdit) return;

    if (confirm('Edit this shape?')) {
      setColor(shapeToEdit.color);
      setLineWidth(shapeToEdit.width);
      setLineType(shapeToEdit.lineType);
      if (shapeToEdit.smoothness) setSmoothness(shapeToEdit.smoothness);

      const restoredPoints = shapeToEdit.originalPoints.map(p => new LatLng(p[1], p[0]));
      setCurrentPoints(restoredPoints);

      const newShapes = shapesRef.current.filter(s => s.id !== shapeId);
      pushToHistory(newShapes);

      setIsDrawing(true);
      setMode('draw');
      setIsSettingsOpen(true);
    }
  };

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
          pushToHistory(loadedShapes);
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
    e.target.value = '';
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

  return (
    <div className="relative w-screen h-screen overflow-hidden bg-gray-900 font-sans text-gray-100">
      <input type="file" ref={fileInputRef} onChange={handleFileChange} accept=".json" className="hidden" />

      <Toolbar
        isToolbarExpanded={isToolbarExpanded}
        setIsToolbarExpanded={setIsToolbarExpanded}
        mode={mode}
        activateTool={activateTool}
        showSearch={showSearch}
        setShowSearch={setShowSearch}
        undo={undo}
        redo={redo}
        history={history}
        currentPointsLength={currentPoints.length}
        redoStack={redoStack}
        handleLoadClick={handleLoadClick}
        showSaveMenu={showSaveMenu}
        setShowSaveMenu={setShowSaveMenu}
        handleSaveJSON={handleSaveJSON}
        handleSaveImage={handleSaveImage}
        handleClearAll={handleClearAll}
      />

      <SearchPanel
        showSearch={showSearch}
        setShowSearch={setShowSearch}
        searchQuery={searchQuery}
        setSearchQuery={setSearchQuery}
        suggestions={suggestions}
        handleSelectLocation={handleSelectLocation}
      />

      <DrawSettings
        color={color}
        setColor={setColor}
        lineWidth={lineWidth}
        setLineWidth={setLineWidth}
        lineType={lineType}
        setLineType={setLineType}
        smoothness={smoothness}
        setSmoothness={setSmoothness}
        isSettingsOpen={isSettingsOpen}
        setIsSettingsOpen={setIsSettingsOpen}
      />

      <FloatingActions
        isDrawing={isDrawing}
        currentPointsLength={currentPoints.length}
        undo={undo}
        redo={redo}
        redoStackLength={redoStack.length}
        handleFinishDrawing={handleFinishDrawing}
        handleCancelDrawing={handleCancelDrawing}
      />

      <MapCanvas
        center={[23.8103, 90.4125]}
        zoom={13}
        mode={mode}
        flyLocation={flyLocation}
        shapes={shapes}
        activeShapeGeoJSON={activeShapeGeoJSON}
        currentPoints={currentPoints}
        color={color}
        handleMapClick={handleMapClick}
        handleDeleteShape={handleDeleteShape}
        handleShapeContextMenu={handleShapeContextMenu}
        handlePointDrag={handlePointDrag}
      />
    </div>
  );
}

export default App;
