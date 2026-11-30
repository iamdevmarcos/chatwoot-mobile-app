import { useTailwind } from '@/theme/useTailwind';
import DateTimePicker from '@react-native-community/datetimepicker';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Text, TextInput, View } from 'react-native';

import { useChatWindowContext } from '@/context';
import { useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectUser } from '@/store/auth/authSelectors';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { showToast } from '@/utils/toastUtils';

import {
  OutlineAction,
  PanelEmpty,
  PanelHeader,
  PanelSpinner,
  panelErrorText,
} from './PanelChrome';
import {
  createOpportunity,
  deleteScheduledAction,
  executeScheduledAction,
  fetchCommercialSidebar,
  moveOpportunityToColumn,
  saveScheduledAction,
  updateOpportunityTitle,
} from './sidePanelApi';
import { subscribeCommercialUpdated } from './sidePanelEvents';
import {
  customerMessageOutsideWindow,
  formatStamp,
  isGiaStageLocked,
  isLostStage,
  isSaleLocked,
  isSaleStage,
  LOSS_REASONS,
  phaseColor,
  normalizeCommercialSidebar,
  primaryConversation,
  saleFieldsForStage,
  sortScheduledActions,
  stagesForBoard,
} from './sidePanelLogic';
import type {
  CommercialSidebar,
  KanbanStage,
  LossReason,
  Opportunity,
  SaleFieldKey,
  ScheduledAction,
} from './sidePanelTypes';

type CommercialActionsPanelProps = { onClose: () => void };

const DAY_MS = 24 * 60 * 60 * 1000;
const SALE_LABEL: Record<SaleFieldKey, string> = {
  full_name: 'SIDE_PANEL.SALE_FULL_NAME',
  document: 'SIDE_PANEL.SALE_DOCUMENT',
  mobile_phone: 'SIDE_PANEL.SALE_PHONE',
  invoice_number: 'SIDE_PANEL.SALE_INVOICE',
  value: 'SIDE_PANEL.SALE_VALUE',
  product: 'SIDE_PANEL.SALE_PRODUCT',
};

const futureDate = () => new Date(Date.now() + DAY_MS);

