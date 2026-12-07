export const COLLAPSED_MESSAGE_MAX_HEIGHT = 176;
const LONG_MESSAGE_CHARACTERS = 360;
const LONG_MESSAGE_LINES = 8;

export function messageShouldCollapse(text: string): boolean {
  const normalized = text.replace(/\s+$/g, '');
  if (!normalized) {
    return false;
  }
  if (normalized.split('\n').length > LONG_MESSAGE_LINES) {
    return true;
  }
  return normalized.length >= LONG_MESSAGE_CHARACTERS;
}
