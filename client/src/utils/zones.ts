import { area, booleanPointInPolygon, point } from '@turf/turf';
import type { Feature, Polygon, MultiPolygon } from 'geojson';
import type { ZoneLocation } from '../types/navigation.types';

type ZoneGeometry = Polygon | MultiPolygon;

export interface ParsedZone {
    zone: ZoneLocation;
    feature: Feature<ZoneGeometry>;
    area: number; // m²
}

const cache = new Map<string, ParsedZone | null>();

/** Convierte el GeoJSON (string) de una zona en un Feature reutilizable. */
export const parseZone = (zone: ZoneLocation): ParsedZone | null => {
    const key = `${zone.id}:${zone.boundary}`;
    if (cache.has(key)) return cache.get(key)!;

    let parsed: ParsedZone | null = null;
    try {
        const geometry = typeof zone.boundary === 'string' ? JSON.parse(zone.boundary) : zone.boundary;
        if (geometry?.type === 'Polygon' || geometry?.type === 'MultiPolygon') {
            const feature: Feature<ZoneGeometry> = { type: 'Feature', properties: {}, geometry };
            parsed = { zone, feature, area: area(feature) };
        }
    } catch {
        parsed = null;
    }
    cache.set(key, parsed);
    return parsed;
};

/**
 * Zona más específica (menor área) que contiene el punto.
 * Ej.: si una rampa está dentro de un edificio, devuelve la rampa.
 */
export const findZoneAt = (
    zones: ZoneLocation[],
    lat: number,
    lng: number,
    filter?: (zone: ZoneLocation) => boolean
): ZoneLocation | null => {
    const userPoint = point([lng, lat]);
    let best: ParsedZone | null = null;

    for (const zone of zones) {
        if (filter && !filter(zone)) continue;
        const parsed = parseZone(zone);
        if (!parsed) continue;
        if (booleanPointInPolygon(userPoint, parsed.feature) && (!best || parsed.area < best.area)) {
            best = parsed;
        }
    }
    return best?.zone ?? null;
};

/** Anillos del polígono en formato Leaflet ([lat, lng]). */
export const zoneToLatLngs = (zone: ZoneLocation): [number, number][][] => {
    const parsed = parseZone(zone);
    if (!parsed) return [];
    const geometry = parsed.feature.geometry;
    const polygons = geometry.type === 'Polygon' ? [geometry.coordinates] : geometry.coordinates;
    return polygons.flatMap((rings) =>
        rings.map((ring) => ring.map(([lng, lat]) => [lat, lng] as [number, number]))
    );
};

export const ZONE_LABELS: Record<string, string> = {
    building: 'Edificio',
    ramp: 'Rampa',
    stairs: 'Escaleras',
    bathroom: 'Baño accesible',
    cafeteria: 'Cafetería',
    elevator: 'Ascensor',
    walkway: 'Sendero',
};
