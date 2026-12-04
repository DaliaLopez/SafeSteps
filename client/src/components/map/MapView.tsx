import type { CSSProperties, ReactNode } from 'react'
import { MapContainer, TileLayer } from 'react-leaflet'
import { UserLocationLayer, type FollowMode } from './UserLocationLayer'

interface MapViewProps {
  /** Centro inicial (el mapa luego se mueve según `followMode`). */
  center: [number, number]
  zoom?: number
  children?: ReactNode
  /** off: mapa fijo · once: centrar en el usuario al obtener su ubicación · follow: seguirlo */
  followMode?: FollowMode
  showUserLocation?: boolean
  /** Espacio (px) tapado por el encabezado y la barra inferior, para no esconder los controles. */
  topInset?: number
  bottomInset?: number
}

export const MapView = ({
  center,
  zoom = 17,
  children,
  followMode = 'once',
  showUserLocation = true,
  topInset = 0,
  bottomInset = 0,
}: MapViewProps) => {
  return (
    <MapContainer
      center={center}
      zoom={zoom}
      maxZoom={20}
      className="safesteps-map"
      style={{ height: '100%', width: '100%', '--map-top-inset': `${topInset}px`, '--map-bottom-inset': `${bottomInset}px` } as CSSProperties}
      zoomControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        maxNativeZoom={19}
        maxZoom={20}
      />

      {showUserLocation && <UserLocationLayer followMode={followMode} />}

      {children}
    </MapContainer>
  )
}
