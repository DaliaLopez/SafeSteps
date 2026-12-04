import { EditProfileView } from '../../components/profile/EditProfileView';
import { updateProfileService } from '../../services/student.service';

export default function EditProfile() {
  return <EditProfileView save={updateProfileService} />;
}
