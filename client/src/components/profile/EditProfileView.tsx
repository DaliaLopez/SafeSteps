import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Save } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useFeedback } from '../../hooks/useFeedback';
import { getErrorMessage } from '../../utils/errors';
import { speak } from '../../services/speech';
import { Page, PageContent, PageHeader } from '../ui/Page';
import { Card } from '../ui/Card';
import { PasswordField, TextField } from '../ui/Field';
import { Button } from '../ui/Button';
import { Avatar, RoleBadge } from '../ui/Profile';
import type { AuthUser } from '../../types/auth.types';

interface EditProfileViewProps {
    save: (userId: string, data: { name: string; email: string; password?: string }) => Promise<AuthUser>;
    /** Leer en voz alta cada campo y el resultado (perfil de accesibilidad). */
    voice?: boolean;
}

/** Edición de perfil, igual para los tres roles. */
export const EditProfileView = ({ save, voice = false }: EditProfileViewProps) => {
    const navigate = useNavigate();
    const { user, updateUserContext } = useAuth();
    const { toast } = useFeedback();
    const say = (text: string) => voice && speak(text);

    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        name: user?.name || '',
        email: user?.email || '',
        password: '',
    });

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;
        if (!formData.name.trim() || !formData.email.trim()) {
            say('Nombre y correo son obligatorios');
            toast('Nombre y correo son obligatorios', 'error');
            return;
        }
        if (formData.password && formData.password.length < 6) {
            say('La contraseña debe tener al menos 6 caracteres');
            toast('La contraseña debe tener al menos 6 caracteres', 'error');
            return;
        }

        setLoading(true);
        try {
            const updatedUser = await save(user.id, {
                name: formData.name.trim(),
                email: formData.email.trim(),
                ...(formData.password.trim() !== '' && { password: formData.password }),
            });
            updateUserContext(updatedUser);
            say('Perfil actualizado con éxito');
            toast('Perfil actualizado correctamente');
            navigate(-1);
        } catch (error) {
            const message = getErrorMessage(error, 'Error al actualizar el perfil');
            say(message);
            toast(message, 'error');
        } finally {
            setLoading(false);
        }
    };

    return (
        <Page>
            <PageHeader title="Editar perfil" onBackFocus={() => say('Regresar')} />
            <PageContent>
                <div className="flex flex-col items-center gap-3 text-center">
                    <Avatar size="lg" />
                    <h2 className="text-lg font-bold text-ink">{user?.name}</h2>
                    <RoleBadge role={user?.role} />
                </div>

                <form onSubmit={handleSave} className="space-y-6">
                    <Card className="space-y-4">
                        <TextField
                            label="Nombre completo"
                            autoComplete="name"
                            placeholder="Tu nombre"
                            value={formData.name}
                            onFocus={() => say('Editando nombre')}
                            onChange={(e) => setFormData((prev) => ({ ...prev, name: e.target.value }))}
                        />
                        <TextField
                            label="Correo electrónico"
                            type="email"
                            autoComplete="email"
                            placeholder="correo@ejemplo.com"
                            value={formData.email}
                            onFocus={() => say('Editando correo electrónico')}
                            onChange={(e) => setFormData((prev) => ({ ...prev, email: e.target.value }))}
                        />
                        <PasswordField
                            label="Nueva contraseña"
                            hint="Déjala vacía para conservar la actual."
                            autoComplete="new-password"
                            placeholder="••••••••"
                            value={formData.password}
                            onFocus={() => say('Escribir nueva contraseña')}
                            onChange={(e) => setFormData((prev) => ({ ...prev, password: e.target.value }))}
                        />
                    </Card>

                    <Button
                        type="submit"
                        size="lg"
                        fullWidth
                        loading={loading}
                        icon={<Save size={20} />}
                        onFocus={() => say('Guardar cambios')}
                        className="sticky bottom-6"
                    >
                        {loading ? 'Guardando…' : 'Guardar cambios'}
                    </Button>
                </form>
            </PageContent>
        </Page>
    );
};