export const CommercialActionsPanel = ({ onClose }: CommercialActionsPanelProps) => {
  const tailwind = useTailwind();
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const isAdmin = useAppSelector(selectUser)?.role === 'administrator';
  const contactId = conversation?.meta?.sender?.id;
  const [sidebar, setSidebar] = useState<CommercialSidebar | null>(null);
  const [loading, setLoading] = useState(true);
  const [pickingStage, setPickingStage] = useState(false);
  const [openStageId, setOpenStageId] = useState<number | null>(null);
  const [saleTarget, setSaleTarget] = useState<{
    opportunity: Opportunity;
    stage: KanbanStage;
  } | null>(null);
  const [saleDraft, setSaleDraft] = useState<Partial<Record<SaleFieldKey, string>>>({});
  const [lostReason, setLostReason] = useState<LossReason>('price');
  const [lostNotes, setLostNotes] = useState('');
  const [titleDrafts, setTitleDrafts] = useState<Record<number, string>>({});
  const [scheduleFor, setScheduleFor] = useState<Opportunity | null>(null);
  const [editingAction, setEditingAction] = useState<ScheduledAction | null>(null);
  const [scheduledAt, setScheduledAt] = useState(futureDate);
  const [showPicker, setShowPicker] = useState(false);
  const [privateNote, setPrivateNote] = useState('');
  const [customerMessage, setCustomerMessage] = useState('');
  const [reopen, setReopen] = useState(true);

  const load = useCallback(async () => {
    try {
      setSidebar(normalizeCommercialSidebar(await fetchCommercialSidebar(conversationId)));
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.COMMERCIAL_LOAD_ERROR')) });
      setSidebar(normalizeCommercialSidebar(null));
    } finally {
      setLoading(false);
    }
  }, [conversationId]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(
    () =>
      subscribeCommercialUpdated(updatedConversationId => {
        if (updatedConversationId === null || updatedConversationId === conversationId) load();
      }),
    [conversationId, load],
  );

  const createInStage = async (stage: KanbanStage) => {
    if (!contactId || isGiaStageLocked(stage, isAdmin)) return;
    try {
      await createOpportunity(contactId, conversationId, stage.id);
      setPickingStage(false);
      showToast({ message: i18n.t('SIDE_PANEL.OPPORTUNITY_CREATED', { stage: stage.name }) });
      await load();
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.OPPORTUNITY_CREATE_ERROR')) });
    }
  };

  const moveTo = async (opportunity: Opportunity, stage: KanbanStage) => {
    if (isSaleLocked(opportunity, isAdmin) || isGiaStageLocked(stage, isAdmin)) return;
    if (stage.id === opportunity.stage.id) {
      setOpenStageId(null);
      return;
    }
    if (isSaleStage(stage) || isLostStage(stage)) {
      setSaleTarget({ opportunity, stage });
      setSaleDraft({});
      setLostNotes('');
      setOpenStageId(null);
      return;
    }
    try {
      await moveOpportunityToColumn(opportunity.id, stage.id);
      setOpenStageId(null);
      await load();
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.OPPORTUNITY_MOVE_ERROR')) });
    }
  };

  const confirmTransition = async () => {
    if (!saleTarget) return;
    const { opportunity, stage } = saleTarget;
    try {
      if (isLostStage(stage)) {
        if (lostReason === 'other' && !lostNotes.trim()) {
          showToast({ message: i18n.t('SIDE_PANEL.LOST_NOTES_REQUIRED') });
          return;
        }
        await moveOpportunityToColumn(opportunity.id, stage.id, {
          lost: { reason: lostReason, notes: lostNotes.trim() },
        });
      } else {
        const fields = saleFieldsForStage(stage);
        const missing = fields.find(field => !saleDraft[field]?.trim());
        if (missing) {
          showToast({ message: i18n.t('SIDE_PANEL.SALE_FIELD_REQUIRED') });
          return;
        }
        await moveOpportunityToColumn(opportunity.id, stage.id, { sale: saleDraft });
      }
      setSaleTarget(null);
      await load();
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.OPPORTUNITY_MOVE_ERROR')) });
    }
  };

  const saveTitle = async (opportunity: Opportunity) => {
    const title = (titleDrafts[opportunity.id] ?? opportunity.title ?? '').trim();
    if (title === (opportunity.title || '')) return;
    try {
      await updateOpportunityTitle(opportunity.id, title);
      await load();
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.OPPORTUNITY_UPDATE_ERROR')) });
    }
  };

  const openSchedule = (opportunity: Opportunity, action?: ScheduledAction) => {
    setScheduleFor(opportunity);
    setEditingAction(action ?? null);
    setScheduledAt(action ? new Date(action.scheduledAt) : futureDate());
    setPrivateNote(action?.privateNote || '');
    setCustomerMessage(action?.customerMessage || '');
    setReopen(action?.reopenConversation !== false);
  };

  const saveSchedule = async () => {
    if (!scheduleFor) return;
    if (!privateNote.trim() && !customerMessage.trim()) {
      showToast({ message: i18n.t('SIDE_PANEL.SCHEDULE_EMPTY') });
      return;
    }
    if (
      sidebar &&
      customerMessageOutsideWindow({
        isWhatsappCloud: sidebar.isWhatsappCloud,
        message: customerMessage,
        scheduledAt: scheduledAt.toISOString(),
        expiresAt: sidebar.whatsappWindowExpiresAt,
      })
    ) {
      showToast({ message: i18n.t('SIDE_PANEL.WHATSAPP_WINDOW') });
      return;
    }
    try {
      await saveScheduledAction(scheduleFor.id, conversationId, {
        id: editingAction?.id,
        scheduledAt: scheduledAt.toISOString(),
        privateNote: privateNote.trim(),
        customerMessage: customerMessage.trim(),
        reopenConversation: reopen,
      });
      setScheduleFor(null);
      showToast({ message: i18n.t('SIDE_PANEL.SCHEDULE_SAVED') });
      await load();
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.SCHEDULE_SAVE_ERROR')) });
    }
  };

  const removeSchedule = (opportunityId: number, action: ScheduledAction) => {
    Alert.alert(i18n.t('SIDE_PANEL.DELETE'), i18n.t('SIDE_PANEL.SCHEDULE_DELETE_CONFIRM'), [
      { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SIDE_PANEL.DELETE'),
        style: 'destructive',
        onPress: () => {
          deleteScheduledAction(opportunityId, action.id)
            .then(load)
            .catch(error => {
              showToast({
                message: panelErrorText(error, i18n.t('SIDE_PANEL.SCHEDULE_DELETE_ERROR')),
              });
            });
        },
      },
    ]);
  };

  const header = <PanelHeader title={i18n.t('SIDE_PANEL.COMMERCIAL')} onClose={onClose} />;

  if (loading || !sidebar) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        {header}
        <PanelSpinner />
      </View>
    );
  }

  if (saleTarget) {
    const lost = isLostStage(saleTarget.stage);
    const fields = saleFieldsForStage(saleTarget.stage);
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        <PanelHeader
          title={saleTarget.stage.name}
          onClose={onClose}
          onBack={() => setSaleTarget(null)}
        />
        <ScrollView contentContainerStyle={tailwind.style('px-4 py-4 gap-3')}>
          {lost ? (
            <>
              {LOSS_REASONS.map(reason => (
                <Pressable key={reason} onPress={() => setLostReason(reason)}>
                  <Text
                    style={tailwind.style(
                      'text-sm py-1',
                      lostReason === reason ? 'text-blue-800' : 'text-gray-950',
                    )}>
                    {i18n.t(`SIDE_PANEL.LOSS.${reason.toUpperCase()}`)}
                  </Text>
                </Pressable>
              ))}
              <TextInput
                value={lostNotes}
                onChangeText={setLostNotes}
                placeholder={i18n.t('SIDE_PANEL.LOST_NOTES')}
                style={tailwind.style('h-20 px-3 py-2 rounded-lg bg-gray-100 text-gray-950')}
                multiline
              />
            </>
          ) : (
            fields.map(field => (
              <TextInput
                key={field}
                value={saleDraft[field] || ''}
                onChangeText={value => setSaleDraft(current => ({ ...current, [field]: value }))}
                placeholder={i18n.t(SALE_LABEL[field])}
                keyboardType={field === 'value' || field === 'mobile_phone' ? 'numeric' : 'default'}
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
            ))
          )}
          <OutlineAction label={i18n.t('SIDE_PANEL.SAVE')} onPress={confirmTransition} />
        </ScrollView>
      </View>
    );
  }

  if (scheduleFor) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        <PanelHeader
          title={i18n.t('SIDE_PANEL.SCHEDULE')}
          onClose={onClose}
          onBack={() => setScheduleFor(null)}
        />
        <ScrollView contentContainerStyle={tailwind.style('px-4 py-4 gap-3')}>
          <Pressable onPress={() => setShowPicker(true)} style={tailwind.style('py-2')}>
            <Text style={tailwind.style('text-sm text-gray-950')}>
              {formatStamp(scheduledAt.toISOString())}
            </Text>
          </Pressable>
          {showPicker ? (
            <DateTimePicker
              value={scheduledAt}
              mode="datetime"
              display={Platform.OS === 'ios' ? 'inline' : 'default'}
              onChange={(_event, date) => {
                if (Platform.OS !== 'ios') setShowPicker(false);
                if (date) setScheduledAt(date);
              }}
            />
          ) : null}
          <TextInput
            value={privateNote}
            onChangeText={setPrivateNote}
            placeholder={i18n.t('SIDE_PANEL.PRIVATE_NOTE')}
            multiline
            style={tailwind.style('min-h-[72px] px-3 py-2 rounded-lg bg-gray-100 text-gray-950')}
          />
          <TextInput
            value={customerMessage}
            onChangeText={setCustomerMessage}
            placeholder={i18n.t('SIDE_PANEL.CUSTOMER_MESSAGE')}
            multiline
            style={tailwind.style('min-h-[72px] px-3 py-2 rounded-lg bg-gray-100 text-gray-950')}
          />
          <Pressable onPress={() => setReopen(current => !current)}>
            <Text style={tailwind.style('text-sm text-gray-950')}>
              {reopen ? '☑' : '☐'} {i18n.t('SIDE_PANEL.REOPEN')}
            </Text>
          </Pressable>
          <OutlineAction label={i18n.t('SIDE_PANEL.SAVE')} onPress={saveSchedule} />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={tailwind.style('flex-1 bg-white')}>
      {header}
      <View style={tailwind.style('px-4 py-3')}>
        <OutlineAction
          label={i18n.t('SIDE_PANEL.ADD_OPPORTUNITY')}
          onPress={() => setPickingStage(current => !current)}
        />
        {pickingStage ? (
          <View style={tailwind.style('mt-2')}>
            {sidebar.stages.length ? (
              sidebar.stages.map(stage => {
                const locked = isGiaStageLocked(stage, isAdmin);
                return (
                  <Pressable key={stage.id} disabled={locked} onPress={() => createInStage(stage)}>
                    <Text
                      style={tailwind.style(
                        'text-sm py-2',
                        locked ? 'text-gray-600' : 'text-gray-950',
                      )}>
                      {stage.boardName} · {stage.name}
                    </Text>
                  </Pressable>
                );
              })
            ) : (
              <Text style={tailwind.style('text-xs text-gray-700')}>
                {i18n.t('SIDE_PANEL.STAGES_EMPTY')}
              </Text>
            )}
          </View>
        ) : null}
      </View>
      {sidebar.opportunities.length ? (
        <ScrollView contentContainerStyle={tailwind.style('px-3 pb-10 gap-3')}>
          {sidebar.opportunities.map(opportunity => {
            const assignee = primaryConversation(opportunity)?.assignee?.name;
            const stages = stagesForBoard(sidebar.stages, opportunity.stage.boardId);
            const actions = sortScheduledActions(opportunity.scheduledActions ?? []);
            return (
              <View
                key={opportunity.id}
                style={tailwind.style('rounded-2xl border border-blackA-A3 p-3 bg-white')}>
                <Pressable
                  disabled={isSaleLocked(opportunity, isAdmin)}
                  onPress={() =>
                    setOpenStageId(current => (current === opportunity.id ? null : opportunity.id))
                  }
                  style={tailwind.style(
                    'flex-row items-center justify-between bg-gray-100 rounded-xl px-3 py-2',
                  )}>
                  <View style={tailwind.style('flex-row items-center gap-2')}>
                    <View
                      style={{
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: phaseColor(opportunity.stage.color),
                      }}
                    />
                    <Text style={tailwind.style('text-sm text-gray-950')}>
                      {opportunity.stage.name}
                    </Text>
                  </View>
                  <Text style={tailwind.style('text-gray-700')}>˅</Text>
                </Pressable>
                {openStageId === opportunity.id
                  ? stages.map(stage => (
                      <Pressable
                        key={stage.id}
                        onPress={() => moveTo(opportunity, stage)}
                        style={tailwind.style('py-2 px-2')}>
                        <Text style={tailwind.style('text-sm text-gray-950')}>{stage.name}</Text>
                      </Pressable>
                    ))
                  : null}
                <Text style={tailwind.style('mt-3 text-base font-inter-medium-24 text-gray-950')}>
                  {opportunity.name}
                </Text>
                <TextInput
                  value={titleDrafts[opportunity.id] ?? opportunity.title ?? ''}
                  onChangeText={title =>
                    setTitleDrafts(current => ({ ...current, [opportunity.id]: title }))
                  }
                  onEndEditing={() => saveTitle(opportunity)}
                  placeholder={i18n.t('SIDE_PANEL.OPPORTUNITY_TITLE')}
                  placeholderTextColor={tailwind.color('text-gray-700')}
                  style={tailwind.style('text-sm text-gray-800 py-1')}
                />
                <View style={tailwind.style('flex-row flex-wrap gap-1 mt-1')}>
                  {opportunity.labels?.map(label => (
                    <View
                      key={String(label.id)}
                      style={tailwind.style('px-2 py-0.5 rounded-md bg-gray-100')}>
                      <Text style={tailwind.style('text-xs text-gray-800')}>{label.title}</Text>
                    </View>
                  ))}
                </View>
                <Text style={tailwind.style('mt-2 text-xs text-gray-700')}>
                  {formatStamp(opportunity.createdAt)}
                </Text>
                {assignee ? (
                  <Text style={tailwind.style('mt-1 text-xs text-gray-800')}>{assignee}</Text>
                ) : null}
                {actions.map(action => (
                  <View
                    key={action.id}
                    style={tailwind.style('flex-row items-center justify-between mt-2')}>
                    <Pressable
                      onPress={() => openSchedule(opportunity, action)}
                      style={tailwind.style('flex-1')}>
                      <Text style={tailwind.style('text-xs text-gray-800')}>
                        {formatStamp(action.scheduledAt)}
                        {action.failureReason ? ` · ${action.failureReason}` : ''}
                      </Text>
                    </Pressable>
                    <Pressable
                      onPress={() =>
                        executeScheduledAction(opportunity.id, action.id)
                          .then(() => {
                            showToast({ message: i18n.t('SIDE_PANEL.SCHEDULE_STARTED') });
                            return load();
                          })
                          .catch(error => {
                            showToast({
                              message: panelErrorText(
                                error,
                                i18n.t('SIDE_PANEL.SCHEDULE_EXECUTE_ERROR'),
                              ),
                            });
                          })
                      }
                      style={tailwind.style('px-2')}>
                      <Text style={tailwind.style('text-xs text-blue-800')}>
                        {i18n.t('SIDE_PANEL.RUN')}
                      </Text>
                    </Pressable>
                    <Pressable onPress={() => removeSchedule(opportunity.id, action)}>
                      <Text style={tailwind.style('text-xs text-ruby-800')}>
                        {i18n.t('SIDE_PANEL.DELETE')}
                      </Text>
                    </Pressable>
                  </View>
                ))}
                <Pressable onPress={() => openSchedule(opportunity)} style={tailwind.style('mt-3')}>
                  <Text style={tailwind.style('text-sm font-inter-medium-24 text-green-800')}>
                    {i18n.t('SIDE_PANEL.ADD_SCHEDULE')}
                  </Text>
                </Pressable>
              </View>
            );
          })}
        </ScrollView>
      ) : (
        <PanelEmpty title={i18n.t('SIDE_PANEL.COMMERCIAL_EMPTY')} />
      )}
    </View>
  );
};
