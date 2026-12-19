import React, { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { assignableAgentActions } from '@/store/assignable-agent/assignableAgentActions';
import { selectAssignableAgentsByInboxId } from '@/store/assignable-agent/assignableAgentSelectors';
import { selectUserId } from '@/store/auth/authSelectors';
import { selectAllInboxes } from '@/store/inbox/inboxSelectors';
import { labelActions } from '@/store/label/labelActions';
import { selectAllLabels } from '@/store/label/labelSelectors';
import { teamActions } from '@/store/team/teamActions';
import { selectAllTeams } from '@/store/team/teamSelectors';

import { emptyAdvancedFilters } from '../crmModel';
import type { KanbanAdvancedFilters } from '../crmTypes';
import { CloseIcon } from './crmIcons';
import { CRM_TONES } from './crmUi';

const WAITING = [1, 5, 15, 30, 60];
const STATUSES = ['open', 'pending', 'snoozed', 'resolved'] as const;

const Choice = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected: boolean;
  onPress: () => void;
}) => {
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        minHeight: 44,
        borderRadius: 12,
        paddingHorizontal: 12,
        marginBottom: 8,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: selected ? palette.ink : palette.field,
      }}>
      <Text
        numberOfLines={1}
        style={{
          flex: 1,
          color: selected ? palette.canvas : palette.ink,
          fontFamily: 'Inter-400-20',
          fontSize: 15,
        }}>
        {label}
      </Text>
    </Pressable>
  );
};

const Chip = ({
  label,
  selected,
  onPress,
}: {
  label: string;
  selected?: boolean;
  onPress: () => void;
}) => {
  const palette = useChatsPalette();
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={{
        borderRadius: 999,
        paddingHorizontal: 12,
        paddingVertical: 8,
        marginRight: 8,
        marginBottom: 8,
        backgroundColor: selected ? palette.ink : palette.field,
      }}>
      <Text
        style={{
          color: selected ? palette.canvas : '#1D4ED8',
          fontFamily: 'Inter-500-24',
          fontSize: 13,
        }}>
        {label}
      </Text>
    </Pressable>
  );
};

