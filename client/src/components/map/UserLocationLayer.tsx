import { useEffect, useRef, useState } from 'react';
import { Circle, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { LocateFixed } from 'lucide-react';
import { useGeolocation } from '../../hooks/useGeolocation';

export type FollowMode = 'off' | 'once' | 'follow';

const userDotIcon = new L.DivIcon({
    className: 'safesteps-user-dot',
    iconSize: [24, 24],
    iconAnchor: [12, 12],
    html: `
    <div style="position:relative;width:24px;height:24px">
      <div class="safesteps-user-pulse"></div>
      <div style="position:absolute;top:4px;left:4px;width:16px;height:16px;background:#296BFF;border:2.5px solid white;border-radius:50%;box-shadow:0 2px 6px rgba(0,0,0,0.3);z-index:2"></div>
    </div>`,
});

/** Precisión máxima para centrar el mapa automáticamente en el usuario. */
const AUTO_CENTER_MAX_ACCURACY_M = 100;

interface UserLocationLayerProps {
    /** off: nunca mover el mapa · once: centrar en la primera posición · follow: seguir al usuario */
    followMode?: FollowMode;
    showLocateButton?: boolean;
}

/**
 * Debe usarse dentro de <MapContainer>. Dibuja el punto azul con su círculo
 * de precisión y mueve el mapa según `followMode`.
 */
export const UserLocationLayer = ({ followMode = 'once', showLocateButton = true }: UserLocationLayerProps) => {
    const map = useMap();
    const { position, status } = useGeolocation();
    const [following, setFollowing] = useState(followMode === 'follow');
    const centeredOnceRef = useRef(false);
    const buttonRef = useRef<HTMLButtonElement>(null);

    // Si el usuario arrastra el mapa, se deja de seguir hasta que pulse "Centrar en mí"
    useMapEvents({
        dragstart: () => setFollowing(false),
    });

    useEffect(() => {
        if (!position || position.accuracy > AUTO_CENTER_MAX_ACCURACY_M) return;
        const target: [number, number] = [position.lat, position.lng];

        if (followMode === 'follow' && following) {
            map.panTo(target, { animate: true });
        } else if (followMode === 'once' && !centeredOnceRef.current) {
            centeredOnceRef.current = true;
            map.setView(target, Math.max(map.getZoom(), 17));
        }
    }, [position, followMode, following, map]);

    // Los clics en el botón no deben llegar al mapa (si no, crean puntos/marcadores)
    useEffect(() => {
        if (!buttonRef.current) return;
        L.DomEvent.disableClickPropagation(buttonRef.current);
        L.DomEvent.disableScrollPropagation(buttonRef.current);
    }, []);

    const locateMe = () => {
        if (!position) return;
        setFollowing(followMode === 'follow');
        map.flyTo([position.lat, position.lng], Math.max(map.getZoom(), 18), { duration: 0.6 });
    };

    return (
        <>
            {position && (
                <>
                    <Circle
                        center={[position.lat, position.lng]}
                        radius={position.accuracy}
                        interactive={false}
                        pathOptions={{
                            color: '#296BFF',
                            weight: 1,
                            fillColor: '#296BFF',
                            fillOpacity: 0.12,
                        }}
                    />
                    <Marker position={[position.lat, position.lng]} icon={userDotIcon} zIndexOffset={1000}>
                        <Popup>
                            <div style={{ textAlign: 'center' }}>
                                <p style={{ fontWeight: 700, fontSize: 12, color: '#296BFF', margin: 0 }}>
                                    📍 Tu ubicación
                                </p>
                                <p style={{ fontSize: 11, color: '#6B7280', margin: 0 }}>
                                    Precisión: ±{Math.round(position.accuracy)} m
                                </p>
                            </div>
                        </Popup>
                    </Marker>
                </>
            )}

            {showLocateButton && (
                <button
                    ref={buttonRef}
                    type="button"
                    onClick={locateMe}
                    disabled={!position}
                    aria-label={position ? 'Centrar el mapa en mi ubicación' : `Ubicación no disponible (${status})`}
                    className="absolute right-3 top-1/2 -translate-y-1/2 z-1000 grid size-12 place-items-center rounded-2xl border border-line bg-white text-brand-500 shadow-lift transition-all duration-200 hover:scale-105 active:scale-95 disabled:opacity-40 cursor-pointer"
                >
                    <LocateFixed size={22} />
                </button>
            )}
        </>
    );
};
