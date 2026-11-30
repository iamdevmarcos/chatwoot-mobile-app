import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Clipboard from '@react-native-clipboard/clipboard';

import { useChatWindowContext } from '@/context';
import { useAppDispatch, useAppSelector } from '@/hooks';
import i18n from '@/i18n';
import { selectConversationById } from '@/store/conversation/conversationSelectors';
import { setMessageContent } from '@/store/conversation/sendMessageSlice';
import { showToast } from '@/utils/toastUtils';
import { allMessageVariables, replaceMessageVariables } from '@/utils/messageVariableUtils';

import {
  PanelEmpty,
  PanelHeader,
  PanelSpinner,
  OutlineAction,
  panelErrorText,
} from './PanelChrome';
import { fetchPhaseScripts, fetchScriptPhases } from './sidePanelApi';
import {
  fillScriptPlaceholders,
  phaseColor,
  scriptPlaceholders,
  visibleVariableEntries,
} from './sidePanelLogic';
import type { SalesScript, ScriptPhase } from './sidePanelTypes';

type ScriptsPanelProps = { onClose: () => void };

export const ScriptsPanel = ({ onClose }: ScriptsPanelProps) => {
  const tailwind = useTailwind();
  const dispatch = useAppDispatch();
  const { conversationId } = useChatWindowContext();
  const conversation = useAppSelector(state => selectConversationById(state, conversationId));
  const [phases, setPhases] = useState<ScriptPhase[]>([]);
  const [scripts, setScripts] = useState<Record<number, SalesScript[]>>({});
  const [loading, setLoading] = useState(true);
  const [loadingPhaseId, setLoadingPhaseId] = useState<number | null>(null);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [showMenu, setShowMenu] = useState(false);
  const [showVariables, setShowVariables] = useState(false);
  const [pendingScript, setPendingScript] = useState<SalesScript | null>(null);
  const [placeholderValues, setPlaceholderValues] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    fetchScriptPhases()
      .then(next => {
        if (active) setPhases(next);
      })
      .catch(error => {
        if (active)
          showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.SCRIPTS_LOAD_ERROR')) });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const togglePhase = async (phase: ScriptPhase) => {
    if (expandedId === phase.id) {
      setExpandedId(null);
      return;
    }
    setExpandedId(phase.id);
    if (scripts[phase.id]) return;
    setLoadingPhaseId(phase.id);
    try {
      const next = await fetchPhaseScripts(phase.id);
      setScripts(current => ({ ...current, [phase.id]: next }));
    } catch (error) {
      showToast({ message: panelErrorText(error, i18n.t('SIDE_PANEL.SCRIPTS_LOAD_ERROR')) });
    } finally {
      setLoadingPhaseId(null);
    }
  };

  const insert = (content: string) => {
    const variables = conversation ? allMessageVariables({ conversation }) : {};
    const text = replaceMessageVariables({ message: content, variables });
    dispatch(setMessageContent(text));
    onClose();
  };

  const selectScript = (script: SalesScript) => {
    const names = scriptPlaceholders(script.script || '');
    if (!names.length) {
      insert(script.script || '');
      return;
    }
    setPlaceholderValues(Object.fromEntries(names.map(name => [name, ''])));
    setPendingScript(script);
  };

  const copyScript = (script: SalesScript) => {
    Clipboard.setString(script.script || '');
    showToast({ message: i18n.t('SIDE_PANEL.COPIED') });
  };

  const variables = conversation ? allMessageVariables({ conversation }) : {};
  const rows = visibleVariableEntries(variables);
  const placeholders = pendingScript ? scriptPlaceholders(pendingScript.script || '') : [];
  const preview = pendingScript
    ? replaceMessageVariables({
        message: fillScriptPlaceholders(pendingScript.script || '', placeholderValues),
        variables,
      })
    : '';

  if (pendingScript) {
    return (
      <View style={tailwind.style('flex-1 bg-white')}>
        <PanelHeader
          title={i18n.t('SIDE_PANEL.PLACEHOLDERS')}
          onClose={onClose}
          onBack={() => setPendingScript(null)}
        />
        <ScrollView
          contentContainerStyle={tailwind.style('px-4 py-4 gap-3')}
          keyboardShouldPersistTaps="handled">
          <Text style={tailwind.style('text-sm text-gray-700')}>
            {i18n.t('SIDE_PANEL.PLACEHOLDERS_BODY')}
          </Text>
          {placeholders.map(name => (
            <View key={name}>
              <Text style={tailwind.style('text-sm text-gray-950 mb-1')}>{name}</Text>
              <TextInput
                value={placeholderValues[name]}
                onChangeText={value =>
                  setPlaceholderValues(current => ({ ...current, [name]: value }))
                }
                placeholder={i18n.t('SIDE_PANEL.OPTIONAL')}
                style={tailwind.style('h-10 px-3 rounded-lg bg-gray-100 text-gray-950')}
              />
            </View>
          ))}
          <Text style={tailwind.style('text-sm font-inter-medium-24 text-gray-950')}>
            {i18n.t('SIDE_PANEL.PREVIEW')}
          </Text>
          <Text style={tailwind.style('text-sm leading-5 text-gray-950')}>{preview}</Text>
          <OutlineAction
            label={i18n.t('SIDE_PANEL.INSERT')}
            onPress={() =>
              insert(fillScriptPlaceholders(pendingScript.script || '', placeholderValues))
            }
          />
        </ScrollView>
      </View>
    );
  }

  return (
    <View style={tailwind.style('flex-1 bg-white')}>
      <PanelHeader
        title={showVariables ? i18n.t('SIDE_PANEL.VARIABLES') : i18n.t('SIDE_PANEL.SCRIPTS')}
        onClose={onClose}
        onBack={showVariables ? () => setShowVariables(false) : undefined}
        onMore={showVariables ? undefined : () => setShowMenu(current => !current)}
      />
      {showMenu ? (
        <Pressable
          onPress={() => {
            setShowMenu(false);
            setShowVariables(true);
          }}
          style={tailwind.style('mx-4 mt-2 px-3 py-3 rounded-xl bg-gray-100')}>
          <Text style={tailwind.style('text-sm text-gray-950')}>
            {i18n.t('SIDE_PANEL.VARIABLES')}
          </Text>
        </Pressable>
      ) : null}
      {loading ? <PanelSpinner /> : null}
      {!loading && showVariables ? (
        <ScrollView contentContainerStyle={tailwind.style('px-4 py-3 gap-2')}>
          <Text style={tailwind.style('text-xs text-gray-700 mb-1')}>
            {i18n.t('SIDE_PANEL.VARIABLES_BODY')}
          </Text>
          {rows.map(([key, value]) => (
            <View key={key} style={tailwind.style('rounded-xl border border-blackA-A3 p-3')}>
              <View style={tailwind.style('flex-row items-center justify-between')}>
                <Text style={tailwind.style('text-xs text-blue-800')}>{`{{${key}}}`}</Text>
                <Pressable
                  onPress={() => {
                    Clipboard.setString(
                      value === undefined || value === null || value === '' ? '' : String(value),
                    );
                    showToast({ message: i18n.t('SIDE_PANEL.COPIED') });
                  }}>
                  <Text style={tailwind.style('text-xs text-gray-700')}>
                    {i18n.t('SIDE_PANEL.COPY')}
                  </Text>
                </Pressable>
              </View>
              <Text style={tailwind.style('mt-1 text-sm text-gray-950')}>
                {value === undefined || value === null || value === ''
                  ? i18n.t('SIDE_PANEL.NO_VALUE')
                  : String(value)}
              </Text>
            </View>
          ))}
        </ScrollView>
      ) : null}
      {!loading && !showVariables && !phases.length ? (
        <PanelEmpty title={i18n.t('SIDE_PANEL.SCRIPTS_EMPTY')} />
      ) : null}
      {!loading && !showVariables && phases.length ? (
        <ScrollView contentContainerStyle={tailwind.style('px-3 py-3 gap-2 pb-10')}>
          {phases.map(phase => {
            const open = expandedId === phase.id;
            const phaseScripts = scripts[phase.id] ?? [];
            return (
              <View
                key={phase.id}
                style={tailwind.style('rounded-xl border border-blackA-A3 bg-white')}>
                <Pressable
                  onPress={() => togglePhase(phase)}
                  style={tailwind.style('flex-row items-center gap-2 px-3 py-3')}>
                  <View
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: 5,
                      backgroundColor: phaseColor(phase.color),
                    }}
                  />
                  <Text
                    numberOfLines={1}
                    style={tailwind.style('flex-1 text-sm font-inter-medium-24 text-gray-950')}>
                    {phase.name}
                  </Text>
                  <Text style={tailwind.style('text-xs text-gray-700')}>{phase.scriptsCount}</Text>
                  <Text style={tailwind.style('text-gray-700')}>{open ? '˄' : '˅'}</Text>
                </Pressable>
                {open ? (
                  <View style={tailwind.style('border-t border-blackA-A3')}>
                    {loadingPhaseId === phase.id ? <PanelSpinner /> : null}
                    {loadingPhaseId !== phase.id && !phaseScripts.length ? (
                      <Text style={tailwind.style('p-4 text-xs text-center text-gray-700')}>
                        {i18n.t('SIDE_PANEL.PHASE_EMPTY')}
                      </Text>
                    ) : null}
                    {phaseScripts.map(script => (
                      <View
                        key={script.id}
                        style={tailwind.style('flex-row items-center border-b border-blackA-A3')}>
                        <Pressable
                          onPress={() => selectScript(script)}
                          style={tailwind.style('flex-1 px-3 py-3')}>
                          <Text style={tailwind.style('text-sm text-gray-950')}>
                            {script.title || i18n.t('SIDE_PANEL.UNTITLED')}
                          </Text>
                        </Pressable>
                        <Pressable
                          onPress={() => copyScript(script)}
                          style={tailwind.style('px-3 py-3')}>
                          <Text style={tailwind.style('text-xs text-gray-700')}>
                            {i18n.t('SIDE_PANEL.COPY')}
                          </Text>
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      ) : null}
    </View>
  );
};
