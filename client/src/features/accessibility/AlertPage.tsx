import { useEffect, useMemo, useRef } from 'react';
import { AlertTriangle, Info, ShieldAlert, ShieldCheck } from 'lucide-react';
import NavbarAlert from '../../components/accessibility/alert/NavbarAlert';
import { useActiveAlerts } from '../../hooks/useActiveAlerts';
import { useGeolocation } from '../../hooks/useGeolocation';
import { distanceMeters } from '../../utils/geo';
import { alertDetailMessage, alertMessage, LEVEL_LABEL, problemLabel } from '../../utils/alertMessages';
import { speak } from '../../services/speech';
import { cn } from '../../utils/cn';

const LEVEL_STYLES: Record<string, { bg: string; iconBg: string; Icon: typeof Info }> = {
  high: { bg: 'from-red-500 to-red-700', iconBg: 'bg-red-800/40', Icon: ShieldAlert },
  medium: { bg: 'from-orange-400 to-orange-600', iconBg: 'bg-orange-800/30', Icon: AlertTriangle },
  low: { bg: 'from-amber-400 to-amber-600', iconBg: 'bg-amber-800/30', Icon: Info },
};

/** Alerta más cercana al usuario, con la distancia real calculada por GPS. */
export default function AlertPage() {
  const { alerts, loading } = useActiveAlerts();
  const { position } = useGeolocation();
  const announcedRef = useRef<string | null>(null);

  const nearest = useMemo(() => {
    const withCoords = alerts.filter((a) => a.latitude !== null && a.longitude !== null);
    if (!position) return withCoords[0] ? { alert: withCoords[0], distance: null as number | null } : null;
    return withCoords
      .map((alert) => ({
        alert,
        distance: distanceMeters(position, { lat: Number(alert.latitude), lng: Number(alert.longitude) }) as number | null,
      }))
      .sort((a, b) => (a.distance ?? 0) - (b.distance ?? 0))[0] ?? null;
  }, [alerts, position]);

  // Anunciar una vez cuando se identifica la alerta más cercana
  useEffect(() => {
    if (!nearest || announcedRef.current === nearest.alert.id) return;
    announcedRef.current = nearest.alert.id;
    speak(
      nearest.distance !== null ? alertMessage(nearest.alert, nearest.distance) : alertDetailMessage(nearest.alert, null),
      { priority: 'alert' }
    );
  }, [nearest]);

  const repeatCurrentAlert = () => {
    speak(nearest ? alertDetailMessage(nearest.alert, nearest.distance) : 'No hay alertas cercanas.');
  };

  if (loading) {
    return (
      <div className="flex h-dvh items-center justify-center bg-surface" role="status">
        <div className="size-12 rounded-full border-4 border-brand-500 border-t-transparent animate-spin" aria-hidden="true" />
        <span className="sr-only">Cargando alertas…</span>
      </div>
    );
  }

  if (!nearest) {
    return (
      <div className="flex h-dvh flex-col bg-surface">
        <main className="flex flex-1 flex-col items-center justify-center p-10 text-center animate-fade-up">
          <div className="mb-6 grid size-32 place-items-center rounded-full bg-emerald-50 text-emerald-500 shadow-soft animate-float" aria-hidden="true">
            <ShieldCheck size={64} />
          </div>
          <h1 className="text-2xl font-bold text-ink">No hay alertas activas</h1>
          <p className="mt-2 text-sm text-muted">El camino está despejado por ahora.</p>
        </main>
        <NavbarAlert onRepeat={repeatCurrentAlert} />
      </div>
    );
  }

  const { alert, distance } = nearest;
  const styles = LEVEL_STYLES[alert.danger_level] ?? LEVEL_STYLES.medium;
  const distanceText = distance === null ? 'Calculando distancia…' : `Estás a ${Math.round(distance)} metros`;

  return (
    <div className={cn('flex h-dvh flex-col bg-linear-to-b transition-colors duration-500', styles.bg)}>
      <main
        className="flex flex-1 flex-col items-center justify-center px-8 pb-12 text-center outline-none"
        tabIndex={0}
        onFocus={repeatCurrentAlert}
      >
        <div className="relative mb-10" aria-hidden="true">
          <span className="absolute inset-0 rounded-full bg-white/30 animate-ring" />
          <span className="absolute inset-0 rounded-full bg-white/20 animate-ring [animation-delay:0.7s]" />
          <div className={cn('relative rounded-full p-8 animate-pop', styles.iconBg)}>
            <styles.Icon className="text-white" size={110} strokeWidth={2.25} />
          </div>
        </div>

        <div className="space-y-2 animate-fade-up">
          <p className="inline-flex rounded-full bg-white/20 px-4 py-1 text-sm font-semibold text-white backdrop-blur-sm">{distanceText}</p>
          <h1 className="text-3xl font-black capitalize leading-tight text-white">{problemLabel(alert)}</h1>
          <p className="text-sm font-medium text-white/90">Riesgo {LEVEL_LABEL[alert.danger_level] ?? 'medio'}</p>
          {alert.description && <p className="mx-auto mt-3 max-w-xs text-base text-white">{alert.description}</p>}
        </div>
      </main>
      <NavbarAlert onRepeat={repeatCurrentAlert} />
    </div>
  );
}
