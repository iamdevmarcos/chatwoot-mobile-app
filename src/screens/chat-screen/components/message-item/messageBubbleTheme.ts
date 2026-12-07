import { MESSAGE_VARIANTS } from '@/constants';

import tokens from '@/theme/tokens.json';

const SOLID_GREEN_LIGHT = tokens.bubble.agent.light;
const SOLID_IRIS_LIGHT = tokens.bubble.bot.light;
const SOLID_GREEN_DARK = tokens.bubble.agent.dark;
const SOLID_IRIS_DARK = tokens.bubble.bot.dark;
const SOLID_USER_DARK = tokens.bubble.agent.dark;

const lightBaseMap: Record<string, string> = {
  [MESSAGE_VARIANTS.AGENT]: SOLID_GREEN_LIGHT,
  [MESSAGE_VARIANTS.PRIVATE]: 'bg-amber-100',
  [MESSAGE_VARIANTS.USER]: 'bg-white',
  [MESSAGE_VARIANTS.BOT]: SOLID_IRIS_LIGHT,
  [MESSAGE_VARIANTS.TEMPLATE]: SOLID_IRIS_LIGHT,
  [MESSAGE_VARIANTS.ERROR]: 'bg-ruby-700',
  [MESSAGE_VARIANTS.EMAIL]: 'bg-white',
  [MESSAGE_VARIANTS.UNSUPPORTED]: 'bg-amber-100 border border-dashed border-amber-700',
};

const darkBaseMap: Record<string, string> = {
  ...lightBaseMap,
  [MESSAGE_VARIANTS.USER]: `bg-[${SOLID_USER_DARK}]`,
  [MESSAGE_VARIANTS.AGENT]: SOLID_GREEN_DARK,
  [MESSAGE_VARIANTS.BOT]: SOLID_IRIS_DARK,
  [MESSAGE_VARIANTS.TEMPLATE]: SOLID_IRIS_DARK,
  [MESSAGE_VARIANTS.PRIVATE]: 'bg-[#332B1C]',
};

const hexBackgroundVariants = new Set<string>([
  MESSAGE_VARIANTS.AGENT,
  MESSAGE_VARIANTS.BOT,
  MESSAGE_VARIANTS.TEMPLATE,
]);

export const messageBubbleBackgroundClass = (variant: string, isDark: boolean): string => {
  const map = isDark ? darkBaseMap : lightBaseMap;
  const value = map[variant] ?? lightBaseMap[MESSAGE_VARIANTS.USER];

  if (hexBackgroundVariants.has(variant)) {
    return `bg-[${value}]`;
  }
  return value;
};