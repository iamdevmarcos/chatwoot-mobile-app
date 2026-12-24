import { useTailwind, ThemeTailwind } from '@/theme/useTailwind';
import React from 'react';
import { Platform, StyleSheet, Text, Pressable, View } from 'react-native';
import Markdown, { MarkdownIt } from 'react-native-markdown-display';
import { openURL } from '@/utils/urlUtils';
import { expandTabs } from '@/utils/expandTabs';
import i18n from '@/i18n';

import { MESSAGE_VARIANTS } from '@/constants';
import { appFont } from '@/theme/appFont';
import {
  HIDDEN_META_SPACER_COLOR,
  lastTextGroupKey,
  MarkdownTreeNode,
} from '../message-item/messageBubbleLayout';
import { COLLAPSED_MESSAGE_MAX_HEIGHT, messageShouldCollapse } from './messageCollapse';

// Shared parser instance; the options are static.
const markdownItInstance = MarkdownIt({ linkify: true, typographer: true, breaks: true });

type MarkdownBubbleProps = {
  messageContent: string;
  variant: string;
  metaSpacer?: string;
  metaSpacerSingleLine?: string;
};

const MESSAGE_FONT_SIZE = 16;
const MESSAGE_LINE_HEIGHT = 22;

const spacerStyle = {
  color: HIDDEN_META_SPACER_COLOR,
  fontSize: 11,
  letterSpacing: 0,
  lineHeight: 14,
};

const variantTextMap = {
  [MESSAGE_VARIANTS.AGENT]: 'text-gray-950',
  [MESSAGE_VARIANTS.USER]: 'text-gray-950',
  [MESSAGE_VARIANTS.BOT]: 'text-gray-950',
  [MESSAGE_VARIANTS.TEMPLATE]: 'text-gray-950',
  [MESSAGE_VARIANTS.ERROR]: 'text-white',
  [MESSAGE_VARIANTS.PRIVATE]: 'text-amber-950 font-inter-medium-24',
  [MESSAGE_VARIANTS.EMAIL]: 'text-gray-950',
};

const handleURL = (url: string) => {
  openURL({ URL: url });
  return true;
};

const buildStyles = (variant: string, tailwind: ThemeTailwind) => {
  const textStyle = tailwind.style(variantTextMap[variant]);

  return StyleSheet.create({
    body: {
      rowGap: 6,
    },
    text: {
      fontSize: MESSAGE_FONT_SIZE,
      letterSpacing: -0.2,
      lineHeight: MESSAGE_LINE_HEIGHT,
      ...textStyle,
    },
    strong: {
      ...appFont('Inter-600-20'),
    },
    em: {
      fontStyle: 'italic',
    },
    blockquote: {
      backgroundColor: tailwind.color('bg-blackA-A3'),
      borderColor: tailwind.color('text-blackA-A6'),
    },
    paragraph: {
      marginTop: 0,
      marginBottom: 0,
      ...appFont('Inter-400-20'),
    },
    bullet_list: {
      minWidth: 200,
    },
    ordered_list: {
      minWidth: 200,
    },
    list_item: {
      flexDirection: 'row',
      justifyContent: 'flex-start',
      alignItems: 'flex-start',
      ...textStyle,
    },
    bullet_list_icon: {
      marginLeft: 0,
      marginRight: 8,
      fontSize: MESSAGE_FONT_SIZE,
      lineHeight: MESSAGE_LINE_HEIGHT,
      ...appFont('Inter-600-20'),
      ...textStyle,
    },
    ordered_list_icon: {
      marginLeft: 0,
      marginRight: 8,
      fontSize: MESSAGE_FONT_SIZE,
      lineHeight: MESSAGE_LINE_HEIGHT,
      ...appFont('Inter-600-20'),
      ...textStyle,
    },
  });
};

// Markdown compares its props by identity, and on a miss it re-tokenises the
// message and rebuilds the Text tree beneath it. A fresh tree is a new
// attributed string on the native side, which iOS lays out again on the main
// thread. Styles are built once per variant so a re-render of the surrounding
// row does not invalidate the whole tree.
const stylesByVariant = new Map<string, ReturnType<typeof buildStyles>>();

