export interface AvatarPreset {
  id: string;
  label: string;
  url: string;
}

export const MALE_AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'male-1', label: 'Aarav', url: '/avatars/male-1.jpg' },
  { id: 'male-2', label: 'Vikram', url: '/avatars/male-2.jpg' },
  { id: 'male-3', label: 'Rohan', url: '/avatars/male-3.jpg' },
  { id: 'male-4', label: 'Kabir', url: '/avatars/male-4.jpg' },
  { id: 'male-5', label: 'Arjun', url: '/avatars/male-5.jpg' },
  { id: 'male-6', label: 'Dev', url: '/avatars/male-6.jpg' },
];

export const FEMALE_AVATAR_PRESETS: AvatarPreset[] = [
  { id: 'female-1', label: 'Ananya', url: '/avatars/female-1.jpg' },
  { id: 'female-2', label: 'Meera', url: '/avatars/female-2.jpg' },
  { id: 'female-3', label: 'Kavya', url: '/avatars/female-3.jpg' },
  { id: 'female-4', label: 'Diya', url: '/avatars/female-4.jpg' },
  { id: 'female-5', label: 'Sana', url: '/avatars/female-5.jpg' },
  { id: 'female-6', label: 'Riya', url: '/avatars/female-6.jpg' },
];
