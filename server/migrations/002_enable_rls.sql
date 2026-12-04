-- 002: Activa Row Level Security (RLS) en las tablas públicas.
--
-- Por qué: la clave "anon" de Supabase viaja dentro del frontend (es pública
-- por diseño). Sin RLS, cualquiera con esa clave puede leer y MODIFICAR las
-- tablas directamente por la API REST de Supabase, sin pasar por el backend;
-- por ejemplo, cambiar su propio rol a 'admin' o borrar reportes.
--
-- Qué hace:
--  * Activa RLS en todas las tablas de la app.
--  * Solo permite LEER (para las actualizaciones en tiempo real) las tablas
--    alerts, locations y reports. users, notifications y
--    accessibility_settings quedan totalmente cerradas para el frontend.
--  * Quita los permisos de escritura a los roles anon y authenticated.
--
-- El backend NO se ve afectado: se conecta como propietario de las tablas
-- (pg) o con la service_role (Supabase), y ambos ignoran RLS.
--
-- Es idempotente: se puede ejecutar varias veces.

BEGIN;

ALTER TABLE users                  ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports                ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts                 ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations              ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications          ENABLE ROW LEVEL SECURITY;
ALTER TABLE accessibility_settings ENABLE ROW LEVEL SECURITY;

-- Lectura para Supabase Realtime (el frontend solo escucha cambios)
DROP POLICY IF EXISTS "realtime read alerts" ON alerts;
CREATE POLICY "realtime read alerts" ON alerts
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "realtime read locations" ON locations;
CREATE POLICY "realtime read locations" ON locations
    FOR SELECT TO anon, authenticated USING (true);

DROP POLICY IF EXISTS "realtime read reports" ON reports;
CREATE POLICY "realtime read reports" ON reports
    FOR SELECT TO anon, authenticated USING (true);

-- Sin escritura desde el frontend: todo pasa por el backend
REVOKE INSERT, UPDATE, DELETE, TRUNCATE
    ON users, reports, alerts, locations, notifications, accessibility_settings
    FROM anon, authenticated;

COMMIT;

-- Comprobación (debe mostrar rls = true en todas):
-- SELECT relname, relrowsecurity AS rls FROM pg_class
-- WHERE relname IN ('users','reports','alerts','locations','notifications','accessibility_settings');
