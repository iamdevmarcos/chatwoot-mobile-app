import { useTailwind } from '@/theme/useTailwind';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { FlatList, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { useTabBarHeight } from '@/utils';

import { OpportunityCard } from './components/OpportunityCard';
import { CrmMessage, CrmSpinner } from './components/crmUi';
import { fetchArchivedPage } from './crmService';
import type { CrmOpportunity } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'Archived'>;

const ArchivedScreen = ({ navigation, route }: Props) => {
  const { boardId, inboxName } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const [search, setSearch] = useState('');
  const [applied, setApplied] = useState('');
  const [leads, setLeads] = useState<CrmOpportunity[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [now] = useState(() => new Date());

  const load = useCallback(
    async (nextPage: number, append: boolean) => {
      try {
        const result = await fetchArchivedPage(boardId, nextPage, applied);
        setLeads(current =>
          append ? [...current, ...result.opportunities] : result.opportunities,
        );
        setPage(result.page);
        setTotalPages(result.totalPages);
        setError('');
      } catch (loadError) {
        setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
      } finally {
        setLoading(false);
      }
    },
    [applied, boardId],
  );

  useEffect(() => {
    const timer = setTimeout(() => setApplied(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    setLoading(true);
    void load(1, false);
  }, [load]);

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <FlatList
        data={leads}
        keyExtractor={item => String(item.id)}
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 24 }}
        ListHeaderComponent={
          <View>
            <PageHeader title={inboxName} onBack={() => navigation.goBack()} />
            <TextInput
              testID="crm-archived-search"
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
              title={error || i18n.t('CRM.ARCHIVED_EMPTY')}
              action={error ? i18n.t('CRM.RETRY') : undefined}
              onAction={error ? () => void load(1, false) : undefined}
            />
          )
        }
        renderItem={({ item }) => (
          <OpportunityCard
            opportunity={item}
            now={now}
            locale={i18n.locale.replace('_', '-')}
            onPress={() => navigation.navigate('Opportunity', { opportunityId: item.id })}
          />
        )}
        onEndReached={() => {
          if (loading || page >= totalPages) return;
          void load(page + 1, true);
        }}
      />
    </View>
  );
};

export default ArchivedScreen;
