import { useEffect, useState } from 'react';
import { FileText, LogOut, CheckCircle, Clock, XCircle, UserPen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { getUserReportStatsService } from '../../services/student.service';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { MenuOption, StatCard, UserCard } from '../../components/ui/Profile';
import { Button } from '../../components/ui/Button';

export default function StudentProfile() {
    const { user, logout } = useAuth();
    const [stats, setStats] = useState({ aprobados: 0, pendientes: 0, rechazados: 0 });

    useEffect(() => {
        if (user?.id) {
            getUserReportStatsService(user.id).then(setStats).catch(console.error);
        }
    }, [user?.id]);

    return (
        <Page>
            <PageHeader title="Perfil" backTo="/student/dashboard" />
            <PageContent>
                <UserCard name={user?.name} email={user?.email} role={user?.role} />

                <section className="space-y-3">
                    <SectionTitle>Mis reportes</SectionTitle>
                    <div className="grid grid-cols-3 gap-3 stagger">
                        <StatCard label="Aprobados" value={stats.aprobados} icon={CheckCircle} tone="green" />
                        <StatCard label="Pendientes" value={stats.pendientes} icon={Clock} tone="blue" />
                        <StatCard label="Rechazados" value={stats.rechazados} icon={XCircle} tone="amber" />
                    </div>
                </section>

                <section className="space-y-3">
                    <SectionTitle>Configuración</SectionTitle>
                    <div className="space-y-3 stagger">
                        <MenuOption label="Ver mis reportes" description="Estado de cada reporte enviado" icon={<FileText size={20} />} path="/student/reports" />
                        <MenuOption label="Editar perfil" description="Nombre, correo y contraseña" icon={<UserPen size={20} />} path="/student/profile/edit" />
                    </div>
                </section>

                <Button variant="danger" size="lg" fullWidth icon={<LogOut size={20} />} onClick={logout}>
                    Cerrar sesión
                </Button>
            </PageContent>
        </Page>
    );
}
