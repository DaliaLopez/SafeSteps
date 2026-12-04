export interface LatLng {
  lat: number;
  lng: number;
}

/** ¿Se cruzan los segmentos p1-p2 y p3-p4? (sin contar extremos compartidos) */
const segmentsIntersect = (p1: LatLng, p2: LatLng, p3: LatLng, p4: LatLng) => {
  const cross = (a: LatLng, b: LatLng, c: LatLng) =>
    (b.lng - a.lng) * (c.lat - a.lat) - (b.lat - a.lat) * (c.lng - a.lng)
  const d1 = cross(p3, p4, p1)
  const d2 = cross(p3, p4, p2)
  const d3 = cross(p1, p2, p3)
  const d4 = cross(p1, p2, p4)
  return ((d1 > 0 && d2 < 0) || (d1 < 0 && d2 > 0)) && ((d3 > 0 && d4 < 0) || (d3 < 0 && d4 > 0))
}

/** Detecta polígonos cuyos bordes se cruzan (forma de "moño"), que PostGIS rechaza. */
export const isSelfIntersecting = (points: LatLng[]) => {
  const n = points.length
  if (n < 4) return false
  for (let i = 0; i < n; i++) {
    const a1 = points[i]
    const a2 = points[(i + 1) % n]
    for (let j = i + 1; j < n; j++) {
      // Saltar segmentos adyacentes (comparten un vértice)
      if (j === i || (j + 1) % n === i || (i + 1) % n === j) continue
      if (segmentsIntersect(a1, a2, points[j], points[(j + 1) % n])) return true
    }
  }
  return false
}
