import { Navigation } from 'lucide-react';
import { HeroHeader } from '../ui/HeroHeader';

export default function HeaderNavegation() {
    return (
        <HeroHeader title="Navegación activa" icon={<Navigation size={28} className="animate-pulse" />}>
            <p className="text-sm text-white/85">Te avisaré cuando te acerques a un peligro.</p>
        </HeroHeader>
    );
}
