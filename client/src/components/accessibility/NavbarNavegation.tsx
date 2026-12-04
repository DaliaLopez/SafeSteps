import { useNavigate } from 'react-router-dom';
import { Square, Volume2 } from 'lucide-react';
import { speakThen, stopSpeaking } from '../../services/speech';
import { BottomNav, NavAction } from '../ui/BottomNav';

interface Props {
    onRepeat?: () => void;
}

export default function NavbarNavegation({ onRepeat }: Props) {
    const navigate = useNavigate();

    return (
        <BottomNav label="Acciones de navegación">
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
                label="Detener navegación"
                icon={<Square size={18} fill="currentColor" />}
                onClick={() => speakThen('Navegación detenida.', () => navigate('/accessibility/dashboard'))}
            />
        </BottomNav>
    );
}
