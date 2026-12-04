import { useNavigate } from 'react-router-dom';
import { ArrowRight, Volume2 } from 'lucide-react';
import { speakThen } from '../../../services/speech';
import { BottomNav, NavAction } from '../../ui/BottomNav';

interface Props {
    onRepeat?: () => void;
}

export default function NavbarAlert({ onRepeat }: Props) {
    const navigate = useNavigate();

    return (
        <BottomNav label="Acciones de la alerta" className="md:mx-auto md:mb-8 md:max-w-md">
            <NavAction large label="Repetir información" icon={<Volume2 size={22} />} onClick={() => onRepeat?.()} />
            <NavAction
                large
                variant="secondary"
                label="Continuar"
                icon={<ArrowRight size={22} />}
                onClick={() => speakThen('Volviendo a la navegación.', () => navigate('/accessibility/navegation'))}
            />
        </BottomNav>
    );
}
