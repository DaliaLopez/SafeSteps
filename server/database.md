# Database Schema

The following tables must be created in the DB before running the application.

# Users

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE EXTENSION IF NOT EXISTS postgis;

CREATE TABLE users (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    role TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE
);
```


## Users SQL Queries

### getUsers

```sql
SELECT * FROM users;
```

### getUserById

```sql
SELECT * FROM users WHERE id = $1;
```

### authenticateUser

```sql
SELECT * FROM users WHERE email = $1;
```

### createUser

```sql
INSERT INTO users (id, name, role, email)
VALUES ($1, $2, $3, $4)
RETURNING *;
```

### updateUser

```sql
UPDATE users SET name = $2 WHERE id = $1
RETURNING *;
```

### deleteUser

```sql
DELETE FROM users WHERE id = $1 RETURNING *;
```
# Accessibility Settings

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE accessibility_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,

    user_id UUID NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,

    -- AUDIO
    volume INTEGER DEFAULT 50,
    voice_speed TEXT DEFAULT 'Normal',
    auto_repeat BOOLEAN DEFAULT true,

    -- VIBRACIÓN
    vibration_active BOOLEAN DEFAULT true,
    vibration_intensity TEXT DEFAULT 'Media',

    -- NAVEGACIÓN
    alert_distance TEXT DEFAULT '5 metros',
    alert_type TEXT DEFAULT 'Solo riesgo',

    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
```

## Accessibility Settings SQL Queries

### getAccessibilitySettings

```sql
SELECT * 
FROM accessibility_settings
WHERE user_id = $1;
```

### createAccessibilitySettings

```sql
INSERT INTO accessibility_settings (user_id)
VALUES ($1)
RETURNING *;
```

### updateAccessibilitySettings

```sql
UPDATE accessibility_settings
SET
    volume = COALESCE($2, volume),
    voice_speed = COALESCE($3, voice_speed),
    auto_repeat = COALESCE($4, auto_repeat),

    vibration_active = COALESCE($5, vibration_active),
    vibration_intensity = COALESCE($6, vibration_intensity),

    alert_distance = COALESCE($7, alert_distance),
    alert_type = COALESCE($8, alert_type),

    updated_at = CURRENT_TIMESTAMP

WHERE user_id = $1

RETURNING *;
```

### deleteAccessibilitySettings

```sql
DELETE FROM accessibility_settings
WHERE user_id = $1
RETURNING *;
```

# Locations

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE locations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    name TEXT NOT NULL,
    boundary GEOGRAPHY(POLYGON, 4326) NOT NULL, /* polígono de la zona (edificio, rampa, baño...) */
    type TEXT NOT NULL, 
    description TEXT,
    is_deleted BOOLEAN NOT NULL DEFAULT false, /* borrado lógico */
    latitude DOUBLE PRECISION,  /* centroide, se calcula al crear */
    longitude DOUBLE PRECISION
);

CREATE INDEX IF NOT EXISTS locations_boundary_gix ON locations USING GIST (boundary);
```

> El frontend envía el polígono en **WKT** con coordenadas en orden `lng lat`
> y el anillo cerrado: `POLYGON((-76.5302 3.3414, -76.5300 3.3414, ..., -76.5302 3.3414))`.
## Locations SQL Queries

### getLocations
```sql
SELECT id, name, type, description,
    ST_AsGeoJSON(boundary::geometry) AS boundary,
    ST_Y(ST_Centroid(boundary::geometry)) AS latitude,
    ST_X(ST_Centroid(boundary::geometry)) AS longitude
FROM locations
WHERE is_deleted = false;
```

### createLocation
```sql
-- Se valida antes con ST_IsValid(ST_GeomFromText($2, 4326))
WITH g AS (SELECT ST_GeomFromText($2, 4326) AS geom)
INSERT INTO locations (name, boundary, type, description, latitude, longitude)
SELECT $1, geom::geography, $3, $4, ST_Y(ST_Centroid(geom)), ST_X(ST_Centroid(geom)) FROM g
RETURNING *;
```

### checkIfUserIsInside (zona más específica)
```sql
SELECT id, name, description, type
FROM locations 
WHERE is_deleted = false
AND ST_Intersects(boundary, ST_SetSRID(ST_MakePoint($1, $2), 4326)::geography)
ORDER BY ST_Area(boundary) ASC
LIMIT 1;
```

### deleteLocation (borrado lógico)
```sql
UPDATE locations SET is_deleted = true WHERE id = $1 AND is_deleted = false RETURNING *;
```


# Reports

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE reports (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    description TEXT NOT NULL,
    problem_type TEXT NOT NULL,
    danger_level TEXT NOT NULL,
    location GEOGRAPHY(POINT, 4326) NOT NULL,
    location_name TEXT,
    status TEXT DEFAULT 'Pendiente',
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```
## Reports SQL Queries

