import { useTailwind } from '@/theme/useTailwind';
import DateTimePicker from '@react-native-community/datetimepicker';
import { StackActions } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components-next';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import {
  LOSS_REASONS,
  formatStamp,
  saleFieldsForStage,
} from '@/screens/chat-screen/side-panels/sidePanelLogic';
import {
  saveScheduledAction,
  updateOpportunityTitle,
} from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { LossReason, SaleFieldKey } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { showToast } from '@/utils/toastUtils';
import { useTabBarHeight } from '@/utils';

import { CrmField, CrmMessage, CrmSpinner, FilterChip } from './components/crmUi';
import {
  columnStage,
  commercialAmount,
  formatMoney,
  listedConversations,
  lostDraftIssue,
  primaryConversation,
  resolveMove,
  saleDraftIssue,
} from './crmModel';
import {
  archiveOpportunity,
  createOpportunityNote,
  fetchInboxBoards,
  fetchOpportunity,
  moveOpportunity,
  restoreOpportunity,
  updateOpportunityDetails,
} from './crmService';
import type { CrmOpportunity, KanbanBoard } from './crmTypes';

type Props = NativeStackScreenProps<CrmStackParamList, 'Opportunity'>;

const DAY_MS = 86_400_000;
const SALE_LABEL: Record<SaleFieldKey, string> = {
  full_name: 'SIDE_PANEL.SALE_FULL_NAME',
  document: 'SIDE_PANEL.SALE_DOCUMENT',
  mobile_phone: 'SIDE_PANEL.SALE_PHONE',
  invoice_number: 'SIDE_PANEL.SALE_INVOICE',
  value: 'SIDE_PANEL.SALE_VALUE',
  product: 'SIDE_PANEL.SALE_PRODUCT',
};

const blockMessage = (reason: 'archived' | 'sale_locked' | 'gia_locked') => {
  if (reason === 'sale_locked') return i18n.t('CRM.MOVE_BLOCKED_SALE');
  if (reason === 'gia_locked') return i18n.t('CRM.MOVE_BLOCKED_GIA');
  return i18n.t('CRM.MOVE_BLOCKED_ARCHIVED');
};

