import type { ImageSourcePropType } from 'react-native';

export const BARBER_AVATARS: Record<string, ImageSourcePropType> = {
  tunde: require('../../assets/images/barber_tunde.jpg'),
  chidi: require('../../assets/images/barber_chidi.jpg'),
  kemi: require('../../assets/images/barber_kemi.jpg'),
  segun: require('../../assets/images/barber_segun.jpg'),
};

export function getBarberAvatarSource(avatarKey: string): ImageSourcePropType {
  return BARBER_AVATARS[avatarKey] ?? BARBER_AVATARS.tunde;
}
