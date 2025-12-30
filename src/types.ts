export type Mode = 'draw' | 'erase' | 'pan';

export interface ShapeData {
    id: string;
    geoJSON: any;
    originalPoints: number[][]; // [lng, lat]
    color: string;
    lineType: 'straight' | 'curved';
    width: number;
    smoothness?: number;
}

export interface SearchResult {
    place_id: number;
    lat: string;
    lon: string;
    display_name: string;
}