const OpportunityScreen = ({ navigation, route }: Props) => {
  const { opportunityId, targetStageId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = account?.role === 'administrator' || user?.type === 'SuperAdmin';
  const [opportunity, setOpportunity] = useState<CrmOpportunity | null>(null);
  const [board, setBoard] = useState<KanbanBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [title, setTitle] = useState('');
  const [product, setProduct] = useState('');
  const [service, setService] = useState('');
  const [amountText, setAmountText] = useState('');
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);
  const [targetId, setTargetId] = useState<number | null>(targetStageId ?? null);
  const [saleDraft, setSaleDraft] = useState<Partial<Record<SaleFieldKey, string>>>({});
  const [lostReason, setLostReason] = useState<LossReason>('price');
  const [lostNotes, setLostNotes] = useState('');
  const [scheduledAt, setScheduledAt] = useState(() => new Date(Date.now() + DAY_MS));
  const [showClock, setShowClock] = useState(false);
  const [privateNote, setPrivateNote] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');

  const load = useCallback(async () => {
    try {
      setError('');
      const next = await fetchOpportunity(opportunityId);
      setOpportunity(next);
      setTitle(next.title);
      setProduct(next.product);
      setService(next.service);
      setAmountText(next.value === null ? '' : String(next.value));
      if (next.inboxId) {
        const boards = await fetchInboxBoards(next.inboxId);
        setBoard(boards.find(item => item.id === next.stage.boardId) ?? boards[0] ?? null);
      }
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : i18n.t('CRM.LOAD_ERROR'));
    } finally {
      setLoading(false);
    }
  }, [opportunityId]);

  useEffect(() => {
    void load();
  }, [load]);

  const target = board?.columns.find(column => column.id === targetId) ?? null;
  const conversation = opportunity ? primaryConversation(opportunity) : undefined;
  const conversations = opportunity ? listedConversations(opportunity) : [];
  const locale = i18n.locale.replace('_', '-');

  const chooseStage = (columnId: number) => {
    if (!opportunity || !board) return;
    const column = board.columns.find(item => item.id === columnId);
    if (!column) return;
    const stage = columnStage(column, board);
    const decision = resolveMove(opportunity, stage, isAdmin);
    if (decision.kind === 'blocked' && decision.reason) {
      showToast({ message: blockMessage(decision.reason) });
      return;
    }
    if (decision.kind === 'same') return;
    if (decision.kind === 'direct') {
      void confirmMove(stage.id);
      return;
    }
    setTargetId(stage.id);
    setSaleDraft({});
    setLostNotes('');
  };

  const confirmMove = async (columnId: number) => {
    if (!opportunity || !board) return;
    const column = board.columns.find(item => item.id === columnId);
    if (!column) return;
    const stage = columnStage(column, board);
    const decision = resolveMove(opportunity, stage, isAdmin);
    if (decision.kind === 'sale') {
      const required = saleFieldsForStage(stage);
      const issue = saleDraftIssue(stage, saleDraft, required);
      if (issue === 'missing') {
        showToast({ message: i18n.t('SIDE_PANEL.SALE_FIELD_REQUIRED') });
        return;
      }
      if (issue === 'cpf') {
        showToast({ message: i18n.t('CRM.CPF_INVALID') });
        return;
      }
    }
    if (decision.kind === 'lost') {
      const issue = lostDraftIssue(lostReason, lostNotes);
      if (issue === 'notes') {
        showToast({ message: i18n.t('SIDE_PANEL.LOST_NOTES_REQUIRED') });
        return;
      }
      if (issue === 'length') {
        showToast({ message: i18n.t('CRM.NOTES_TOO_LONG') });
        return;
      }
    }
    setSaving(true);
    try {
      const moved = await moveOpportunity(
        opportunity.id,
        stage.id,
        decision.kind === 'sale'
          ? { sale: saleDraft }
          : decision.kind === 'lost'
            ? { lost: { reason: lostReason, notes: lostNotes.trim() } }
            : undefined,
      );
      setOpportunity(moved);
      setTargetId(null);
      showToast({ message: i18n.t('CRM.MOVED', { stage: stage.name }) });
    } catch (moveError) {
      showToast({
        message: moveError instanceof Error ? moveError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    } finally {
      setSaving(false);
    }
  };

  const saveTitle = async () => {
    if (!opportunity || title.trim() === opportunity.title) return;
    try {
      await updateOpportunityTitle(opportunity.id, title.trim());
      setOpportunity({ ...opportunity, title: title.trim() });
    } catch (saveError) {
      showToast({
        message: saveError instanceof Error ? saveError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    }
  };

  const saveDetails = async () => {
    if (!opportunity) return;
    const amount = commercialAmount(amountText);
    if (amount === undefined) {
      showToast({ message: i18n.t('CRM.VALUE_INVALID') });
      return;
    }
    if (
      product.trim() === opportunity.product &&
      service.trim() === opportunity.service &&
      amount === opportunity.value
    ) {
      return;
    }
    setSaving(true);
    try {
      const saved = await updateOpportunityDetails(opportunity.id, {
        product,
        service,
        value: amount,
      });
      setOpportunity(current => {
        if (!current) return saved;
        return {
          ...saved,
          events: saved.events.length > 0 ? saved.events : current.events,
        };
      });
      setProduct(saved.product);
      setService(saved.service);
      setAmountText(saved.value === null ? '' : String(saved.value));
      showToast({ message: i18n.t('CRM.SAVED') });
    } catch (saveError) {
      showToast({
        message: saveError instanceof Error ? saveError.message : i18n.t('CRM.SAVE_ERROR'),
      });
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async () => {
    if (!opportunity) return;
    if (!note.trim()) {
      showToast({ message: i18n.t('CRM.NOTE_EMPTY') });
      return;
    }
    setSaving(true);
    try {
      await createOpportunityNote(opportunity.id, note.trim());
      setNote('');
      showToast({ message: i18n.t('CRM.NOTE_SAVED') });
      await load();
    } catch (noteError) {
      showToast({
        message: noteError instanceof Error ? noteError.message : i18n.t('CRM.NOTE_ERROR'),
      });
    } finally {
      setSaving(false);
    }
  };

  const archive = () => {
    if (!opportunity) return;
    Alert.alert(i18n.t('CRM.ARCHIVE'), i18n.t('CRM.ARCHIVE_CONFIRM'), [
      { text: i18n.t('CRM.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('CRM.ARCHIVE'),
        style: 'destructive',
        onPress: () => {
          void (async () => {
            try {
              await archiveOpportunity(opportunity.id);
              showToast({ message: i18n.t('CRM.ARCHIVED_DONE') });
              navigation.goBack();
            } catch (archiveError) {
              showToast({
                message:
                  archiveError instanceof Error ? archiveError.message : i18n.t('CRM.MOVE_ERROR'),
              });
            }
          })();
        },
      },
    ]);
  };

  const restore = async () => {
    if (!opportunity) return;
    setSaving(true);
    try {
      const restored = await restoreOpportunity(opportunity.id, opportunity.stage.id);
      setOpportunity(restored);
      showToast({ message: i18n.t('CRM.RESTORED') });
    } catch (restoreError) {
      showToast({
        message: restoreError instanceof Error ? restoreError.message : i18n.t('CRM.MOVE_ERROR'),
      });
    } finally {
      setSaving(false);
    }
  };

  const schedule = async () => {
    if (!opportunity || !conversation?.displayId) {
      showToast({ message: i18n.t('CRM.NO_CONVERSATION') });
      return;
    }
    if (!privateNote.trim() && !customerMessage.trim()) {
      showToast({ message: i18n.t('CRM.SCHEDULE_EMPTY') });
      return;
    }
    setSaving(true);
    try {
      await saveScheduledAction(opportunity.id, conversation.displayId, {
        scheduledAt: scheduledAt.toISOString(),
        privateNote: privateNote.trim(),
        customerMessage: customerMessage.trim(),
        reopenConversation: true,
      });
      setPrivateNote('');
      setCustomerMessage('');
      showToast({ message: i18n.t('CRM.SCHEDULE_SAVED') });
      await load();
    } catch (scheduleError) {
      showToast({
        message:
          scheduleError instanceof Error ? scheduleError.message : i18n.t('CRM.SCHEDULE_ERROR'),
      });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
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

  if (!opportunity) {
    return (
      <View
        style={[
          tailwind.style('flex-1'),
          { backgroundColor: palette.canvas, paddingTop: insets.top },
        ]}>
        <PageHeader title={i18n.t('CRM.OPPORTUNITY')} onBack={() => navigation.goBack()} />
        <CrmMessage
          title={error || i18n.t('CRM.LOAD_ERROR')}
          action={i18n.t('CRM.RETRY')}
          onAction={() => void load()}
        />
      </View>
    );
  }

  const money = formatMoney(opportunity.value, opportunity.currency, locale);
  const required = target
    ? saleFieldsForStage(
        columnStage(
          target,
          board ?? { id: opportunity.stage.boardId, name: opportunity.stage.boardName },
        ),
      )
    : [];
  const decision =
    target && board ? resolveMove(opportunity, columnStage(target, board), isAdmin) : null;

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 32 }}>
        <PageHeader
          title={opportunity.name || i18n.t('CRM.NO_NAME')}
          onBack={() => navigation.goBack()}
        />
        <View style={tailwind.style('px-4')}>
          <Text
            style={[
              tailwind.style('text-sm font-inter-medium-24'),
              { color: opportunity.stage.color || palette.check },
            ]}>
            {opportunity.stage.name}
            {money ? ` · ${money}` : ''}
          </Text>
          <CrmField label={i18n.t('CRM.TITLE_FIELD')} value={title} onChangeText={setTitle} />
          <Button
            text={i18n.t('CRM.SAVE')}
            variant="secondary"
            handlePress={() => void saveTitle()}
          />
          <CrmField label={i18n.t('CRM.PRODUCT')} value={product} onChangeText={setProduct} />
          <CrmField label={i18n.t('CRM.SERVICE')} value={service} onChangeText={setService} />
          <CrmField
            label={i18n.t('CRM.VALUE')}
            value={amountText}
            keyboardType="decimal-pad"
            onChangeText={setAmountText}
          />
          <Text
            style={[tailwind.style('text-xs font-inter-medium-24 mb-1'), { color: palette.muted }]}>
            {i18n.t('CRM.ASSIGNEE')}
          </Text>
          <Text
            style={[tailwind.style('text-base font-inter-normal-20 mb-3'), { color: palette.ink }]}>
            {opportunity.assigneeName || i18n.t('CRM.NO_ASSIGNEE')}
          </Text>
          <Button
            text={i18n.t('CRM.SAVE')}
            variant="secondary"
            isLoading={saving}
            handlePress={() => void saveDetails()}
          />

          <Text
            style={[
              tailwind.style('text-base font-inter-medium-24 mt-6 mb-2'),
              { color: palette.ink },
            ]}>
            {i18n.t('CRM.CONVERSATIONS')}
          </Text>
          {conversations.length === 0 ? (
            <Text
              style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
              {i18n.t('CRM.NO_CONVERSATION')}
            </Text>
          ) : (
            conversations.map(item => (
              <Pressable
                key={item.id}
                accessibilityRole="button"
                accessibilityLabel={i18n.t('CRM.OPEN_CONVERSATION', {
                  inbox: item.inboxName || i18n.t('CRM.CONVERSATION'),
                })}
                onPress={() =>
                  navigation.dispatch(
                    StackActions.push('ChatScreen', { conversationId: item.displayId }),
                  )
                }
                style={tailwind.style('mb-3')}>
                <Text
                  style={[
                    tailwind.style('text-base font-inter-medium-24'),
                    { color: palette.check },
                  ]}>
                  {item.inboxName || i18n.t('CRM.CONVERSATION')}
                </Text>
                {item.primary ? (
                  <Text
                    style={[
                      tailwind.style('text-xs font-inter-normal-20'),
                      { color: palette.muted },
                    ]}>
                    {i18n.t('CRM.PRIMARY')}
                  </Text>
                ) : null}
              </Pressable>
            ))
          )}

          <Text
            style={[
              tailwind.style('text-base font-inter-medium-24 mt-6 mb-2'),
              { color: palette.ink },
            ]}>
            {i18n.t('CRM.STAGE')}
          </Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <View style={tailwind.style('flex-row')}>
              {(board?.columns ?? []).map(column => (
                <FilterChip
                  key={column.id}
                  label={column.name}
                  dot={column.color}
                  selected={column.id === (targetId ?? opportunity.stage.id)}
                  onPress={() => chooseStage(column.id)}
                />
              ))}
            </View>
          </ScrollView>

          {decision?.kind === 'sale' && target ? (
            <View style={tailwind.style('mt-4')}>
              <Text
                style={[
                  tailwind.style('text-base font-inter-medium-24 mb-2'),
                  { color: palette.ink },
                ]}>
                {i18n.t('CRM.SALE_TITLE')}
              </Text>
              {required.map(field => (
                <CrmField
                  key={field}
                  label={i18n.t(SALE_LABEL[field])}
                  value={saleDraft[field] ?? ''}
                  keyboardType={
                    field === 'value'
                      ? 'decimal-pad'
                      : field === 'mobile_phone'
                        ? 'phone-pad'
                        : 'default'
                  }
                  onChangeText={value => setSaleDraft(current => ({ ...current, [field]: value }))}
                />
              ))}
              <Button
                text={i18n.t('CRM.CONFIRM_MOVE')}
                isLoading={saving}
                handlePress={() => void confirmMove(target.id)}
              />
            </View>
          ) : null}

          {decision?.kind === 'lost' && target ? (
            <View style={tailwind.style('mt-4')}>
              <Text
                style={[
                  tailwind.style('text-base font-inter-medium-24 mb-2'),
                  { color: palette.ink },
                ]}>
                {i18n.t('CRM.LOST_TITLE')}
              </Text>
              <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                style={tailwind.style('mb-3')}>
                <View style={tailwind.style('flex-row')}>
                  {LOSS_REASONS.map(reason => (
                    <FilterChip
                      key={reason}
                      label={i18n.t(`SIDE_PANEL.LOSS.${reason.toUpperCase()}`)}
                      selected={reason === lostReason}
                      onPress={() => setLostReason(reason)}
                    />
                  ))}
                </View>
              </ScrollView>
              <CrmField
                label={i18n.t('SIDE_PANEL.LOST_NOTES')}
                value={lostNotes}
                onChangeText={setLostNotes}
                multiline
              />
              <Button
                text={i18n.t('CRM.CONFIRM_MOVE')}
                isLoading={saving}
                handlePress={() => void confirmMove(target.id)}
              />
            </View>
          ) : null}

          <Text
            style={[tailwind.style('text-base font-inter-medium-24 mt-6'), { color: palette.ink }]}>
            {i18n.t('CRM.NOTE')}
          </Text>
          <CrmField label={i18n.t('CRM.NOTE')} value={note} onChangeText={setNote} multiline />
          <Button
            text={i18n.t('CRM.SAVE')}
            variant="secondary"
            isLoading={saving}
            handlePress={() => void saveNote()}
          />

          <Text
            style={[tailwind.style('text-base font-inter-medium-24 mt-6'), { color: palette.ink }]}>
            {i18n.t('CRM.SCHEDULE')}
          </Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => setShowClock(true)}
            style={tailwind.style('mb-3')}>
            <Text
              style={[tailwind.style('text-base font-inter-normal-20'), { color: palette.ink }]}>
              {formatStamp(scheduledAt.toISOString())}
            </Text>
          </Pressable>
          {showClock ? (
            <DateTimePicker
              value={scheduledAt}
              mode="datetime"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(_event, date) => {
                if (Platform.OS !== 'ios') setShowClock(false);
                if (date) setScheduledAt(date);
              }}
            />
          ) : null}
          <CrmField
            label={i18n.t('SIDE_PANEL.PRIVATE_NOTE')}
            value={privateNote}
            onChangeText={setPrivateNote}
          />
          <CrmField
            label={i18n.t('SIDE_PANEL.CUSTOMER_MESSAGE')}
            value={customerMessage}
            onChangeText={setCustomerMessage}
            multiline
          />
          <Button
            text={i18n.t('CRM.SCHEDULE')}
            variant="secondary"
            isLoading={saving}
            handlePress={() => void schedule()}
          />

          <Text
            style={[
              tailwind.style('text-base font-inter-medium-24 mt-6 mb-2'),
              { color: palette.ink },
            ]}>
            {i18n.t('CRM.HISTORY')}
          </Text>
          {opportunity.events.length === 0 ? (
            <Text
              style={[tailwind.style('text-sm font-inter-normal-20'), { color: palette.muted }]}>
              {i18n.t('CRM.HISTORY_EMPTY')}
            </Text>
          ) : (
            opportunity.events.map(event => (
              <View key={event.id} style={tailwind.style('mb-3')}>
                <Text
                  style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
                  {event.userName || event.eventType}
                </Text>
                <Text
                  style={[
                    tailwind.style('text-sm font-inter-normal-20'),
                    { color: palette.muted },
                  ]}>
                  {event.content || event.eventType}
                  {event.createdAt ? ` · ${formatStamp(event.createdAt)}` : ''}
                </Text>
              </View>
            ))
          )}

          <View style={tailwind.style('mt-6')}>
            {opportunity.archivedAt ? (
              <Button
                text={i18n.t('CRM.RESTORE')}
                isLoading={saving}
                handlePress={() => void restore()}
              />
            ) : (
              <Button
                text={i18n.t('CRM.ARCHIVE')}
                isDestructive
                variant="secondary"
                handlePress={archive}
              />
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
};

export default OpportunityScreen;
