import { useTailwind } from '@/theme/useTailwind';
import React, { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, View } from 'react-native';

import { useChatWindowContext } from '@/context';
import i18n from '@/i18n';
import { showToast } from '@/utils/toastUtils';

import {
  PanelEmpty,
  PanelHeader,
  PanelSpinner,
  OutlineAction,
  panelErrorText,
} from './PanelChrome';
import { CircleGlyph, SparkleGlyph } from './sidePanelIcons';
import {
  fetchSalesMethodChecklist,
  resetSalesMethodChecklist,
  toggleSalesMethodStep,
  triggerSalesMethodAi,
} from './sidePanelApi';
import { subscribeSalesMethodUpdated } from './sidePanelEvents';
import {
  checklistHasDetails,
  completedChecklistCount,
  normalizeChecklist,
  selectableChecklistItems,
} from './sidePanelLogic';
import type { ChecklistStep, SalesMethodChecklist } from './sidePanelTypes';

type SalesMethodPanelProps = { onClose: () => void };

export const SalesMethodPanel = ({ onClose }: SalesMethodPanelProps) => {
  const tailwind = useTailwind();
  const { conversationId } = useChatWindowContext();
  const [checklist, setChecklist] = useState<SalesMethodChecklist | null>(null);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [aiAction, setAiAction] = useState<'fill_with_ai' | 'evaluate_with_ai' | null>(null);
  const [dismissedMessage, setDismissedMessage] = useState('');
  const [selectedMethodId, setSelectedMethodId] = useState<number | null>(null);

  const load = useCallback(
    async (salesMethodId?: number) => {
      setLoading(true);
      try {
        const next = normalizeChecklist(
          await fetchSalesMethodChecklist(conversationId, salesMethodId),
        );
        setChecklist(next);
        setDismissedMessage('');
      } catch (error) {
        showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.SALES_METHOD_LOAD_ERROR')) });
        setChecklist(normalizeChecklist(null));
      } finally {
        setLoading(false);
      }
    },
    [conversationId],
  );

  useEffect(() => {
    load();
  }, [load]);

  useEffect(
    () =>
      subscribeSalesMethodUpdated(updatedConversationId => {
        if (updatedConversationId === null || updatedConversationId === conversationId) load();
      }),
    [conversationId, load],
  );

  const toggleStep = async (step: ChecklistStep) => {
    if (!checklist || checklist.status !== 'active' || updatingId) return;
    const completed = !step.completed;
    setUpdatingId(step.id);
    try {
      const next = normalizeChecklist(
        await toggleSalesMethodStep(conversationId, step.id, completed),
      );
      setChecklist(next);
      if (completed && step.actions?.length) {
        showToast({ message: i18n.t('SIDE_PANEL.ACTIONS_EXECUTED') });
      }
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.SALES_METHOD_UPDATE_ERROR')) });
    } finally {
      setUpdatingId(null);
    }
  };

  const runAi = async (actionType: 'fill_with_ai' | 'evaluate_with_ai') => {
    setAiAction(actionType);
    try {
      await triggerSalesMethodAi(conversationId, actionType);
      showToast({ message: i18n.t('SIDE_PANEL.AI_STARTED') });
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.AI_ERROR')) });
    } finally {
      setAiAction(null);
    }
  };

  const confirmReset = () => {
    if (!checklist?.salesMethodId) return;
    Alert.alert(i18n.t('SIDE_PANEL.RESET'), i18n.t('SIDE_PANEL.RESET_CONFIRM'), [
      { text: i18n.t('SIDE_PANEL.CANCEL'), style: 'cancel' },
      {
        text: i18n.t('SIDE_PANEL.RESET'),
        onPress: () => {
          resetSalesMethodChecklist(conversationId, checklist.salesMethodId as number)
            .then(next => {
              setChecklist(normalizeChecklist(next));
              setExpanded({});
              showToast({ message: i18n.t('SIDE_PANEL.RESET_DONE') });
            })
            .catch(error => {
              showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.RESET_ERROR')) });
            });
        },
      },
    ]);
  };

  const header = <PanelHeader title={i18n.t('SIDE_PANEL.SALES_METHOD')} onClose={onClose} />;

  if (loading || !checklist) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        {header}
        <PanelSpinner />
      </View>
    );
  }

  if (!checklist.available) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        {header}
        <PanelEmpty
          title={i18n.t('SIDE_PANEL.SALES_METHOD_EMPTY')}
          body={i18n.t('SIDE_PANEL.SALES_METHOD_EMPTY_BODY')}
        />
        <View style={tailwind.style('px-4 pb-8 gap-2')}>
          {checklist.availableMethods.map(method => (
            <Pressable
              key={method.id}
              onPress={() => setSelectedMethodId(method.id)}
              style={tailwind.style(
                'px-3 py-3 rounded-xl border',
                selectedMethodId === method.id ? 'border-blue-800 bg-blue-50' : 'border-blackA-A3',
              )}>
              <Text style={tailwind.style('text-sm text-gray-950')}>{method.name}</Text>
            </Pressable>
          ))}
          <OutlineAction
            label={i18n.t('SIDE_PANEL.START_METHOD')}
            disabled={!selectedMethodId}
            onPress={() => selectedMethodId && load(selectedMethodId)}
          />
        </View>
      </View>
    );
  }

  const total = selectableChecklistItems(checklist.checklist).length;
  const completed = completedChecklistCount(checklist.checklist);
  const aiMessage =
    checklist.aiMessage && checklist.aiMessage !== dismissedMessage ? checklist.aiMessage : '';
  const teal = '#0F766E';
  const muted = tailwind.color('text-gray-600');

  const renderItem = (step: ChecklistStep, nested = false) => {
    const label = step.title || step.text || '';
    const open = expanded[step.id];
    return (
      <View
        key={step.id}
        style={tailwind.style(nested ? 'pl-4' : 'py-2 border-b border-blackA-A3')}>
        <View style={tailwind.style('flex-row items-center gap-2')}>
          <Pressable
            onPress={() => toggleStep(step)}
            disabled={checklist.status !== 'active' || updatingId === step.id}
            accessibilityLabel={label}>
            <CircleGlyph color={step.completed ? teal : muted} filled={!!step.completed} />
          </Pressable>
          <Pressable
            style={tailwind.style('flex-1 flex-row items-center')}
            onPress={() => setExpanded(current => ({ ...current, [step.id]: !current[step.id] }))}>
            <Text
              style={tailwind.style(
                'flex-1 text-sm text-gray-950',
                step.completed ? 'line-through text-gray-700' : '',
              )}>
              {label}
            </Text>
            {checklistHasDetails(step) ? (
              <Text style={tailwind.style('text-gray-700')}>{open ? '˄' : '˅'}</Text>
            ) : null}
          </Pressable>
        </View>
        {open && checklistHasDetails(step) ? (
          <View style={tailwind.style('pl-8 pt-2 gap-2')}>
            {step.guidance || step.description ? (
              <Text style={tailwind.style('text-xs leading-5 text-gray-700')}>
                {step.guidance || step.description}
              </Text>
            ) : null}
            {step.checklist?.map(item => renderItem(item, true))}
          </View>
        ) : null}
      </View>
    );
  };

  return (
    <View style={tailwind.style('flex-1 bg-white')}>
      {header}
      <View
        style={tailwind.style(
          'flex-row items-center justify-between px-4 py-3 border-b border-blackA-A3',
        )}>
        <Text
          numberOfLines={1}
          style={tailwind.style('flex-1 text-sm font-inter-medium-24 text-gray-950')}>
          {checklist.methodName}
        </Text>
        <Text style={tailwind.style('text-xs text-gray-700')}>
          {i18n.t('SIDE_PANEL.PROGRESS', { completed, total })}
        </Text>
        <Pressable onPress={confirmReset} hitSlop={8} style={tailwind.style('ml-2')}>
          <Text style={tailwind.style('text-base text-gray-800')}>↻</Text>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={tailwind.style('px-4 pb-10')}>
        <View style={tailwind.style('items-center py-3')}>
          <OutlineAction
            label={i18n.t('SIDE_PANEL.FILL_WITH_AI')}
            disabled={aiAction !== null || checklist.aiActions?.fillWithAiConfigured === false}
            onPress={() => runAi('fill_with_ai')}
            icon={<SparkleGlyph />}
          />
          {aiMessage ? (
            <View style={tailwind.style('mt-3 p-3 rounded-xl bg-gray-100')}>
              <Pressable
                onPress={() => setDismissedMessage(aiMessage)}
                style={tailwind.style('self-end')}>
                <Text style={tailwind.style('text-xs text-gray-700')}>
                  {i18n.t('SIDE_PANEL.DISMISS')}
                </Text>
              </Pressable>
              <Text style={tailwind.style('text-xs leading-5 text-gray-800')}>{aiMessage}</Text>
            </View>
          ) : null}
        </View>
        {checklist.checklist.map(step => renderItem(step))}
        <View style={tailwind.style('items-center py-4')}>
          <OutlineAction
            label={i18n.t('SIDE_PANEL.EVALUATE_WITH_AI')}
            disabled={aiAction !== null || checklist.aiActions?.evaluateWithAiConfigured === false}
            onPress={() => runAi('evaluate_with_ai')}
            icon={<SparkleGlyph />}
          />
        </View>
        {checklist.history.length ? (
          <View style={tailwind.style('pt-2 border-t border-blackA-A3')}>
            <Text style={tailwind.style('text-xs font-inter-medium-24 text-gray-700 mb-2')}>
              {i18n.t('SIDE_PANEL.HISTORY')}
            </Text>
            {checklist.history.map(run => (
              <Text key={run.id} style={tailwind.style('text-xs text-gray-800 py-1')}>
                {run.methodName} · {run.status}
              </Text>
            ))}
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
};
