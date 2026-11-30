import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { PageHeader } from '@/navigation/split/PageHeader';
import { IOS_DESIGN, useTabBarHeight } from '@/utils';

const PAGE_BOTTOM_GAP = 24;

export const SettingsSubpage = ({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const tabBarHeight = useTabBarHeight();
  const pageBackground = IOS_DESIGN ? 'bg-gray-50' : 'bg-white';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1', pageBackground)}>
      <PageHeader title={title} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={tailwind.style('flex-1')}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={tailwind.style(
            'pt-2',
            `pb-[${tabBarHeight + PAGE_BOTTOM_GAP}px]`,
          )}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
