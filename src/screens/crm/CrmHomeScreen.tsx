import { useTailwind } from '@/theme/useTailwind';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import React, { useCallback, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useHaptic, useTabBarHeight } from '@/utils';

import { cumulativeCounts, dailyCounts, periodMonth, toggleStageFilter } from './crmModel';
import { fetchCrmDashboard } from './crmService';
import { CrmMessage, CrmSpinner, StageChart } from './components/crmUi';
import type { CrmDashboard } from './crmTypes';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';

const CrmHomeScreen = () => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const navigation = useNavigation<NativeStackNavigationProp<CrmStackParamList>>();
  const [dashboard, setDashboard] = useState<CrmDashboard | null>(null);
  const [selected, setSelected] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      setDashboard(await fetchCrmDashboard());
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const locale = i18n.locale.replace('_', '-');
  const counts = dashboard ? dailyCounts(dashboard.newOpportunities, selected) : [];
  const month = dashboard ? periodMonth(dashboard.period.start, locale) : '';

  if (loading && !dashboard) {
    return (
      <View
        style={[
          tailwind.style('flex-1'),
          { backgroundColor: palette.canvas, paddingTop: insets.top },
        ]}>
        <CrmSpinner />
      </View>
    );
  }

  return (
    <ScrollView
      style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}
      contentContainerStyle={{ paddingTop: insets.top + 12, paddingBottom: tabBarHeight + 28 }}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          onRefresh={() => {
            setRefreshing(true);
            void load();
          }}
          tintColor={palette.ink}
        />
      }>
      <View style={tailwind.style('px-4 pb-2')}>
        <Text style={[tailwind.style('text-[32px] font-inter-medium-24'), { color: palette.ink }]}>
          {i18n.t('CRM.TITLE')}
        </Text>
        <Text
          style={[tailwind.style('text-sm font-inter-normal-20 mt-1'), { color: palette.muted }]}>
          {i18n.t('CRM.PERIOD', { period: month })}
        </Text>
      </View>

      <Pressable
        testID="crm-scheduled"
        accessibilityRole="button"
        onPress={() => {
          haptic?.();
          navigation.navigate('ScheduledActions');
        }}
        style={[
          tailwind.style('mx-4 mt-3 rounded-2xl px-4 py-3'),
          { backgroundColor: palette.field },
        ]}>
        <Text style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
          {i18n.t('CRM.SCHEDULED')}
        </Text>
        <Text
          style={[tailwind.style('text-sm font-inter-normal-20 mt-0.5'), { color: palette.muted }]}>
          {i18n.t('CRM.SCHEDULED_HINT')}
        </Text>
      </Pressable>

      {error ? (
        <CrmMessage title={error} action={i18n.t('CRM.RETRY')} onAction={() => void load()} />
      ) : null}

      {!error && dashboard && dashboard.inboxes.length === 0 ? (
        <CrmMessage title={i18n.t('CRM.EMPTY')} body={i18n.t('CRM.EMPTY_BODY')} />
      ) : null}

      {dashboard?.inboxes.map(inbox => (
        <View
          key={inbox.id}
          style={[
            tailwind.style('mx-4 mt-3 rounded-3xl p-4'),
            { backgroundColor: palette.field, borderColor: palette.hairline, borderWidth: 1 },
          ]}>
          <Pressable
            testID="crm-inbox"
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.OPEN_BOARD', { inbox: inbox.name })}
            onPress={() => {
              haptic?.();
              const stageOnInbox = inbox.stages.find(stage => selected.includes(String(stage.id)));
              navigation.navigate('Kanban', {
                inboxId: inbox.id,
                inboxName: inbox.name,
                stageId: stageOnInbox?.id,
              });
            }}
            style={tailwind.style('flex-row items-center justify-between mb-3')}>
            <Text
              numberOfLines={1}
              style={[
                tailwind.style('flex-1 text-base font-inter-medium-24 mr-3'),
                { color: palette.ink },
              ]}>
              {inbox.name}
            </Text>
            <Text style={[tailwind.style('text-2xl font-inter-medium-24'), { color: palette.ink }]}>
              {inbox.total}
            </Text>
          </Pressable>
          <View style={tailwind.style('flex-row flex-wrap')}>
            {inbox.stages.map(stage => {
              const pressed = selected.includes(String(stage.id));
              return (
                <Pressable
                  key={stage.id}
                  testID="crm-stage"
                  accessibilityRole="button"
                  accessibilityState={{ selected: pressed }}
                  accessibilityLabel={i18n.t('CRM.FILTER_STAGE', { stage: stage.name })}
                  onPress={() => {
                    haptic?.();
                    setSelected(current => toggleStageFilter(current, stage.id));
                  }}
                  style={[{ width: '50%' }, tailwind.style('pr-2 mb-2')]}>
                  <View
                    style={[
                      tailwind.style('rounded-2xl p-3 flex-row'),
                      {
                        backgroundColor: pressed ? palette.mist : palette.canvas,
                        borderColor: pressed ? palette.check : 'transparent',
                        borderWidth: 1,
                      },
                    ]}>
                    <View
                      style={[
                        tailwind.style('w-1 rounded-full mr-2'),
                        { backgroundColor: stage.color },
                      ]}
                    />
                    <View style={tailwind.style('flex-1')}>
                      <Text
                        style={[
                          tailwind.style('text-lg font-inter-medium-24'),
                          { color: palette.ink },
                        ]}>
                        {stage.count}
                      </Text>
                      <Text
                        numberOfLines={1}
                        style={[
                          tailwind.style('text-xs font-inter-normal-20'),
                          { color: palette.muted },
                        ]}>
                        {stage.name}
                      </Text>
                    </View>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ))}

      {dashboard ? (
        <View style={tailwind.style('mx-4')}>
          <View style={tailwind.style('flex-row items-center justify-between mt-5')}>
            <Text
              style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
              {i18n.t('CRM.NEW')}
            </Text>
            {selected.length ? (
              <Pressable accessibilityRole="button" onPress={() => setSelected([])}>
                <Text
                  style={[
                    tailwind.style('text-sm font-inter-medium-24'),
                    { color: palette.check },
                  ]}>
                  {i18n.t('CRM.CLEAR')}
                </Text>
              </Pressable>
            ) : null}
          </View>
          <StageChart values={cumulativeCounts(counts)} />
        </View>
      ) : null}
    </ScrollView>
  );
};

export default CrmHomeScreen;
