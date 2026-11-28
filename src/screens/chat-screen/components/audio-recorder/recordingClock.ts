const MS_PER_SECOND = 1000;
const SECONDS_PER_MINUTE = 60;
const CLOCK_PAD = 2;

export function formatRecordingClock(milliseconds: number | undefined): string {
  if (milliseconds == null || Number.isNaN(milliseconds) || milliseconds < 0) {
    return '00:00';
  }
  const totalSeconds = Math.floor(milliseconds / MS_PER_SECOND);
  const minutes = Math.floor(totalSeconds / SECONDS_PER_MINUTE);
  const seconds = totalSeconds % SECONDS_PER_MINUTE;
  return `${String(minutes).padStart(CLOCK_PAD, '0')}:${String(seconds).padStart(CLOCK_PAD, '0')}`;
}
