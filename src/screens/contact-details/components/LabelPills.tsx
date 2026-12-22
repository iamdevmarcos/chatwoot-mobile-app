import React, { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { SearchBar } from '@/components-next';
import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { LabelStack } from '@/components-next/label-section';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { filterLabels } from '@/store/label/labelSelectors';
import { useTailwind } from '@/theme/useTailwind';
import { showRequestFailure } from '@/utils/requestError';

import { toggleLabel } from '../contactPageModel';

const SHEET_HEIGHT = 360;

type LabelPillsProps = {
  labels: string[];
  onSave: (labels: string[]) => Promise<unknown>;
  testID: string;
};

export const LabelPills = ({ labels, onSave, testID }: LabelPillsProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const sheetRef = useRef<SheetRef>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(labels);
  const allLabels = useAppSelector(state => filterLabels(state, ''));
  const foundLabels = useAppSelector(state => filterLabels(state, query));

  useEffect(() => {
    setSelected(labels);
  }, [labels]);

  const toggle = async (title: string) => {
    const next = toggleLabel(selected, title);
    setSelected(next);
    try {
      await onSave(next);
    } catch (error) {
      setSelected(labels);
      showRequestFailure(error, i18n.t('ERRORS.COMMON_ERROR'));
    }
  };

  const open = () => sheetRef.current?.present();

  return (
    <View style={tailwind.style('flex-row flex-wrap gap-2')}>
      {allLabels
        .filter(label => selected.includes(label.title))
        .map(label => (
          <View
            key={label.id}
            style={[
              tailwind.style('flex-row items-center h-9 px-3.5 rounded-full'),
              { backgroundColor: palette.field },
            ]}>
            <View
              style={[
                tailwind.style('w-2 h-2 rounded-full mr-1.5'),
                { backgroundColor: label.color },
              ]}
            />
            <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
              {label.title}
            </Text>
          </View>
        ))}
      <Pressable
        testID={testID}
        accessibilityRole="button"
        accessibilityLabel={i18n.t('CONTACT_PAGE.ADD_LABEL')}
        hitSlop={4}
        onPress={open}
        style={[
          tailwind.style('h-9 px-3.5 rounded-full justify-center'),
          { borderWidth: 1, borderStyle: 'dashed', borderColor: palette.subtle },
        ]}>
        <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
          + {i18n.t('CONTACT_PAGE.LABEL')}
        </Text>
      </Pressable>
      <Sheet ref={sheetRef} height={SHEET_HEIGHT} scrollable onDismiss={() => setQuery('')}>
        <SearchBar
          onChangeText={setQuery}
          placeholder={i18n.t('CONVERSATION.ASSIGNEE.LABELS.SEARCH_LABELS')}
          returnKeyType="done"
        />
        <LabelStack
          filteredLabels={foundLabels}
          selectedLabels={selected}
          handleLabelPress={title => void toggle(title)}
        />
      </Sheet>
    </View>
  );
};
