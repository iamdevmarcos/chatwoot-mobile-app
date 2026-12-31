import { useTailwind } from '@/theme/useTailwind';
import React, { useEffect, useMemo, useRef, type ReactNode } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import Animated, { Easing, FadeInDown, FadeOutUp, LinearTransition } from 'react-native-reanimated';

import { SideToolbarButton } from '@/components-next/side-toolbar';
import { useSideToolbar } from '@/context';
import i18n from '@/i18n';
import { useChatsPalette } from '@/screens/chats/chatsPalette';
import { TourTarget, useTourTarget } from '@/screens/guided-tour/GuidedTourContext';
import { ChevronLeft } from '@/svg-icons';
import { useSideTabBarLayout } from '@/utils';

import { CRM_TONES } from './crmUi';
import {
  ChevronDownIcon,
  CloseIcon,
  MoreIcon,
  PlusIcon,
  SearchIcon,
  SlidersIcon,
  SparkIcon,
} from './crmIcons';

const CIRCLE_SIZE = 40;
const CIRCLE_HIT = 2;
const HEADER_ICON = 20;
const TITLE_ICON = 16;
const FIELD_HEIGHT = 44;
const FIELD_RADIUS = 14;
const STAGE_HEIGHT = 44;
const STAGE_GAP = 22;
const DOT_SIZE = 8;
const UNDERLINE = 2;
const BADGE_SIZE = 8;
const SEARCH_FOCUS_DELAY_MS = 90;
const REVEAL_MASS = 0.7;
const REVEAL_DAMPING = 20;
const REVEAL_STIFFNESS = 210;
const ENTER_MS = 240;
const EXIT_MS = 170;

const stageShift = LinearTransition.springify()
  .mass(REVEAL_MASS)
  .damping(REVEAL_DAMPING)
  .stiffness(REVEAL_STIFFNESS);
const searchEnter = FadeInDown.duration(ENTER_MS).easing(Easing.out(Easing.cubic));
const searchExit = FadeOutUp.duration(EXIT_MS).easing(Easing.in(Easing.cubic));

export type KanbanStageTab = {
  id: number;
  name: string;
  color: string;
  gia: boolean;
  count: number;
};

type KanbanTopProps = {
  title: string;
  canSwitch: boolean;
  onSwitch: () => void;
  onBack: () => void;
  filterLabel: string;
  filtersActive: boolean;
  onFilters: () => void;
  searchOpen: boolean;
  search: string;
  onToggleSearch: () => void;
  onSearchChange: (value: string) => void;
  onClearSearch: () => void;
  onSubmitSearch: () => void;
  stages: KanbanStageTab[];
  activeStageId: number | null;
  onSelectStage: (id: number) => void;
  onStageMenu?: (id: number) => void;
  onAddStage?: () => void;
  children?: ReactNode;
};

const CircleButton = ({
  label,
  onPress,
  testID,
  marked,
  expanded,
  icon,
}: {
  label: string;
  onPress: () => void;
  testID?: string;
  marked?: boolean;
  expanded?: boolean;
  icon: ReactNode;
}) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={expanded == null ? undefined : { expanded }}
      hitSlop={CIRCLE_HIT}
      onPress={onPress}
      style={[
        tailwind.style('items-center justify-center'),
        {
          width: CIRCLE_SIZE,
          height: CIRCLE_SIZE,
          borderRadius: CIRCLE_SIZE / 2,
          backgroundColor: palette.field,
        },
      ]}>
      {icon}
      {marked ? (
        <View
          style={{
            position: 'absolute',
            top: 2,
            right: 2,
            width: BADGE_SIZE,
            height: BADGE_SIZE,
            borderRadius: BADGE_SIZE / 2,
            backgroundColor: CRM_TONES.neon,
          }}
        />
      ) : null}
    </Pressable>
  );
};

