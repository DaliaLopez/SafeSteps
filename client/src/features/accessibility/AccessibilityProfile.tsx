import { useEffect } from 'react';
import { Volume2, Navigation, Vibrate, LogOut, UserPen } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { speak } from '../../services/speech';
import { roleLabel } from '../../utils/roles';
import { Page, PageContent, PageHeader, SectionTitle } from '../../components/ui/Page';
import { MenuOption, UserCard } from '../../components/ui/Profile';
import { Button } from '../../components/ui/Button';

export default function AccessibilityProfile() {
    const { user, logout } = useAuth();

    useEffect(() => {
        speak("Perfil. Opciones: editar perfil, audio, vibración, navegación y cerrar sesión.");
    }, []);

    const handleLogout = () => {
        speak("Cerrando sesión. Hasta luego.");
        logout();
    };

    return (
        <Page>
            <PageHeader title="Perfil" backTo="/accessibility/dashboard" onBackFocus={() => speak('Volver a la pantalla principal')} />
            <PageContent>
                <div
                    tabIndex={0}
                    onFocus={() => speak(`Usuario: ${user?.name ?? ''}. Correo: ${user?.email ?? ''}. ${roleLabel(user?.role)}.`)}
                    className="rounded-3xl"
                >
                    <UserCard name={user?.name} email={user?.email} role={user?.role} />
                </div>

                <section className="space-y-3">
                    <SectionTitle>Configuración</SectionTitle>
                    <div className="space-y-3 stagger">
                        <MenuOption
                            label="Editar perfil"
                            description="Nombre, correo y contraseña"
                            icon={<UserPen size={22} />}
                            path="/accessibility/profile/edit"
                            onFocus={() => speak("Editar perfil")}
                        />
                        <MenuOption
                            label="Audio y voz"
                            description="Voz, volumen y velocidad"
                            icon={<Volume2 size={22} />}
                            path="/accessibility/settings/audio"
                            onFocus={() => speak("Audio y voz")}
                        />
                        <MenuOption
                            label="Vibración"
                            description="Activar e intensidad"
                            icon={<Vibrate size={22} />}
                            path="/accessibility/settings/vibration"
                            onFocus={() => speak("Vibración")}
                        />
                        <MenuOption
                            label="Opciones de navegación"
                            description="Distancia y tipo de alerta"
                            icon={<Navigation size={22} />}
                            path="/accessibility/settings/navigation"
                            onFocus={() => speak("Opciones de navegación")}
                        />
                    </div>
                </section>

                <Button
                    variant="danger"
                    size="lg"
                    fullWidth
                    icon={<LogOut size={20} />}
                    onClick={handleLogout}
                    onFocus={() => speak("Botón: Cerrar sesión")}
                >
                    Cerrar sesión
                </Button>
            </PageContent>
        </Page>
    );
}
