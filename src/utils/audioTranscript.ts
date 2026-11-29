import { ATTACHMENT_TYPES } from '@/constants';

type TranscriptMessage = {
  transcribedText?: string | null;
  attachments?: { fileType?: string }[] | null;
};

export const messageAudioTranscript = (message: TranscriptMessage): string | null => {
  const text = message.transcribedText?.trim() ?? '';
  if (!text) {
    return null;
  }
  const hasAudio = message.attachments?.some(
    attachment => attachment.fileType === ATTACHMENT_TYPES.AUDIO,
  );
  return hasAudio ? text : null;
};