export const KanbanTop = ({
  title,
  canSwitch,
  onSwitch,
  onBack,
  filterLabel,
  filtersActive,
  onFilters,
  searchOpen,
  search,
  onToggleSearch,
  onSearchChange,
  onClearSearch,
  onSubmitSearch,
  stages,
  activeStageId,
  onSelectStage,
  onStageMenu,
  onAddStage,
  children,
}: KanbanTopProps) => {
  const tailwind = useTailwind();
  const palette = useChatsPalette();
  const sideTabBar = useSideTabBarLayout();
  const inputRef = useRef<TextInput>(null);
  const switchTarget = useTourTarget(canSwitch ? 'kanban-switch' : null);
  const backItem = useMemo(
    () => (
      <SideToolbarButton
        icon={<ChevronLeft stroke={palette.ink} strokeWidth={2} />}
        onPress={onBack}
        accessibilityLabel={i18n.t('CONVERSATION.HEADER.BACK')}
      />
    ),
    [onBack, palette.ink],
  );
  const isSide = useSideToolbar(backItem);
  const showStages = stages.length > 0 || onAddStage != null;

  useEffect(() => {
    if (!searchOpen) return undefined;
    const timer = setTimeout(() => inputRef.current?.focus(), SEARCH_FOCUS_DELAY_MS);
    return () => clearTimeout(timer);
  }, [searchOpen]);

  return (
    <View style={{ paddingTop: sideTabBar?.contentTopPadding ?? 0 }}>
      <View style={tailwind.style('flex-row items-center gap-2 px-4 pt-3')}>
        {isSide ? null : (
          <CircleButton
            label={i18n.t('CONVERSATION.HEADER.BACK')}
            onPress={onBack}
            icon={
              <View style={{ width: HEADER_ICON, height: HEADER_ICON }}>
                <ChevronLeft stroke={palette.ink} strokeWidth={2} />
              </View>
            }
          />
        )}
        <Pressable
          {...switchTarget}
          testID={canSwitch ? 'crm-kanban-switch' : undefined}
          accessibilityRole={canSwitch ? 'button' : 'header'}
          accessibilityLabel={canSwitch ? `${title}, ${i18n.t('CRM.SWITCH_KANBAN')}` : title}
          disabled={!canSwitch}
          onPress={onSwitch}
          style={tailwind.style(
            'flex-1 flex-row items-center min-h-[44px] gap-1.5',
            isSide ? '' : 'ml-1',
          )}>
          <Text
            numberOfLines={1}
            style={[
              tailwind.style('shrink text-lg leading-[22px] font-inter-semibold-20'),
              { color: palette.ink },
            ]}>
            {title}
          </Text>
          {canSwitch ? <ChevronDownIcon color={palette.ink} size={TITLE_ICON} /> : null}
        </Pressable>
        <TourTarget id="kanban-tools" style={tailwind.style('flex-row items-center gap-2')}>
          <CircleButton
            testID="crm-search-toggle"
            label={searchOpen ? i18n.t('CRM.SEARCH_CLOSE') : i18n.t('CRM.SEARCH_OPEN')}
            expanded={searchOpen}
            onPress={onToggleSearch}
            icon={
              searchOpen ? (
                <CloseIcon color={palette.ink} size={HEADER_ICON} />
              ) : (
                <SearchIcon color={palette.ink} size={HEADER_ICON} />
              )
            }
          />
          <CircleButton
            testID="crm-filters"
            label={filterLabel}
            marked={filtersActive}
            onPress={onFilters}
            icon={<SlidersIcon color={palette.ink} size={HEADER_ICON} />}
          />
        </TourTarget>
      </View>

      {searchOpen ? (
        <Animated.View
          entering={searchEnter}
          exiting={searchExit}
          layout={stageShift}
          style={tailwind.style('px-4 pt-2')}>
          <View
            style={[
              tailwind.style('flex-row items-center px-3'),
              {
                height: FIELD_HEIGHT,
                borderRadius: FIELD_RADIUS,
                backgroundColor: palette.field,
              },
            ]}>
            <SearchIcon color={palette.subtle} size={18} />
            <TextInput
              ref={inputRef}
              testID="crm-search"
              value={search}
              onChangeText={onSearchChange}
              onSubmitEditing={onSubmitSearch}
              placeholder={i18n.t('CRM.SEARCH')}
              placeholderTextColor={palette.subtle}
              returnKeyType="search"
              autoCorrect={false}
              autoCapitalize="none"
              style={[
                tailwind.style('flex-1 ml-2 text-base font-inter-normal-20 p-0'),
                { color: palette.ink, textAlignVertical: 'center' },
              ]}
            />
            {search.length > 0 ? (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={i18n.t('CRM.SEARCH_CLEAR')}
                hitSlop={8}
                onPress={onClearSearch}>
                <CloseIcon color={palette.subtle} size={18} />
              </Pressable>
            ) : null}
          </View>
        </Animated.View>
      ) : null}

      {showStages ? (
        <Animated.View layout={stageShift} style={tailwind.style('mt-2')}>
          <TourTarget id="kanban-stages">
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              style={{ marginBottom: -1, zIndex: 1 }}
              contentContainerStyle={{
                paddingHorizontal: 16,
                gap: STAGE_GAP,
              }}>
              {stages.map(stage => {
                const active = stage.id === activeStageId;
                return (
                  <Pressable
                    key={stage.id}
                    testID="crm-stage-tab"
                    accessibilityRole="tab"
                    accessibilityState={{ selected: active }}
                    onPress={() => onSelectStage(stage.id)}
                    onLongPress={onStageMenu ? () => onStageMenu(stage.id) : undefined}
                    style={[
                      tailwind.style('flex-row items-center'),
                      { height: STAGE_HEIGHT, gap: 7 },
                    ]}>
                    {stage.gia ? (
                      <SparkIcon color={CRM_TONES.violet} size={12} />
                    ) : (
                      <View
                        style={{
                          width: DOT_SIZE,
                          height: DOT_SIZE,
                          borderRadius: DOT_SIZE / 2,
                          backgroundColor: stage.color,
                        }}
                      />
                    )}
                    <Text
                      numberOfLines={1}
                      style={[
                        tailwind.style(
                          active
                            ? 'text-md font-inter-semibold-20'
                            : 'text-md font-inter-medium-24',
                        ),
                        { color: active ? palette.ink : palette.muted },
                      ]}>
                      {stage.name}
                    </Text>
                    <Text
                      style={[
                        tailwind.style('text-cxs font-inter-medium-24'),
                        { color: palette.muted },
                      ]}>
                      {stage.count}
                    </Text>
                    {active && onStageMenu ? (
                      <Pressable
                        testID="crm-column-menu"
                        accessibilityRole="button"
                        accessibilityLabel={i18n.t('CRM.COLUMN_OPTIONS', { stage: stage.name })}
                        hitSlop={6}
                        onPress={() => onStageMenu(stage.id)}
                        style={tailwind.style('h-11 items-center justify-center pl-1')}>
                        <MoreIcon color={palette.subtle} size={16} />
                      </Pressable>
                    ) : null}
                    {active ? (
                      <View
                        pointerEvents="none"
                        style={{
                          position: 'absolute',
                          left: 0,
                          right: 0,
                          bottom: 0,
                          height: UNDERLINE,
                          backgroundColor: palette.ink,
                        }}
                      />
                    ) : null}
                  </Pressable>
                );
              })}
              {onAddStage ? (
                <Pressable
                  testID="crm-add-column"
                  accessibilityRole="button"
                  accessibilityLabel={i18n.t('CRM.COLUMN_ADD')}
                  onPress={onAddStage}
                  style={[
                    tailwind.style('flex-row items-center'),
                    { height: STAGE_HEIGHT, gap: 6 },
                  ]}>
                  <PlusIcon color={palette.muted} size={14} />
                  <Text
                    style={[
                      tailwind.style('text-md font-inter-medium-24'),
                      { color: palette.muted },
                    ]}>
                    {i18n.t('CRM.COLUMN_ADD')}
                  </Text>
                </Pressable>
              ) : null}
            </ScrollView>
          </TourTarget>
          <View style={{ height: 1, backgroundColor: palette.hairline }} />
        </Animated.View>
      ) : null}

      {children ? <Animated.View layout={stageShift}>{children}</Animated.View> : null}
    </View>
  );
};
