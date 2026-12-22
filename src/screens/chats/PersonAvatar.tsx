import React from 'react';
import { StyleSheet, View } from 'react-native';
import { Image } from 'expo-image';

import { useAppSelector } from '@/hooks';
import { contactPhotoUri } from '@/screens/chats/new-conversation/newConversationModel';
import { OpportunityAvatar } from '@/screens/crm/components/OpportunityParts';
import { selectContactById } from '@/store/contact/contactSelectors';
import { useTailwind } from '@/theme/useTailwind';
import type { Contact } from '@/types';

export const useContactThumbnail = (contact?: Pick<Contact, 'id' | 'thumbnail'> | null) => {
  const stored = useAppSelector(state =>
    contact ? selectContactById(state, contact.id)?.thumbnail : null,
  );
  return contact?.thumbnail || stored;
};

export const PersonAvatar = ({
  name,
  seed,
  size,
  thumbnail,
}: {
  name: string;
  seed: number;
  size: number;
  thumbnail?: string | null;
}) => {
  const tailwind = useTailwind();
  const installationUrl = useAppSelector(state => state.settings.installationUrl);
  const uri = contactPhotoUri(thumbnail, installationUrl);
  return (
    <View style={tailwind.style('rounded-full overflow-hidden')}>
      <OpportunityAvatar name={name} seed={seed} size={size} />
      {uri ? (
        <Image
          testID="person-photo"
          source={{ uri }}
          recyclingKey={uri}
          contentFit="cover"
          style={StyleSheet.absoluteFill}
        />
      ) : null}
    </View>
  );
};
