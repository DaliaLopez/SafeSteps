import { useNavigate } from 'react-router-dom';
import { Navigation, UserRound, Volume2 } from 'lucide-react';
import { speakThen, stopSpeaking } from '../../services/speech';
import { BottomNav, NavAction } from '../ui/BottomNav';

interface NavbarProps {
    onRepeat?: () => void;
}

export default function NavbarAccessibility({ onRepeat }: NavbarProps) {
    const navigate = useNavigate();

    return (
        <BottomNav label="Acciones">
            <NavAction
                large
                label="Iniciar navegación"
                icon={<Navigation size={22} />}
                onClick={() => speakThen('Iniciando navegación.', () => navigate('/accessibility/navegation'))}
            />
            <NavAction
                large
                variant="secondary"
                label="Repetir información"
                icon={<Volume2 size={22} />}
                onClick={() => {
                    stopSpeaking();
                    onRepeat?.();
                }}
            />
            <NavAction
                large
                variant="soft"
                label="Ver perfil"
                icon={<UserRound size={22} />}
                onClick={() => speakThen('Abriendo tu perfil.', () => navigate('/accessibility/profile'))}
            />
        </BottomNav>
    );
}
