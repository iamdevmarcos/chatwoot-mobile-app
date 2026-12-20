import { useTailwind } from '@/theme/useTailwind';
import { StackActions } from '@react-navigation/native';
import { NativeStackScreenProps } from '@react-navigation/native-stack';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Sheet, type SheetRef } from '@/components-next/common/sheet/Sheet';
import { GlassCircleButton, HEADER_ICON_COLOR } from '@/components-next/side-toolbar';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import type { CrmStackParamList } from '@/navigation/stack/CrmStack';
import { PageHeader } from '@/navigation/split/PageHeader';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { formatStamp, saleFieldsForStage } from '@/screens/chat-screen/side-panels/sidePanelLogic';
import {
  saveScheduledAction,
  updateOpportunityTitle,
} from '@/screens/chat-screen/side-panels/sidePanelApi';
import type { KanbanStage, LossReason } from '@/screens/chat-screen/side-panels/sidePanelTypes';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';
import { selectInboxById } from '@/store/inbox/inboxSelectors';
import { useHaptic, useTabBarHeight } from '@/utils';
import { showToast } from '@/utils/toastUtils';

import {
  ArchiveIcon,
  CalendarIcon,
  ChatIcon,
  CheckIcon,
  CloseIcon,
  NoteIcon,
  StageIcon,
} from './components/crmIcons';
import { CRM_TONES, CrmButton, CrmMessage, CrmSpinner } from './components/crmUi';
import {
  ConversationRow,
  DetailFields,
  OpportunityAvatar,
  OutcomeButton,
  QuickAction,
  SectionCard,
  StagePill,
  Timeline,
} from './components/OpportunityParts';
import {
  ArchiveSheet,
  DetailsSheet,
  LostSheet,
  NoteSheet,
  SaleSheet,
  ScheduleSheet,
  StageSheet,
  type DetailsDraft,
  type SaleDraft,
  type ScheduleDraft,
} from './components/OpportunitySheets';
import {
  columnStage,
  commercialAmount,
  formatBrl,
  formatMoney,
  hasCrmAdminAccess,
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
import { shortStamp } from './opportunityFace';
import { cloudTemplates, detailsChanged, outcomeColumns, type Outcome } from './opportunityModel';

type Props = NativeStackScreenProps<CrmStackParamList, 'Opportunity'>;

type SheetState =
  | { kind: 'details' }
  | { kind: 'stage'; title: string; onlyIds?: number[] }
  | { kind: 'sale'; stage: KanbanStage }
  | { kind: 'lost'; stage: KanbanStage }
  | { kind: 'schedule' }
  | { kind: 'note' }
  | { kind: 'archive' };

type Transition = { sale: SaleDraft } | { lost: { reason: LossReason; notes: string } };

const SHEET_MAX_HEIGHT = 0.9;

const blockMessage = (reason: 'archived' | 'sale_locked' | 'gia_locked') => {
  if (reason === 'sale_locked') return i18n.t('CRM.MOVE_BLOCKED_SALE');
  if (reason === 'gia_locked') return i18n.t('CRM.MOVE_BLOCKED_GIA');
  return i18n.t('CRM.MOVE_BLOCKED_ARCHIVED');
};

const errorText = (error: unknown, fallback: string) =>
  error instanceof Error ? error.message : i18n.t(fallback);

const OpportunityScreen = ({ navigation, route }: Props) => {
  const { opportunityId, targetStageId } = route.params;
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const tabBarHeight = useTabBarHeight();
  const haptic = useHaptic();
  const account = useAppSelector(selectCurrentUserAccount);
  const user = useAppSelector(selectUser);
  const isAdmin = hasCrmAdminAccess(account?.role, user?.type);
  const [opportunity, setOpportunity] = useState<CrmOpportunity | null>(null);
  const templateConversation =
    opportunity?.conversations.find(item => item.primary) ?? opportunity?.conversations[0];
  const templateInbox = useAppSelector(state =>
    selectInboxById(state, templateConversation?.inboxId || opportunity?.inboxId || -1),
  );
  const [board, setBoard] = useState<KanbanBoard | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [sheet, setSheet] = useState<SheetState | null>(null);
  const sheetRef = useRef<SheetRef>(null);
  const targetHandled = useRef(false);

  const load = useCallback(async () => {
    try {
      setError('');
      const next = await fetchOpportunity(opportunityId);
      setOpportunity(next);
      if (next.inboxId) {
        const boards = await fetchInboxBoards(next.inboxId);
        setBoard(boards.find(item => item.id === next.stage.boardId) ?? boards[0] ?? null);
      }
    } catch (loadError) {
      setError(errorText(loadError, 'CRM.LOAD_ERROR'));
    } finally {
      setLoading(false);
    }
  }, [opportunityId]);

  useEffect(() => {
    void load();
  }, [load]);

  const openSheet = (next: SheetState) => {
    haptic?.();
    setSheet(next);
    sheetRef.current?.present();
  };

  const closeSheet = () => sheetRef.current?.dismiss();

  const move = async (stage: KanbanStage, transition?: Transition) => {
    if (!opportunity) return;
    setSaving(true);
    try {
      const moved = await moveOpportunity(opportunity.id, stage.id, transition);
      setOpportunity(moved);
      closeSheet();
      showToast({ message: i18n.t('CRM.MOVED', { stage: stage.name }) });
    } catch (moveError) {
      showToast({ message: errorText(moveError, 'CRM.MOVE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const pickStage = (stage: KanbanStage) => {
    if (!opportunity) return;
    const decision = resolveMove(opportunity, stage, isAdmin);
    if (decision.kind === 'blocked' && decision.reason) {
      showToast({ message: blockMessage(decision.reason) });
      return;
    }
    if (decision.kind === 'sale' || decision.kind === 'lost') {
      openSheet({ kind: decision.kind, stage });
      return;
    }
    if (decision.kind === 'direct') void move(stage);
  };

  useEffect(() => {
    if (targetHandled.current || !targetStageId || !board || !opportunity) return;
    targetHandled.current = true;
    const column = board.columns.find(item => item.id === targetStageId);
    if (column) pickStage(columnStage(column, board));
  });

  const startOutcome = (outcome: Outcome) => {
    if (!board) return;
    const columns = outcomeColumns(board, outcome);
    if (columns.length === 1) {
      pickStage(columnStage(columns[0], board));
      return;
    }
    openSheet({
      kind: 'stage',
      title: i18n.t(outcome === 'won' ? 'CRM.WON_PICK' : 'CRM.LOST_PICK'),
      onlyIds: columns.map(item => item.id),
    });
  };

  const confirmSale = (stage: KanbanStage, draft: SaleDraft) => {
    const issue = saleDraftIssue(stage, draft, saleFieldsForStage(stage));
    if (issue === 'missing') {
      showToast({ message: i18n.t('SIDE_PANEL.SALE_FIELD_REQUIRED') });
      return;
    }
    if (issue === 'cpf') {
      showToast({ message: i18n.t('CRM.CPF_INVALID') });
      return;
    }
    void move(stage, { sale: draft });
  };

  const confirmLost = (stage: KanbanStage, reason: LossReason, notes: string) => {
    const issue = lostDraftIssue(reason, notes);
    if (issue === 'notes') {
      showToast({ message: i18n.t('SIDE_PANEL.LOST_NOTES_REQUIRED') });
      return;
    }
    if (issue === 'length') {
      showToast({ message: i18n.t('CRM.NOTES_TOO_LONG') });
      return;
    }
    void move(stage, { lost: { reason, notes: notes.trim() } });
  };

  const saveDetails = async (draft: DetailsDraft) => {
    if (!opportunity) return;
    const value = commercialAmount(draft.value);
    if (value === undefined) {
      showToast({ message: i18n.t('CRM.VALUE_INVALID') });
      return;
    }
    if (!detailsChanged(opportunity, { ...draft, value })) {
      closeSheet();
      return;
    }
    setSaving(true);
    try {
      const title = draft.title.trim();
      if (title !== opportunity.title) await updateOpportunityTitle(opportunity.id, title);
      const saved = await updateOpportunityDetails(opportunity.id, {
        product: draft.product,
        service: draft.service,
        value,
      });
      setOpportunity({
        ...saved,
        title,
        events: saved.events.length ? saved.events : opportunity.events,
      });
      closeSheet();
      showToast({ message: i18n.t('CRM.SAVED') });
    } catch (saveError) {
      showToast({ message: errorText(saveError, 'CRM.SAVE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const saveNote = async (text: string) => {
    if (!opportunity) return;
    setSaving(true);
    try {
      await createOpportunityNote(opportunity.id, text.trim());
      closeSheet();
      showToast({ message: i18n.t('CRM.NOTE_SAVED') });
      await load();
    } catch (noteError) {
      showToast({ message: errorText(noteError, 'CRM.NOTE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const schedule = async (draft: ScheduleDraft) => {
    const conversation = opportunity ? primaryConversation(opportunity) : undefined;
    if (!opportunity || !conversation?.displayId) {
      showToast({ message: i18n.t('CRM.NO_CONVERSATION') });
      return;
    }
    setSaving(true);
    try {
      await saveScheduledAction(opportunity.id, conversation.displayId, {
        scheduledAt: draft.date.toISOString(),
        privateNote: draft.privateNote.trim(),
        customerMessage: draft.customerMessage.trim(),
        reopenConversation: true,
        templateParams: draft.templateParams,
      });
      closeSheet();
      showToast({ message: i18n.t('CRM.SCHEDULE_SAVED') });
      await load();
    } catch (scheduleError) {
      showToast({ message: errorText(scheduleError, 'CRM.SCHEDULE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const archive = async () => {
    if (!opportunity) return;
    setSaving(true);
    try {
      await archiveOpportunity(opportunity.id);
      closeSheet();
      showToast({ message: i18n.t('CRM.ARCHIVED_DONE') });
      navigation.goBack();
    } catch (archiveError) {
      showToast({ message: errorText(archiveError, 'CRM.MOVE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const restore = async () => {
    if (!opportunity) return;
    setSaving(true);
    try {
      setOpportunity(await restoreOpportunity(opportunity.id, opportunity.stage.id));
      showToast({ message: i18n.t('CRM.RESTORED') });
    } catch (restoreError) {
      showToast({ message: errorText(restoreError, 'CRM.MOVE_ERROR') });
    } finally {
      setSaving(false);
    }
  };

  const openConversation = (displayId: number) =>
    navigation.dispatch(StackActions.push('ChatScreen', { conversationId: displayId }));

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

  const locale = i18n.locale.replace('_', '-');
  const name = opportunity.name || i18n.t('CRM.NO_NAME');
  const money = formatMoney(opportunity.value, opportunity.currency, locale);
  const conversation = primaryConversation(opportunity);
  const conversations = listedConversations(opportunity);
  const archived = Boolean(opportunity.archivedAt);
  const won = opportunity.status === 'won';
  const canMove = !archived && board !== null;
  const showOutcomes =
    canMove && !won && opportunity.status !== 'lost' && outcomeColumns(board, 'won').length > 0;
  const showLost = showOutcomes && outcomeColumns(board, 'lost').length > 0;
  const iconInk = palette.ink;
  const created = opportunity.createdAt
    ? i18n.t('CRM.CREATED_AT', { date: shortStamp(opportunity.createdAt, locale, ', ') })
    : '';
  const meta = [opportunity.assigneeName || i18n.t('CRM.NO_ASSIGNEE'), created]
    .filter(Boolean)
    .join(' · ');
  const details: { label: string; value: string }[] = [
    { label: i18n.t('CRM.TITLE_FIELD'), value: opportunity.title },
    { label: i18n.t('CRM.VALUE'), value: money },
    { label: i18n.t('CRM.PRODUCT'), value: opportunity.product },
    { label: i18n.t('CRM.SERVICE'), value: opportunity.service },
  ];
  const openDetails = () => openSheet({ kind: 'details' });

  return (
    <View style={[tailwind.style('flex-1'), { backgroundColor: palette.canvas }]}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingTop: insets.top, paddingBottom: tabBarHeight + 32 }}>
        <PageHeader
          title={i18n.t('CRM.OPPORTUNITY')}
          onBack={() => navigation.goBack()}
          right={
            archived ? undefined : (
              <GlassCircleButton
                testID="crm-archive"
                accessibilityLabel={i18n.t('CRM.ARCHIVE')}
                icon={<ArchiveIcon color={HEADER_ICON_COLOR} />}
                onPress={() => openSheet({ kind: 'archive' })}
              />
            )
          }
        />

        {archived ? (
          <View
            style={[
              tailwind.style('mx-4 mb-4 rounded-[20px] p-4'),
              { backgroundColor: CRM_TONES.warningTint },
            ]}>
            <Text style={[tailwind.style('text-sm font-inter-medium-24'), { color: palette.ink }]}>
              {i18n.t('CRM.ARCHIVED_BANNER', { date: formatStamp(opportunity.archivedAt) })}
            </Text>
            <View style={tailwind.style('mt-3')}>
              <CrmButton
                testID="crm-restore"
                label={i18n.t('CRM.RESTORE')}
                busy={saving}
                onPress={() => void restore()}
              />
            </View>
          </View>
        ) : null}

        <View style={tailwind.style('flex-row items-center px-4 mt-1')}>
          <OpportunityAvatar name={name} seed={opportunity.id} size={56} />
          <View style={tailwind.style('flex-1 min-w-0 ml-3.5')}>
            <Text
              numberOfLines={2}
              style={[
                tailwind.style('text-[24px] font-inter-semibold-20'),
                { color: palette.ink },
              ]}>
              {name}
            </Text>
            {meta ? (
              <Text
                numberOfLines={2}
                style={[
                  tailwind.style('text-cxs font-inter-normal-20 mt-0.5'),
                  { color: palette.muted },
                ]}>
                {meta}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={tailwind.style('flex-row flex-wrap items-center px-4 mt-4 gap-2')}>
          <StagePill
            name={opportunity.stage.name}
            color={opportunity.stage.color || palette.check}
            onPress={
              canMove ? () => openSheet({ kind: 'stage', title: i18n.t('CRM.MOVE_TO') }) : undefined
            }
          />
          {money || !archived ? (
            <Pressable
              testID="crm-hero-value"
              accessibilityRole="button"
              accessibilityLabel={money || i18n.t('CRM.ADD_VALUE')}
              disabled={archived}
              onPress={openDetails}
              style={[
                tailwind.style('h-9 px-3.5 rounded-full items-center justify-center'),
                { backgroundColor: CRM_TONES.successTint, opacity: archived ? 0.7 : 1 },
              ]}>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20'),
                  { color: CRM_TONES.success, fontVariant: ['tabular-nums'] },
                ]}>
                {money || i18n.t('CRM.ADD_VALUE')}
              </Text>
            </Pressable>
          ) : null}
          {won ? (
            <View
              style={[
                tailwind.style('h-9 px-3.5 rounded-full items-center justify-center'),
                { backgroundColor: CRM_TONES.successTint },
              ]}>
              <Text
                style={[
                  tailwind.style('text-sm font-inter-semibold-20'),
                  { color: CRM_TONES.success },
                ]}>
                {i18n.t('CRM.SALE_DONE')}
              </Text>
            </View>
          ) : null}
          {opportunity.nextScheduledActionAt ? (
            <View
              style={[
                tailwind.style('h-9 px-3.5 rounded-full flex-row items-center'),
                { backgroundColor: palette.field },
              ]}>
              <CalendarIcon color={palette.muted} size={14} />
              <Text
                style={[
                  tailwind.style('text-sm font-inter-medium-24 ml-1.5'),
                  { color: palette.ink },
                ]}>
                {i18n.t('CRM.NEXT_ACTION', {
                  when: shortStamp(opportunity.nextScheduledActionAt, locale, ', '),
                })}
              </Text>
            </View>
          ) : null}
        </View>

        {archived ? null : (
          <View style={tailwind.style('flex-row px-4 mt-5 gap-2')}>
            <QuickAction
              testID="crm-quick-chat"
              primary
              label={i18n.t('CRM.QUICK_CHAT')}
              icon={<ChatIcon color={CRM_TONES.neonInk} size={22} />}
              disabled={!conversation?.displayId}
              onPress={() => {
                if (conversation?.displayId) openConversation(conversation.displayId);
              }}
            />
            <QuickAction
              testID="crm-quick-schedule"
              label={i18n.t('CRM.QUICK_SCHEDULE')}
              icon={<CalendarIcon color={iconInk} size={22} />}
              disabled={!conversation?.displayId}
              onPress={() => openSheet({ kind: 'schedule' })}
            />
            <QuickAction
              testID="crm-quick-note"
              label={i18n.t('CRM.QUICK_NOTE')}
              icon={<NoteIcon color={iconInk} size={22} />}
              onPress={() => openSheet({ kind: 'note' })}
            />
            <QuickAction
              testID="crm-quick-stage"
              label={i18n.t('CRM.QUICK_STAGE')}
              icon={<StageIcon color={iconInk} size={22} />}
              disabled={!canMove}
              onPress={() => openSheet({ kind: 'stage', title: i18n.t('CRM.MOVE_TO') })}
            />
          </View>
        )}

        {showOutcomes ? (
          <View style={tailwind.style('flex-row px-4 mt-5')}>
            <View style={tailwind.style(showLost ? 'flex-1 mr-2' : 'flex-1')}>
              <OutcomeButton
                testID="crm-outcome-won"
                tone="won"
                label={i18n.t('CRM.WON')}
                icon={<CheckIcon color={CRM_TONES.success} size={18} />}
                onPress={() => startOutcome('won')}
              />
            </View>
            {showLost ? (
              <View style={tailwind.style('flex-1')}>
                <OutcomeButton
                  testID="crm-outcome-lost"
                  tone="lost"
                  label={i18n.t('CRM.LOST')}
                  icon={<CloseIcon color={CRM_TONES.error} size={18} />}
                  onPress={() => startOutcome('lost')}
                />
              </View>
            ) : null}
          </View>
        ) : null}

        <SectionCard
          title={i18n.t('CRM.DETAILS')}
          action={archived ? undefined : i18n.t('CRM.EDIT')}
          onAction={() => openSheet({ kind: 'details' })}>
          <DetailFields items={details} onPress={archived ? undefined : openDetails} />
        </SectionCard>

        <SectionCard title={i18n.t('CRM.CONVERSATIONS')}>
          {conversations.length === 0 ? (
            <Text
              style={[
                tailwind.style('text-sm font-inter-normal-20 p-3.5'),
                { color: palette.muted },
              ]}>
              {i18n.t('CRM.NO_CONVERSATION')}
            </Text>
          ) : (
            conversations.map((item, index) => (
              <ConversationRow
                key={item.id}
                conversation={item}
                last={index === conversations.length - 1}
                onPress={() => openConversation(item.displayId)}
              />
            ))
          )}
        </SectionCard>

        <SectionCard
          title={i18n.t('CRM.HISTORY')}
          action={archived ? undefined : `+ ${i18n.t('CRM.QUICK_NOTE')}`}
          onAction={() => openSheet({ kind: 'note' })}>
          {opportunity.events.length === 0 ? (
            <Text
              style={[
                tailwind.style('text-sm font-inter-normal-20 p-3.5'),
                { color: palette.muted },
              ]}>
              {i18n.t('CRM.HISTORY_EMPTY')}
            </Text>
          ) : (
            <Timeline events={opportunity.events} />
          )}
        </SectionCard>
      </ScrollView>

      <Sheet ref={sheetRef} maxHeight={SHEET_MAX_HEIGHT} onDismiss={() => setSheet(null)}>
        {sheet?.kind === 'details' ? (
          <DetailsSheet
            busy={saving}
            initial={{
              title: opportunity.title,
              product: opportunity.product,
              service: opportunity.service,
              value: opportunity.value === null ? '' : formatBrl(opportunity.value),
            }}
            onSave={draft => void saveDetails(draft)}
          />
        ) : null}
        {sheet?.kind === 'stage' && board ? (
          <StageSheet
            opportunity={opportunity}
            board={board}
            isAdmin={isAdmin}
            title={sheet.title}
            onlyIds={sheet.onlyIds}
            onPick={pickStage}
          />
        ) : null}
        {sheet?.kind === 'sale' ? (
          <SaleSheet
            stage={sheet.stage}
            busy={saving}
            onConfirm={draft => confirmSale(sheet.stage, draft)}
          />
        ) : null}
        {sheet?.kind === 'lost' ? (
          <LostSheet
            stage={sheet.stage}
            busy={saving}
            onConfirm={(reason, notes) => confirmLost(sheet.stage, reason, notes)}
          />
        ) : null}
        {sheet?.kind === 'schedule' ? (
          <ScheduleSheet
            busy={saving}
            now={new Date()}
            whatsappCloud={
              templateConversation?.whatsappCloud === true ||
              templateInbox?.provider === 'whatsapp_cloud'
            }
            windowExpiresAt={templateConversation?.windowExpiresAt ?? null}
            templates={cloudTemplates(
              templateInbox?.messageTemplates,
              templateInbox?.hiddenMessageTemplateIds,
            )}
            onConfirm={draft => void schedule(draft)}
          />
        ) : null}
        {sheet?.kind === 'note' ? (
          <NoteSheet busy={saving} onSave={text => void saveNote(text)} />
        ) : null}
        {sheet?.kind === 'archive' ? (
          <ArchiveSheet name={name} busy={saving} onArchive={() => void archive()} />
        ) : null}
      </Sheet>
    </View>
  );
};

export default OpportunityScreen;
