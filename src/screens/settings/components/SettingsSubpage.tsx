import { useTailwind } from '@/theme/useTailwind';
import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';

import { PageHeader } from '@/navigation/split/PageHeader';
import { useTabBarHeight } from '@/utils';

const PAGE_BOTTOM_GAP = 24;

export const SettingsSubpage = ({
  title,
  children,
  scrollRef,
  scrollEnabled = true,
  overlay,
}: {
  title: string;
  children: React.ReactNode;
  scrollRef?: React.RefObject<ScrollView | null>;
  scrollEnabled?: boolean;
  overlay?: React.ReactNode;
}) => {
  const tailwind = useTailwind();
  const navigation = useNavigation();
  const tabBarHeight = useTabBarHeight();
  const pageBackground = 'bg-gray-50';

  return (
    <SafeAreaView edges={['top', 'left', 'right']} style={tailwind.style('flex-1', pageBackground)}>
      <PageHeader title={title} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={tailwind.style('flex-1')}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView
          ref={scrollRef}
          scrollEnabled={scrollEnabled}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={tailwind.style(
            'pt-2',
            `pb-[${tabBarHeight + PAGE_BOTTOM_GAP}px]`,
          )}>
          {children}
        </ScrollView>
      </KeyboardAvoidingView>
      {overlay}
    </SafeAreaView>
  );
};
