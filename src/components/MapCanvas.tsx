import React, { useEffect, useMemo } from 'react';
import { MapContainer, TileLayer, useMapEvents, GeoJSON, Polyline, useMap, ZoomControl, Marker } from 'react-leaflet';
import L, { LatLng, type LatLngExpression } from 'leaflet';
import clsx from 'clsx';
import type { Mode, ShapeData } from '../types';

// Sub-components (internal to MapCanvas context)
function MapEvents({
    mode,
    onMapClick
}: {
    mode: Mode;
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

interface MapCanvasProps {
    center: LatLngExpression;
    zoom: number;
    mode: Mode;
    flyLocation: LatLng | null;
    shapes: ShapeData[];
    activeShapeGeoJSON: any;
    currentPoints: LatLng[];
    color: string;
    handleMapClick: (latlng: LatLng) => void;
    handleDeleteShape: (id: string) => void;
    handleShapeContextMenu: (e: L.LeafletMouseEvent, id: string) => void;
    handlePointDrag: (index: number, latlng: LatLng) => void;
}

export const MapCanvas: React.FC<MapCanvasProps> = ({
    center,
    zoom,
    mode,
    flyLocation,
    shapes,
    activeShapeGeoJSON,
    currentPoints,
    color,
    handleMapClick,
    handleDeleteShape,
    handleShapeContextMenu,
    handlePointDrag
}) => {

    // Custom Icon for Draggable Points
    const pointIcon = useMemo(() => L.divIcon({
        className: 'bg-white border-2 border-blue-500 rounded-full w-3 h-3 shadow-sm hover:scale-125 transition-transform !w-3 !h-3 !ml-[-6px] !mt-[-6px]',
        iconSize: [12, 12],
        iconAnchor: [6, 6]
    }), []);

    return (
        <MapContainer
            center={center}
            zoom={zoom}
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
                    onEachFeature={(_feature, layer) => {
                        layer.on('click', () => handleDeleteShape(shape.id));
                        layer.on('contextmenu', (e) => handleShapeContextMenu(e as L.LeafletMouseEvent, shape.id)); // Right-click to edit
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

            {activeShapeGeoJSON && mode === 'draw' && (
                <GeoJSON key={`active-${currentPoints.length}`} data={activeShapeGeoJSON} style={{ color: color, weight: 1, fillColor: color, fillOpacity: 0.5 }} />
            )}

            {currentPoints.length > 0 && mode === 'draw' && (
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
    );
};
