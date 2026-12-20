import { getInitials } from '@/components-next/common/avatar/Avatar';
import { toDate } from '@/screens/chat-screen/side-panels/sidePanelLogic';

import { CRM_TONES } from './components/crmUi';

const AVATAR_TONES = [
  { background: '#EDE9FE', color: CRM_TONES.violet },
  { background: '#E0F2FE', color: CRM_TONES.info },
  { background: '#FEF3C7', color: CRM_TONES.warning },
  { background: '#E3F4E8', color: CRM_TONES.success },
  { background: '#FDECEC', color: CRM_TONES.error },
];

const AVATAR_TONES_DARK = [
  { background: 'rgba(109, 55, 255, 0.32)', color: '#C4B5FD' },
  { background: 'rgba(22, 104, 184, 0.32)', color: '#93C5FD' },
  { background: 'rgba(179, 84, 0, 0.32)', color: '#FDBA74' },
  { background: 'rgba(31, 122, 48, 0.32)', color: '#86EFAC' },
  { background: 'rgba(201, 37, 27, 0.32)', color: '#FCA5A5' },
];

export const avatarTone = (seed: number, isDark: boolean) => {
  const tones = isDark ? AVATAR_TONES_DARK : AVATAR_TONES;
  return tones[Math.abs(seed) % tones.length] ?? tones[0];
};

export const initialsOf = (name: string) => {
  const initials = getInitials(name)?.replace(/\s/g, '');
  if (initials) return initials.slice(0, 2);
  const letter = name.trim().charAt(0);
  return letter ? letter.toUpperCase() : '?';
};

export const shortStamp = (value: string | null | undefined, locale: string, joiner = ' · ') => {
  const date = toDate(value);
  if (!date) return '';
  const day = `${date.getDate()}`.padStart(2, '0');
  const month = new Intl.DateTimeFormat(locale, { month: 'short' })
    .format(date)
    .replace(/\./g, '')
    .trim();
  const label = locale.toLowerCase().startsWith('pt') ? month.toLowerCase() : month;
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${day} ${label}${joiner}${hours}:${minutes}`;
};
