/** Zona del campus tal como la devuelve GET /locations */
export interface ZoneLocation {
    id: string;
    name: string;
    type: string;
    description?: string | null;
    /** GeoJSON del polígono (string), coordenadas [lng, lat] */
    boundary: string;
    latitude: number;
    longitude: number;
}

/** Alerta activa tal como la devuelve GET /alerts/accessibility */
export interface ActiveAlert {
    id: string;
    location_id: string | null;
    report_id: string | null;
    description: string;
    latitude: number | null;
    longitude: number | null;
    created_at: string;
    location_name: string | null;
    location_fixed_type: string | null;
    problem_type: string;
    danger_level: 'low' | 'medium' | 'high' | string;
}

export interface NavigationSettings {
    alertDistance: number;
    alertType: 'Solo riesgo' | 'Todas';
    autoRepeat: boolean;
    vibrationActive: boolean;
    vibrationIntensity: 'Suave' | 'Media' | 'Fuerte';
}
