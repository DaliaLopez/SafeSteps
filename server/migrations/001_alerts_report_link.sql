-- 001: Enlaza cada alerta con su reporte y corrige datos heredados.
-- Es idempotente: se puede ejecutar varias veces sin efectos adicionales.

BEGIN;

-- 1) Una alerta ya no depende de que exista una zona: el obstáculo existe
--    aunque la zona se borre o aunque el reporte esté fuera de toda zona.
ALTER TABLE alerts ALTER COLUMN location_id DROP NOT NULL;

-- 2) Enlazar alertas antiguas con su reporte (misma descripción y mismo
--    punto, contemplando también coordenadas guardadas al revés).
UPDATE alerts a
SET report_id = r.id
FROM reports r
WHERE a.report_id IS NULL
  AND r.description = a.message
  AND a.latitude IS NOT NULL
  AND a.longitude IS NOT NULL
  AND (
        ST_DWithin(r.location, ST_SetSRID(ST_MakePoint(a.longitude, a.latitude), 4326)::geography, 5)
     OR ST_DWithin(r.location, ST_SetSRID(ST_MakePoint(a.latitude, a.longitude), 4326)::geography, 5)
  );

-- 3) Las coordenadas de la alerta se toman del reporte (fuente de verdad);
--    esto corrige alertas con latitud/longitud invertidas.
UPDATE alerts a
SET latitude = ST_Y(r.location::geometry),
    longitude = ST_X(r.location::geometry)
FROM reports r
WHERE a.report_id = r.id
  AND (a.latitude IS DISTINCT FROM ST_Y(r.location::geometry)
       OR a.longitude IS DISTINCT FROM ST_X(r.location::geometry));

-- 4) Apagar alertas cuyo reporte ya fue resuelto o rechazado.
UPDATE alerts a
SET is_active = false
FROM reports r
WHERE a.report_id = r.id
  AND a.is_active = true
  AND r.status IN ('Resuelto', 'Rechazado', 'Pendiente');

-- 5) Índices para las consultas más usadas.
CREATE INDEX IF NOT EXISTS alerts_report_id_idx ON alerts (report_id);
CREATE INDEX IF NOT EXISTS alerts_active_idx ON alerts (is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS locations_boundary_gix ON locations USING GIST (boundary);
CREATE INDEX IF NOT EXISTS reports_location_gix ON reports USING GIST (location);

COMMIT;