const getStyles = (variant: string, tailwind: ThemeTailwind) => {
  const cacheKey = `${tailwind.isDark}:${variant}`;
  const cachedStyles = stylesByVariant.get(cacheKey);
  if (cachedStyles) {
    return cachedStyles;
  }

  const styles = buildStyles(variant, tailwind);
  stylesByVariant.set(cacheKey, styles);
  return styles;
};

const boldItalicStyle = {
  fontFamily: Platform.select({ android: 'sans-serif', default: 'System' }),
  fontWeight: '700',
} as const;

const textRules = {
  text: (
    node: MarkdownTreeNode & { content?: string },
    _children: React.ReactNode,
    parent: MarkdownTreeNode[],
    styles: { text?: object },
    inheritedStyles: object = {},
  ) => {
    const isInside = (type: string) => parent.some(ancestor => ancestor.type === type);

    return (
      <Text
        key={node.key}
        style={[
          inheritedStyles,
          styles.text,
          isInside('strong') && isInside('em') ? boldItalicStyle : undefined,
        ]}>
        {node.content}
      </Text>
    );
  },
};

export const MarkdownBubble = React.memo((props: MarkdownBubbleProps) => {
  const tailwind = useTailwind();
  const { variant, metaSpacer, metaSpacerSingleLine } = props;
  const text = expandTabs(props.messageContent);
  const [expandedKey, setExpandedKey] = React.useState<string | null>(null);
  const spacerKey = `${text}\0${metaSpacer ?? ''}\0${metaSpacerSingleLine ?? ''}`;
  const [trackedSpacerKey, setTrackedSpacerKey] = React.useState(spacerKey);
  const [compact, setCompact] = React.useState(false);
  if (trackedSpacerKey !== spacerKey) {
    setTrackedSpacerKey(spacerKey);
    setCompact(false);
  }
  const activeSpacer = compact || !metaSpacerSingleLine ? metaSpacer : metaSpacerSingleLine;
  const rules = React.useMemo(() => {
    if (!activeSpacer) {
      return textRules;
    }

    return {
      ...textRules,
      textgroup: (
        node: MarkdownTreeNode,
        children: React.ReactNode,
        parent: MarkdownTreeNode[],
        styles: { textgroup?: object },
      ) => {
        const ancestors = Array.isArray(parent) ? parent : [];
        const root = ancestors[ancestors.length - 1];
        const isLast = !root || node.key === lastTextGroupKey(root);

        return (
          <Text
            key={node.key}
            style={styles.textgroup}
            onTextLayout={
              isLast && metaSpacerSingleLine
                ? event => {
                    if (event.nativeEvent.lines.length > 1) {
                      setCompact(true);
                    }
                  }
                : undefined
            }>
            {children}
            {isLast ? <Text style={spacerStyle}>{activeSpacer}</Text> : null}
          </Text>
        );
      },
    };
  }, [activeSpacer, metaSpacerSingleLine]);

  const markdown = (
    <Markdown
      mergeStyle
      markdownit={markdownItInstance}
      onLinkPress={handleURL}
      rules={rules}
      style={getStyles(variant, tailwind)}>
      {text}
    </Markdown>
  );

  const collapsible = messageShouldCollapse(text);
  const expanded = expandedKey === text;
  if (!collapsible) {
    return markdown;
  }

  const linkColor = variant === MESSAGE_VARIANTS.ERROR ? 'text-white' : 'text-blue-700';

  return (
    <View>
      <View
        style={
          expanded ? undefined : { maxHeight: COLLAPSED_MESSAGE_MAX_HEIGHT, overflow: 'hidden' }
        }>
        {markdown}
      </View>
      <Pressable
        accessibilityRole="button"
        onPress={() => setExpandedKey(expanded ? null : text)}
        hitSlop={6}
        style={tailwind.style('self-start py-0.5')}>
        <Text
          style={tailwind.style(
            'text-cxs font-inter-580-24 leading-4 tracking-[0.16px]',
            linkColor,
          )}>
          {i18n.t(expanded ? 'CONVERSATION.SHOW_LESS' : 'CONVERSATION.SHOW_MORE')}
        </Text>
      </Pressable>
    </View>
  );
});

MarkdownBubble.displayName = 'MarkdownBubble';
