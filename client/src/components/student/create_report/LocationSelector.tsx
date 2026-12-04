import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { useEffect, useState } from 'react';
import L from 'leaflet';
import { Crosshair } from 'lucide-react';
import { UserLocationLayer } from '../../map/UserLocationLayer';
import { useGeolocation } from '../../../hooks/useGeolocation';
import { CAMPUS_CENTER } from '../../../utils/campus';

const customIcon = new L.Icon({
    iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-red.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
});

/** Para marcar con "Usar mi ubicación" se exige una precisión razonable. */
const MAX_ACCURACY_FOR_REPORT_M = 30;

interface LocationSelectorProps {
    onSelect: (coords: { lat: number; lng: number }) => void;
    locationName: string;
    onLocationNameChange: (val: string) => void;
}

const ClickToSelect = ({ onPick }: { onPick: (lat: number, lng: number) => void }) => {
    useMapEvents({
        click(e) {
            onPick(e.latlng.lat, e.latlng.lng);
        },
    });
    return null;
};

const FlyTo = ({ target }: { target: [number, number] | null }) => {
    const map = useMap();
    useEffect(() => {
        if (target) map.flyTo(target, Math.max(map.getZoom(), 19), { duration: 0.5 });
    }, [target, map]);
    return null;
};

export const LocationSelector = ({ onSelect, locationName, onLocationNameChange }: LocationSelectorProps) => {
    const [pos, setPos] = useState<[number, number] | null>(null);
    const [flyTarget, setFlyTarget] = useState<[number, number] | null>(null);
    const { position } = useGeolocation();

    const pick = (lat: number, lng: number) => {
        setPos([lat, lng]);
        onSelect({ lat, lng });
    };

    const useMyLocation = () => {
        if (!position) return;
        pick(position.lat, position.lng);
        setFlyTarget([position.lat, position.lng]);
    };

    const canUseGps = !!position && position.accuracy <= MAX_ACCURACY_FOR_REPORT_M;

    return (
        <div className="rounded-3xl border border-line bg-white p-6 shadow-soft">
            <div className="flex items-center justify-between gap-2 mb-2">
                <h2 className="ml-1 text-base font-semibold text-ink">Ubicación</h2>
                <button
                    type="button"
                    onClick={useMyLocation}
                    disabled={!canUseGps}
                    className="flex items-center gap-1.5 rounded-xl bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-500 transition-all duration-200 hover:bg-brand-100 active:scale-95 disabled:opacity-40"
                >
                    <Crosshair size={14} aria-hidden="true" />
                    Usar mi ubicación
                </button>
            </div>
            <p className="mb-3 ml-1 text-xs text-muted">
                {!position
                    ? 'Buscando tu ubicación…'
                    : canUseGps
                        ? `Precisión GPS: ±${Math.round(position.accuracy)} m. También puedes tocar el mapa en el punto exacto.`
                        : `Señal GPS débil (±${Math.round(position.accuracy)} m). Toca el mapa en el punto exacto del problema.`}
            </p>
            <div className="relative mb-3 h-60 overflow-hidden rounded-2xl ring-1 ring-line md:h-80 lg:h-[clamp(14rem,calc(100dvh-24rem),26rem)]">
                <MapContainer center={CAMPUS_CENTER} zoom={18} maxZoom={20} className="h-full w-full">
                    <TileLayer
                        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                        maxNativeZoom={19}
                        maxZoom={20}
                    />
                    <UserLocationLayer followMode="once" />
                    <ClickToSelect onPick={pick} />
                    <FlyTo target={flyTarget} />
                    {pos && <Marker position={pos} icon={customIcon} />}
                </MapContainer>
            </div>
            <input
                type="text"
                placeholder="Referencia (opcional). Ej: Edificio A, piso 2"
                aria-label="Referencia del lugar"
                value={locationName}
                onChange={(e) => onLocationNameChange(e.target.value)}
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-sm text-ink placeholder:text-slate-400 outline-none transition-all duration-200 focus:border-brand-500 focus:bg-white focus:ring-4 focus:ring-brand-100"
            />
        </div>
    );
};
