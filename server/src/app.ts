import express from 'express';
import cors from 'cors';
import { NODE_ENV, PORT } from './config';
import { errorsMiddleware } from './middlewares/errorsMiddleware';

import { authRouter } from './features/auth/auth.router';
import { usersRouter } from './features/users/users.router';
import { locationsRouter } from './features/locations/locations.router';
import { reportsRouter } from './features/reports/reports.router';
import { alertsRouter } from './features/alerts/alerts.router';
import { notificationsRouter } from './features/notifications/notifications.router';
import { accessibilitySettingsRouter } from './modules/accessibility-settings/accessibility-settings.router';
import { authMiddleware } from './middlewares/authMiddleware';
import { ttsRouter } from './features/tts/tts.router';

const app = express();

app.use(express.json());
app.use(cors());

app.get('/', (_req, res) => {
  res.send('SafeSteps API is running!');
});

// Rutas públicas (login, registro y refresco de sesión)
app.use('/api/auth', authRouter);

// A partir de aquí todas las rutas requieren un token válido.
// Los permisos por rol se validan dentro de cada router.
app.use('/api/users', authMiddleware, usersRouter);
app.use('/api/locations', authMiddleware, locationsRouter);
app.use('/api/reports', authMiddleware, reportsRouter);
app.use('/api/alerts', authMiddleware, alertsRouter);
app.use('/api/accessibility-settings', authMiddleware, accessibilitySettingsRouter);
app.use('/api/notifications', authMiddleware, notificationsRouter);
app.use('/api/tts', authMiddleware, ttsRouter);

app.use(errorsMiddleware);

if (NODE_ENV !== 'production') {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
  });
}

export default app;