### getReports
```sql
SELECT * FROM reports;
```

### getReportsById
```sql
SELECT * FROM reports WHERE id=$1;
```

### getPendingReports
```sql
SELECT r.*, u.name as reporter_name 
FROM reports r
JOIN users u ON r.user_id = u.id
WHERE r.status = 'Pendiente'
ORDER BY r.created_at ASC;
```

### updateReport
```sql
UPDATE reports 
SET status = $1 
WHERE id = $2 
RETURNING *;
```

### promoteReportToAlert (al aprobar, dentro de una transacción)
```sql
INSERT INTO alerts (location_id, message, latitude, longitude, report_id)
SELECT
    (SELECT l.id FROM locations l
     WHERE l.is_deleted = false AND ST_Intersects(l.boundary, r.location)
     ORDER BY ST_Area(l.boundary) ASC LIMIT 1),
    r.description,
    ST_Y(r.location::geometry),
    ST_X(r.location::geometry),
    r.id
FROM reports r
WHERE r.id = $1
AND NOT EXISTS (SELECT 1 FROM alerts a WHERE a.report_id = r.id AND a.is_active = true);
```

### Resolver / rechazar un reporte apaga su alerta
```sql
UPDATE alerts SET is_active = false WHERE report_id = $1 AND is_active = true;
```

### createReport
```sql
INSERT INTO reports(user_id, description, problem_type, danger_level, location) 
VALUES ($1, $2, $3, $4, ST_SetSRID(ST_MakePoint($6, $5), 4326)::geography) 
RETURNING *;
```

### updateReportStatus
```sql
UPDATE reports SET status = $1 WHERE id = $2 RETURNING *;
```




# Alerts

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    location_id UUID REFERENCES locations(id),   -- opcional (ver migración 001)
    report_id UUID REFERENCES reports(id),       -- reporte que originó la alerta
    message TEXT NOT NULL,
    latitude DOUBLE PRECISION,                   -- punto exacto del obstáculo
    longitude DOUBLE PRECISION,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

> **Migraciones:** si la base ya existe, ejecuta en el SQL Editor de Supabase, en orden:
> `migrations/001_alerts_report_link.sql` y `migrations/002_enable_rls.sql` (ambas idempotentes).
> La 002 activa Row Level Security: sin ella, la clave pública (anon) permite modificar las tablas.
## Alerts SQL Queries

### createAlert
```sql
INSERT INTO alerts (location_id, message)
VALUES ($1, $2)
RETURNING *;
```

### getAlertByLocation
```sql
SELECT a.message, l.name as building_name
FROM alerts a
JOIN locations l ON a.location_id = l.id
WHERE a.location_id = $1
AND a.is_active = true -- CAMBIO
ORDER BY a.created_at DESC
LIMIT 1;
```

### getAlertsForAccessibility
```sql
SELECT l.name, a.message, l.type
FROM alerts a
JOIN locations l ON a.location_id = l.id
WHERE a.is_active = true --CAMBIO
ORDER BY l.name ASC;

-- NUEVO resolver alerta (cuando el problema ya no existe)
UPDATE alerts 
SET is_active = false
WHERE location_id = $1;
```



# Notifications

```sql
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE notifications (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    alert_id UUID NOT NULL REFERENCES alerts(id),
    delivered_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    notified BOOLEAN NOT NULL DEFAULT false
);
```
## Notifications SQL Queries

### createNotification
```sql
INSERT INTO notifications (user_id, alert_id)
VALUES ($1, $2)
RETURNING *;
```

### updateNotificationAtDelivered
```sql
UPDATE notifications 
SET delivered_at = CURRENT_TIMESTAMP, notified = true 
WHERE id = $1 
RETURNING *;
```

### getLastNotificationForUser
```sql
SELECT * FROM notifications WHERE user_id = $1 AND alert_id = $2 
AND created_at > NOW() - INTERVAL '3 minutes' ORDER BY created_at DESC 
LIMIT 1;
```

### getUserNotificationHistory
```sql
SELECT n.*, a.message 
FROM notifications n
JOIN alerts a ON n.alert_id = a.id
WHERE n.user_id = $1
ORDER BY n.created_at DESC;
```
