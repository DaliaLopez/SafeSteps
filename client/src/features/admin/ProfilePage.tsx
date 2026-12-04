import { useEffect, useState } from 'react';
import { Map, Bell, Clock, CheckCircle, XCircle, UserPen, LogOut, Activity } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { MenuOption, StatCard, UserCard } from '../../components/ui/Profile';
import { Button } from '../../components/ui/Button';
import { getLocationsService } from '../../services/locations.service';
import { getPendingReportsService, getReportsByStatusService } from '../../services/admin.service';
import { ReportStatus } from '../../types/admin.types';

export default function ProfilePage() {
    const { user, logout } = useAuth();
    const [stats, setStats] = useState({ zonas: 0, alertas: 0, pendientes: 0, resueltos: 0, rechazados: 0 });

    useEffect(() => {
        Promise.all([
            getLocationsService(),
            getPendingReportsService(),
            getReportsByStatusService(ReportStatus.APPROVED),
            getReportsByStatusService(ReportStatus.RESOLVED),
            getReportsByStatusService(ReportStatus.REJECTED),
        ])
            .then(([locations, pending, approved, resolved, rejected]) =>
                setStats({
                    zonas: locations.length,
                    alertas: approved.length,
                    pendientes: pending.length,
                    resueltos: resolved.length,
                    rechazados: rejected.length,
                })
            )
            .catch((error) => console.error('Error cargando estadísticas:', error));
    }, []);

    return (
        <Page>
            <PageHeader title="Perfil" backTo="/admin/dashboard" />
            <PageContent>
                <UserCard name={user?.name} email={user?.email} role={user?.role} />

                <section className="space-y-3">
                    <SectionTitle>Resumen</SectionTitle>
                    <div className="grid grid-cols-3 gap-3 stagger">
                        <StatCard label="Zonas" value={stats.zonas} icon={Map} tone="blue" />
                        <StatCard label="Alertas activas" value={stats.alertas} icon={Bell} tone="orange" />
                        <StatCard label="Pendientes" value={stats.pendientes} icon={Clock} tone="purple" />
                        <StatCard label="Resueltos" value={stats.resueltos} icon={CheckCircle} tone="green" />
                        <StatCard label="Rechazados" value={stats.rechazados} icon={XCircle} tone="red" />
                    </div>
                </section>

                <section className="space-y-3">
                    <SectionTitle>Cuenta</SectionTitle>
                    <div className="space-y-3 stagger">
                        <MenuOption label="Editar perfil" description="Nombre, correo y contraseña" icon={<UserPen size={20} />} path="/admin/profile/edit" />
                        <MenuOption label="Actividad reciente" description="Reportes revisados y por revisar" icon={<Activity size={20} />} path="/admin/activity" />
                    </div>
                </section>

                <Button variant="danger" size="lg" fullWidth icon={<LogOut size={20} />} onClick={logout}>
                    Cerrar sesión
                </Button>
            </PageContent>
        </Page>
    );
}
