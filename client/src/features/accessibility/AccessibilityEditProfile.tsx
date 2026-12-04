import { useEffect } from 'react';
import { EditProfileView } from '../../components/profile/EditProfileView';
import { updateUserService } from '../../services/accessibility.service';
import { speak } from '../../services/speech';

export default function AccessibilityEditProfile() {
  useEffect(() => {
    speak('Pantalla de editar perfil.');
  }, []);

  return <EditProfileView save={updateUserService} voice />;
}