export const KanbanFiltersSheet = ({
  visible,
  inboxId,
  value,
  onClose,
  onApply,
}: {
  visible: boolean;
  inboxId: number;
  value: KanbanAdvancedFilters;
  onClose: () => void;
  onApply: (filters: KanbanAdvancedFilters) => void;
}) => {
  const palette = useChatsPalette();
  const insets = useSafeAreaInsets();
  const dispatch = useAppDispatch();
  const userId = useAppSelector(selectUserId);
  const labels = useAppSelector(selectAllLabels);
  const teams = useAppSelector(selectAllTeams);
  const inboxes = useAppSelector(selectAllInboxes);
  const agents = useAppSelector(state => selectAssignableAgentsByInboxId(state, inboxId, ''));
  const [draft, setDraft] = useState(value);
  const [labelQuery, setLabelQuery] = useState('');
  const [openList, setOpenList] = useState<
    'team' | 'inbox' | 'assignee' | 'conversationTeam' | 'status' | null
  >(null);

  useEffect(() => {
    if (!visible) return;
    setDraft(value);
    setLabelQuery('');
    setOpenList(null);
    void dispatch(labelActions.fetchLabels());
    void dispatch(teamActions.fetchTeams());
    void dispatch(assignableAgentActions.fetchAgents({ inboxIds: [inboxId] }));
  }, [dispatch, inboxId, value, visible]);

  const visibleLabels = labels.filter(label =>
    label.title.toLowerCase().includes(labelQuery.trim().toLowerCase()),
  );
  const toggleLabel = (title: string) => {
    setDraft(current => ({
      ...current,
      labels: current.labels.includes(title)
        ? current.labels.filter(item => item !== title)
        : [...current.labels, title],
    }));
  };
  const preset = (patch: Partial<KanbanAdvancedFilters>) => {
    setDraft(current => ({
      ...current,
      conversationAssigneeId: '',
      conversationTeamId: '',
      conversationStatus: '',
      lastReplyBot: false,
      waitingMinutes: '',
      ...patch,
    }));
  };

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: palette.canvas, paddingTop: insets.top }}>
        <View
          style={{
            minHeight: 56,
            paddingHorizontal: 16,
            flexDirection: 'row',
            alignItems: 'center',
            borderBottomWidth: 1,
            borderBottomColor: palette.hairline,
          }}>
          <Text style={{ flex: 1, color: palette.ink, fontSize: 18, fontFamily: 'Inter-600-20' }}>
            {i18n.t('CRM.FILTERS_TITLE')}
          </Text>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={i18n.t('CRM.CANCEL')}
            onPress={onClose}>
            <CloseIcon color={palette.ink} size={18} />
          </Pressable>
        </View>
        <ScrollView
          contentContainerStyle={{ padding: 16, paddingBottom: 24 }}
          keyboardShouldPersistTaps="handled">
          <Text style={{ color: palette.ink, fontFamily: 'Inter-600-20', marginBottom: 4 }}>
            {i18n.t('CRM.FILTER_LABELS')}
          </Text>
          <Text
            style={{
              color: palette.muted,
              fontSize: 12,
              marginBottom: 8,
              fontFamily: 'Inter-400-20',
            }}>
            {i18n.t('CRM.FILTER_LABELS_HELP')}
          </Text>
          <TextInput
            value={labelQuery}
            onChangeText={setLabelQuery}
            placeholder={i18n.t('CRM.FILTER_LABEL_SEARCH')}
            placeholderTextColor={palette.subtle}
            style={{
              height: 44,
              borderRadius: 12,
              paddingHorizontal: 12,
              marginBottom: 8,
              backgroundColor: palette.field,
              color: palette.ink,
            }}
          />
          {visibleLabels.map(label => {
            const selected = draft.labels.includes(label.title);
            return (
              <Pressable
                key={label.id}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: selected }}
                onPress={() => toggleLabel(label.title)}
                style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
                <View
                  style={{
                    width: 18,
                    height: 18,
                    borderRadius: 4,
                    borderWidth: 1,
                    borderColor: palette.hairline,
                    marginRight: 10,
                    backgroundColor: selected ? palette.ink : 'transparent',
                  }}
                />
                <View
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 4,
                    marginRight: 8,
                    backgroundColor: label.color || palette.muted,
                  }}
                />
                <Text style={{ color: palette.ink, fontFamily: 'Inter-400-20' }}>
                  {label.title}
                </Text>
              </Pressable>
            );
          })}
          {visibleLabels.length === 0 ? (
            <Text style={{ color: palette.muted, textAlign: 'center', marginVertical: 8 }}>
              {i18n.t('CRM.FILTER_NO_LABELS')}
            </Text>
          ) : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 18,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_LINKED_TEAM')}
          </Text>
          <Choice
            label={
              teams.find(team => String(team.id) === draft.teamId)?.name || i18n.t('CRM.FILTER_ALL')
            }
            selected={false}
            onPress={() => setOpenList(openList === 'team' ? null : 'team')}
          />
          {openList === 'team' ? (
            <>
              <Choice
                label={i18n.t('CRM.FILTER_ALL')}
                selected={!draft.teamId}
                onPress={() => {
                  setDraft(current => ({ ...current, teamId: '' }));
                  setOpenList(null);
                }}
              />
              {teams.map(team => (
                <Choice
                  key={team.id}
                  label={team.name}
                  selected={String(team.id) === draft.teamId}
                  onPress={() => {
                    setDraft(current => ({ ...current, teamId: String(team.id) }));
                    setOpenList(null);
                  }}
                />
              ))}
            </>
          ) : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 8,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_LINKED_INBOX')}
          </Text>
          <Choice
            label={
              inboxes.find(inbox => String(inbox.id) === draft.linkedInboxId)?.name ||
              i18n.t('CRM.FILTER_ALL')
            }
            selected={false}
            onPress={() => setOpenList(openList === 'inbox' ? null : 'inbox')}
          />
          {openList === 'inbox'
            ? [
                <Choice
                  key="all"
                  label={i18n.t('CRM.FILTER_ALL')}
                  selected={!draft.linkedInboxId}
                  onPress={() => {
                    setDraft(current => ({ ...current, linkedInboxId: '' }));
                    setOpenList(null);
                  }}
                />,
                ...inboxes.map(inbox => (
                  <Choice
                    key={inbox.id}
                    label={inbox.name}
                    selected={String(inbox.id) === draft.linkedInboxId}
                    onPress={() => {
                      setDraft(current => ({ ...current, linkedInboxId: String(inbox.id) }));
                      setOpenList(null);
                    }}
                  />
                )),
              ]
            : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 8,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_ASSIGNEE')}
          </Text>
          <Choice
            label={
              draft.conversationAssigneeId === 'none'
                ? i18n.t('CRM.FILTER_UNASSIGNED')
                : agents.find(agent => String(agent.id) === draft.conversationAssigneeId)?.name ||
                  i18n.t('CRM.FILTER_ALL')
            }
            selected={false}
            onPress={() => setOpenList(openList === 'assignee' ? null : 'assignee')}
          />
          {openList === 'assignee' ? (
            <>
              <Choice
                label={i18n.t('CRM.FILTER_ALL')}
                selected={!draft.conversationAssigneeId}
                onPress={() => {
                  setDraft(current => ({ ...current, conversationAssigneeId: '' }));
                  setOpenList(null);
                }}
              />
              <Choice
                label={i18n.t('CRM.FILTER_UNASSIGNED')}
                selected={draft.conversationAssigneeId === 'none'}
                onPress={() => {
                  setDraft(current => ({ ...current, conversationAssigneeId: 'none' }));
                  setOpenList(null);
                }}
              />
              {agents
                .filter(agent => agent.id)
                .map(agent => (
                  <Choice
                    key={agent.id}
                    label={agent.name || String(agent.id)}
                    selected={String(agent.id) === draft.conversationAssigneeId}
                    onPress={() => {
                      setDraft(current => ({
                        ...current,
                        conversationAssigneeId: String(agent.id),
                      }));
                      setOpenList(null);
                    }}
                  />
                ))}
            </>
          ) : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 8,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_TEAM')}
          </Text>
          <Choice
            label={
              draft.conversationTeamId === 'none'
                ? i18n.t('CRM.FILTER_NO_TEAM')
                : teams.find(team => String(team.id) === draft.conversationTeamId)?.name ||
                  i18n.t('CRM.FILTER_ALL')
            }
            selected={false}
            onPress={() => setOpenList(openList === 'conversationTeam' ? null : 'conversationTeam')}
          />
          {openList === 'conversationTeam' ? (
            <>
              <Choice
                label={i18n.t('CRM.FILTER_ALL')}
                selected={!draft.conversationTeamId}
                onPress={() => {
                  setDraft(current => ({ ...current, conversationTeamId: '' }));
                  setOpenList(null);
                }}
              />
              <Choice
                label={i18n.t('CRM.FILTER_NO_TEAM')}
                selected={draft.conversationTeamId === 'none'}
                onPress={() => {
                  setDraft(current => ({ ...current, conversationTeamId: 'none' }));
                  setOpenList(null);
                }}
              />
              {teams.map(team => (
                <Choice
                  key={team.id}
                  label={team.name}
                  selected={String(team.id) === draft.conversationTeamId}
                  onPress={() => {
                    setDraft(current => ({ ...current, conversationTeamId: String(team.id) }));
                    setOpenList(null);
                  }}
                />
              ))}
            </>
          ) : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 8,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_STATUS')}
          </Text>
          <Choice
            label={
              draft.conversationStatus
                ? i18n.t(`CRM.FILTER_STATUS_${draft.conversationStatus.toUpperCase()}`)
                : i18n.t('CRM.FILTER_ALL')
            }
            selected={false}
            onPress={() => setOpenList(openList === 'status' ? null : 'status')}
          />
          {openList === 'status' ? (
            <>
              <Choice
                label={i18n.t('CRM.FILTER_ALL')}
                selected={!draft.conversationStatus}
                onPress={() => {
                  setDraft(current => ({ ...current, conversationStatus: '' }));
                  setOpenList(null);
                }}
              />
              {STATUSES.map(status => (
                <Choice
                  key={status}
                  label={i18n.t(`CRM.FILTER_STATUS_${status.toUpperCase()}`)}
                  selected={draft.conversationStatus === status}
                  onPress={() => {
                    setDraft(current => ({ ...current, conversationStatus: status }));
                    setOpenList(null);
                  }}
                />
              ))}
            </>
          ) : null}

          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-600-20',
              marginTop: 16,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_WAITING_GROUP')}
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            <Chip
              label={i18n.t('CRM.FILTER_MY_WAITING')}
              onPress={() =>
                preset({
                  conversationAssigneeId: userId ? String(userId) : '',
                  waitingMinutes: '1',
                })
              }
            />
            <Chip
              label={i18n.t('CRM.FILTER_ALL_WAITING')}
              onPress={() => preset({ waitingMinutes: '1' })}
            />
            <Chip
              label={i18n.t('CRM.FILTER_UNASSIGNED')}
              onPress={() => preset({ conversationAssigneeId: 'none' })}
            />
            <Chip label={i18n.t('CRM.FILTER_BOT')} onPress={() => preset({ lastReplyBot: true })} />
          </View>
          <Pressable
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.lastReplyBot }}
            onPress={() =>
              setDraft(current => ({ ...current, lastReplyBot: !current.lastReplyBot }))
            }
            style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44 }}>
            <View
              style={{
                width: 18,
                height: 18,
                borderRadius: 4,
                borderWidth: 1,
                borderColor: palette.hairline,
                marginRight: 10,
                backgroundColor: draft.lastReplyBot ? palette.ink : 'transparent',
              }}
            />
            <Text style={{ color: palette.ink, fontFamily: 'Inter-400-20' }}>
              {i18n.t('CRM.FILTER_BOT')}
            </Text>
          </Pressable>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginTop: 8 }}>
            {WAITING.map(minutes => (
              <Chip
                key={minutes}
                label={i18n.t('CRM.FILTER_MINUTES', { minutes })}
                selected={draft.waitingMinutes === String(minutes)}
                onPress={() =>
                  setDraft(current => ({ ...current, waitingMinutes: String(minutes) }))
                }
              />
            ))}
          </View>
          <Text
            style={{
              color: palette.ink,
              fontFamily: 'Inter-500-24',
              marginTop: 8,
              marginBottom: 8,
            }}>
            {i18n.t('CRM.FILTER_WAITING')}
          </Text>
          <TextInput
            value={draft.waitingMinutes}
            onChangeText={waitingMinutes =>
              setDraft(current => ({
                ...current,
                waitingMinutes: waitingMinutes.replace(/\D/g, ''),
              }))
            }
            keyboardType="number-pad"
            placeholder={i18n.t('CRM.FILTER_ALL')}
            placeholderTextColor={palette.subtle}
            style={{
              height: 44,
              borderRadius: 12,
              paddingHorizontal: 12,
              backgroundColor: palette.field,
              color: palette.ink,
            }}
          />
        </ScrollView>
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: 16,
            paddingTop: 12,
            paddingBottom: insets.bottom + 12,
            borderTopWidth: 1,
            borderTopColor: palette.hairline,
          }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => setDraft(emptyAdvancedFilters())}
            style={{ paddingVertical: 12, paddingRight: 16 }}>
            <Text style={{ color: palette.ink, fontFamily: 'Inter-500-24' }}>
              {i18n.t('CRM.FILTER_CLEAR')}
            </Text>
          </Pressable>
          <View style={{ flex: 1 }} />
          <Pressable
            accessibilityRole="button"
            onPress={() => onApply(draft)}
            style={{
              backgroundColor: CRM_TONES.success,
              borderRadius: 12,
              paddingHorizontal: 18,
              paddingVertical: 12,
            }}>
            <Text style={{ color: '#FFFFFF', fontFamily: 'Inter-600-20' }}>
              {i18n.t('CRM.FILTER_APPLY')}
            </Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  );
};
