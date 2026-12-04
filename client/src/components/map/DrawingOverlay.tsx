import { useEffect, useRef, useState } from 'react'
import L from 'leaflet'
import { useMap, useMapEvents, Polygon as LeafletPolygon, Polyline, CircleMarker } from 'react-leaflet'
import { isSelfIntersecting, type LatLng } from '../../utils/polygon'

export type { LatLng }

interface DrawingOverlayProps {
  onSave: (points: LatLng[]) => void
  onCancel: () => void
}

export const DrawingOverlay = ({ onSave, onCancel }: DrawingOverlayProps) => {
  const [points, setPoints] = useState<LatLng[]>([])
  const toolbarRef = useRef<HTMLDivElement>(null)
  const map = useMap()

  useMapEvents({
    click(e) {
      setPoints((prev) => [...prev, { lat: e.latlng.lat, lng: e.latlng.lng }])
    },
  })

  // Los clics en la barra de herramientas NO deben llegar al mapa. Antes,
  // pulsar "Deshacer" agregaba un punto en el botón y luego lo quitaba, así
  // que parecía no hacer nada.
  useEffect(() => {
    if (!toolbarRef.current) return
    L.DomEvent.disableClickPropagation(toolbarRef.current)
    L.DomEvent.disableScrollPropagation(toolbarRef.current)
  }, [])

  // Mientras se dibuja, el doble clic no debe hacer zoom (agregaría 2 puntos y movería el mapa)
  useEffect(() => {
    map.doubleClickZoom.disable()
    return () => {
      map.doubleClickZoom.enable()
    }
  }, [map])

  const crossing = isSelfIntersecting(points)

  const handleSave = () => {
    if (points.length >= 3 && !crossing) {
      onSave(points)
      setPoints([])
    }
  }

  const handleReset = () => {
    setPoints([])
    onCancel()
  }

  const color = crossing ? '#EF4444' : '#296BFF'

  return (
    <>
      {points.length >= 3 && (
        <LeafletPolygon
          positions={points}
          interactive={false}
          pathOptions={{
            color,
            fillColor: color,
            fillOpacity: 0.2,
            weight: 3,
          }}
        />
      )}

      {points.length === 2 && (
        <Polyline positions={points} interactive={false} pathOptions={{ color, weight: 3 }} />
      )}

      {points.map((point, index) => (
        <CircleMarker
          key={`${index}-${point.lat}-${point.lng}`}
          center={[point.lat, point.lng]}
          radius={6}
          pathOptions={{
            fillColor: color,
            color: 'white',
            weight: 2,
            fillOpacity: 1,
          }}
          eventHandlers={{
            click: (e) => {
              L.DomEvent.stopPropagation(e);
            },
          }}
        />
      ))}

      <div ref={toolbarRef} className="absolute top-4 left-1/2 -translate-x-1/2 z-1000 w-auto max-w-[90vw]">
        <div className="flex items-center gap-2 rounded-3xl border border-line bg-white/95 px-4 py-2.5 shadow-lift backdrop-blur animate-slide-down">

          <span className="text-xs font-semibold text-ink-soft whitespace-normal md:whitespace-nowrap md:text-sm">
            {points.length === 0
              ? 'Toca el mapa para marcar las esquinas de la zona, en orden, y luego "Cerrar zona".'
              : crossing
                ? 'Los bordes se cruzan: deshaz el último punto.'
                : `${points.length} punto${points.length > 1 ? 's' : ''}`}
          </span>

          {points.length > 0 && (
            <button
              type="button"
              onClick={() => setPoints((prev) => prev.slice(0, -1))}
              className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-ink-soft transition hover:bg-slate-200 active:scale-95 cursor-pointer animate-pop"
            >
              Deshacer
            </button>
          )}

          {points.length >= 3 && (
            <button
              type="button"
              onClick={handleSave}
              disabled={crossing}
              className="rounded-xl bg-emerald-500 px-4 py-1.5 text-xs font-bold text-white shadow-[0_8px_16px_-6px_rgb(16_185_129/0.5)] transition hover:bg-emerald-600 active:scale-95 cursor-pointer animate-pop disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Cerrar zona
            </button>
          )}

          {points.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-100 active:scale-95 cursor-pointer animate-pop"
            >
              Cancelar
            </button>
          )}
        </div>
      </div>
    </>
  )
}
