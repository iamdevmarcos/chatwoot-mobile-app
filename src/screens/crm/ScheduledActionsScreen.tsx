import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { formatStamp } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import { COLOR_BRAND } from '@/theme/brandColors';
import { showToast } from '@/utils/toastUtils';
import { useTabBarHeight } from '@/utils';

import { CrmMessage, CrmSpinner, FilterChip } from './components/crmUi';
import { scheduleWindow } from './crmModel';
import { cancelScheduledAction, fetchScheduledActions, runScheduledAction } from './crmService';
import type { ScheduledActionItem } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'ScheduledActions'>;
type ScheduleFilter = 'window' | 'overdue' | 'pending' | 'failed';

const ScheduledActionsScreen = ({ navigation }: Props) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const [filter, setFilter] = useState<ScheduleFilter>('window');
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [actions, setActions] = useState<ScheduledActionItem[]>([]);
  const [summary, setSummary] = useState({ total: 0, pending: 0, overdue: 0, failed: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const window = scheduleWindow(new Date());
    const params: Record<string, string> = { ...window };
    if (applied) params.search = applied;
    if (filter === 'overdue') {
      delete params.start_at;
      delete params.end_at;
      params.overdue = 'true';
    }
    if (filter === 'pending') params.status = 'pending';
    if (filter === 'failed') params.status = 'failed';
    try {
      const page = await fetchScheduledActions(params);
      setActions(page.actions);
      setSummary(page.summary);
      setError('');
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
    } finally {
      setLoading(false);
    }
  }, [applied, filter]);

  useEffect(() => {
    const timer = setTimeout(() => setApplied(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    void load();
  }, [load]);

  const run = async (action: ScheduledActionItem) => {
    try {
      await runScheduledAction(action.opportunityId, action.id);
      showToast({ message: i18n.t('CRM.SCHEDULE_STARTED') });
      await load();
    } catch (runError) {
      showToast({
        message: runError instanceof Error ? runError.message : i18n.t('CRM.SCHEDULE_ERROR'),
      });
    }
  };

  const cancel = (action: ScheduledActionItem) => {
    Alert.alert(i18n.t('CRM.CANCEL_ACTION'), i18n.t('CRM.CANCEL_CONFIRM'), [
      { text: i18n.t('CRM.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CRM.CANCEL_ACTION'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await cancelScheduledAction(action.opportunityId, action.id);
              await load();
            } catch (cancelError) {
              showToast({
                message:
                  cancelError instanceof Error ? cancelError.message : i18n.t('CRM.SCHEDULE_ERROR'),
              });
            }
          })();
        },
      },
    ]);
  };

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <FlatList
        data={actions}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 24 }}
        ListHeaderComponent={
          <View>
            <PageHeader title={i18n.t('CRM.SCHEDULED')} onBack={() => navigation.goBack()} />
            <Text
              style={[
                tailwind.style('px-4 text-sm font-inter-normal-20 mb-3'),
                { color: palette.muted },
              ]}>
              {i18n.t('CRM.SCHEDULE_SUMMARY', summary)}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              style={tailwind.style('mb-3')}>
              <View style={tailwind.style('flex-row px-4')}>
                {(['window', 'overdue', 'pending', 'failed'] as ScheduleFilter[]).map(item => (
                  <FilterChip
                    key={item}
                    testID={`crm-filter-${item}`}
                    label={i18n.t(`CRM.FILTER_${item.toUpperCase()}`)}
                    selected={item === filter}
                    onPress={() => setFilter(item)}
                  />
                ))}
              </View>
            </ScrollView>
            <TextInput
              testID="crm-schedule-search"
              value={search}
              onChangeText={setSearch}
              placeholder={i18n.t('CRM.SEARCH')}
              placeholderTextColor={palette.subtle}
              style={[
                tailwind.style('mx-4 mb-3 rounded-full px-4 h-11 text-base font-inter-normal-20'),
                { backgroundColor: palette.field, color: palette.ink },
              ]}
            />
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <CrmSpinner />
          ) : (
            <CrmMessage
              title={error || i18n.t('CRM.SCHEDULE_EMPTY')}
              action={error ? i18n.t('CRM.RETRY') : undefined}
              onAction={error ? () => void load() : undefined}
            />
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            onPress={() =>
              navigation.navigate('Opportunity', { opportunityId: item.opportunityId })
            }
            style={[
              tailwind.style('mx-4 mb-2 rounded-2xl p-4'),
              { backgroundColor: palette.field },
            ]}>
            <Text
              style={[tailwind.style('text-base font-inter-medium-24'), { color: palette.ink }]}>
              {item.contactName || i18n.t('CRM.NO_NAME')}
            </Text>
            <Text
              style={[
                tailwind.style('text-sm font-inter-normal-20 mt-1'),
                { color: palette.muted },
              ]}>
              {[item.title, item.stageName, item.inboxName].filter(Boolean).join(' · ')}
            </Text>
            <Text
              style={[tailwind.style('text-sm font-inter-normal-20 mt-1'), { color: palette.ink }]}>
              {formatStamp(item.scheduledAt)} · {item.status}
            </Text>
            {item.failureReason ? (
              <Text
                style={[tailwind.style('text-sm font-inter-normal-20 mt-1'), { color: '#B42318' }]}>
                {item.failureReason}
              </Text>
            ) : null}
            {item.status === 'pending' || item.status === 'failed' ? (
              <View style={tailwind.style('flex-row mt-3')}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => void run(item)}
                  style={tailwind.style('mr-4')}>
                  <Text
                    style={[
                      tailwind.style('text-sm font-inter-medium-24'),
                      { color: COLOR_BRAND },
                    ]}>
                    {i18n.t('CRM.EXECUTE')}
                  </Text>
                </Pressable>
                <Pressable accessibilityRole="button" onPress={() => cancel(item)}>
                  <Text
                    style={[
                      tailwind.style('text-sm font-inter-medium-24'),
                      { color: palette.muted },
                    ]}>
                    {i18n.t('CRM.CANCEL_ACTION')}
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </Pressable>
        )}
      />
    </View>
  );
};

export default ScheduledActionsScreen;
