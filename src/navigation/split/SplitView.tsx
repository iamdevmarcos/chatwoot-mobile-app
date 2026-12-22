import { useTailwind } from '@/theme/useTailwind';
import React, { PropsWithChildren, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Animated, {
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { StackActions, useIsFocused, useNavigation } from '@react-navigation/native';
import { takeSplitHandoff, useSplitHandoffSignal } from './splitHandoff';
import { ColumnOpenStoreContext, createColumnOpenStore } from './columnOpenStore';

import { useWindowDimensions, View } from 'react-native';

import { ContainerWidthContext } from '@/context';
import { useIsSplitLayout } from '@/utils';
import {
  DashboardColumnParams,
  EmailColumnParams,
  SecondaryColumn,
  SplitViewContext,
} from './SplitViewContext';
import { ConversationPane } from './ConversationPane';
import { EmptyPane } from './EmptyPane';
import { SecondaryPane } from './SecondaryPane';

type SplitViewProps = PropsWithChildren<{
  resetKey?: unknown;
  emptyIcon?: React.ReactElement;
  emptyMessage?: string;
}>;

const COLUMN_HIDE_DISTANCE = 24;

const SLIDE_SPRING = {
  damping: 26,
  stiffness: 220,
  mass: 1,
  overshootClamping: true,
  restDisplacementThreshold: 0.5,
  restSpeedThreshold: 2,
};

export const SplitView = ({ children, resetKey, emptyIcon, emptyMessage }: SplitViewProps) => {
  const tailwind = useTailwind();
  const isSplit = useIsSplitLayout();
  const { width } = useWindowDimensions();
  const { right: safeRight } = useSafeAreaInsets();
  const listWidth = Math.max(320, Math.round(width * 0.4));
  const [selectedConversationId, setSelectedConversationId] = useState<number | null>(null);
  const [secondary, setSecondary] = useState<SecondaryColumn | null>(null);
  const columnOpenStore = useRef(createColumnOpenStore()).current;
  const isSecondaryOpen = secondary !== null;
  const [totalWidth, setTotalWidth] = useState<number | null>(null);
  const offset = useSharedValue(0);
  const generationSV = useSharedValue(0);
  // Ignore slides superseded by newer ones.
  const settleColumn = useCallback(
    (generation: number) => {
      if (generation !== generationSV.value) return;
      setSecondary(null);
    },
    [generationSV],
  );

  // Invalidate pending slides before opening.
  const openColumn = useCallback(
    (column: SecondaryColumn) => {
      generationSV.value += 1;
      setSecondary(column);
    },
    [generationSV],
  );

  const value = useMemo(
    () => ({
      selectedConversationId,
      openConversation: (id: number) => {
        generationSV.value += 1;
        setSecondary(null);
        setSelectedConversationId(id);
      },
      closeConversation: () => {
        generationSV.value += 1;
        setSecondary(null);
        setSelectedConversationId(null);
      },
      secondary,
      isSecondaryOpen,
      openContact: () => openColumn({ kind: 'contact' }),
      openMacros: () => openColumn({ kind: 'macros' }),
      openCompose: () => openColumn({ kind: 'compose' }),
      openDashboard: (params: DashboardColumnParams) =>
        openColumn({ kind: 'dashboard', ...params }),
      openEmail: (params: EmailColumnParams) => openColumn({ kind: 'email', ...params }),
      // Clear the column after sliding out.
      closeSecondary: () => {
        columnOpenStore.set(false);
        generationSV.value += 1;
        const generation = generationSV.value;
        offset.value = withSpring(0, SLIDE_SPRING, finished => {
          if (finished) runOnJS(settleColumn)(generation);
        });
      },
    }),
    [
      selectedConversationId,
      secondary,
      isSecondaryOpen,
      columnOpenStore,
      generationSV,
      offset,
      settleColumn,
      openColumn,
    ],
  );

  const listNavigation = useNavigation();
  const wasSplit = useRef(isSplit);
  useEffect(() => {
    if (wasSplit.current && !isSplit) {
      if (selectedConversationId) {
        listNavigation.dispatch(
          StackActions.push('ChatScreen', {
            conversationId: selectedConversationId,
            instant: true,
          }),
        );
      }
      setSecondary(null);
      setSelectedConversationId(null);
    }
    wasSplit.current = isSplit;
  }, [isSplit, selectedConversationId, listNavigation]);

  const handoffSignal = useSplitHandoffSignal();
  const isFocused = useIsFocused();
  useEffect(() => {
    if (!isSplit || !isFocused) return;
    const id = takeSplitHandoff();
    if (id) {
      setSecondary(null);
      setSelectedConversationId(id);
    }
  }, [isSplit, isFocused, handoffSignal]);

  const resetSignature = JSON.stringify(resetKey ?? null);
  const lastResetSignature = useRef(resetSignature);
  useEffect(() => {
    if (lastResetSignature.current !== resetSignature) {
      lastResetSignature.current = resetSignature;
      setSecondary(null);
      setSelectedConversationId(null);
    }
  }, [resetSignature]);

  const wideWidth = totalWidth ? totalWidth - listWidth - 1 : null;
  const detailWidth = wideWidth !== null ? wideWidth - safeRight : null;
  const contactWidth = listWidth + safeRight;
  const openOffset = -(listWidth + 1);
  useEffect(() => {
    offset.value = withSpring(isSecondaryOpen ? openOffset : 0, SLIDE_SPRING);
  }, [isSecondaryOpen, openOffset, offset]);
  const stripStyle = useAnimatedStyle(() => ({ transform: [{ translateX: offset.value }] }));
  const columnStyle = useAnimatedStyle(() => ({
    opacity: offset.value < -COLUMN_HIDE_DISTANCE ? 1 : 0,
  }));
  const restColor = tailwind.color(selectedConversationId ? 'bg-white' : 'bg-gray-50') as string;
  const lineColor = tailwind.color('bg-blackA-A3') as string;
  const dividerStyle = useAnimatedStyle(
    () => ({ backgroundColor: offset.value < -COLUMN_HIDE_DISTANCE ? lineColor : restColor }),
    [restColor, lineColor],
  );

  useEffect(() => {
    columnOpenStore.set(isSecondaryOpen);
  }, [isSecondaryOpen, columnOpenStore]);

  // Stable tree position avoids remounting.
  return (
    <SplitViewContext.Provider value={isSplit ? value : null}>
      <ColumnOpenStoreContext.Provider value={isSplit ? columnOpenStore : null}>
        <View
          style={tailwind.style('flex-1 bg-white overflow-hidden')}
          onLayout={e => setTotalWidth(Math.round(e.nativeEvent.layout.width))}>
          <Animated.View style={[tailwind.style('flex-1 flex-row'), isSplit ? stripStyle : null]}>
            <ContainerWidthContext.Provider value={isSplit ? listWidth : null}>
              <View style={isSplit ? { width: listWidth } : tailwind.style('flex-1')}>
                {children}
              </View>
            </ContainerWidthContext.Provider>
            {isSplit ? (
              <>
                <View style={tailwind.style('w-[1px] bg-blackA-A3')} />
                <ContainerWidthContext.Provider value={detailWidth}>
                  <Animated.View
                    // Animating width drops frames.
                    style={[
                      tailwind.style(selectedConversationId ? 'bg-white' : 'bg-gray-50'),
                      { width: detailWidth ?? 0 },
                    ]}>
                    {/* Avoid first layout at window width. */}
                    {selectedConversationId && detailWidth ? (
                      <View style={tailwind.style('flex-1')}>
                        <ConversationPane conversationId={selectedConversationId} />
                      </View>
                    ) : selectedConversationId ? null : (
                      <EmptyPane icon={emptyIcon} message={emptyMessage} />
                    )}
                  </Animated.View>
                </ContainerWidthContext.Provider>
                <Animated.View style={[tailwind.style('w-[1px]'), dividerStyle]} />
                <ContainerWidthContext.Provider value={contactWidth - safeRight}>
                  <View
                    style={[
                      { width: contactWidth },
                      tailwind.style(selectedConversationId ? 'bg-white' : 'bg-gray-50'),
                    ]}>
                    {selectedConversationId && secondary ? (
                      <Animated.View style={[tailwind.style('flex-1'), columnStyle]}>
                        <SecondaryPane column={secondary} conversationId={selectedConversationId} />
                      </Animated.View>
                    ) : null}
                  </View>
                </ContainerWidthContext.Provider>
              </>
            ) : null}
          </Animated.View>
        </View>
      </ColumnOpenStoreContext.Provider>
    </SplitViewContext.Provider>
  );
};
