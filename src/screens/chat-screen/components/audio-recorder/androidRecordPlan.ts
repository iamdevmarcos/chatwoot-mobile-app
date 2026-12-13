const AAC_SAMPLE_RATE = 44100;
const AAC_BIT_RATE = 128000;
const AAC_CHANNELS = 1;
const ADTS_SAMPLE_RATE = 16000;
const ADTS_BIT_RATE = 128000;
const ADTS_CHANNELS = 2;

export type VoiceContainer = 'audio/m4a' | 'audio/wav';

export type AndroidRecordPlan = {
  extension: 'm4a' | 'aac';
  contentType: 'audio/mp4' | 'audio/aac';
  output: 'mpeg4' | 'aac-adts';
  sampleRate: number;
  bitRate: number;
  channels: number;
};

const MPEG4_PLAN: AndroidRecordPlan = {
  extension: 'm4a',
  contentType: 'audio/mp4',
  output: 'mpeg4',
  sampleRate: AAC_SAMPLE_RATE,
  bitRate: AAC_BIT_RATE,
  channels: AAC_CHANNELS,
};

const ADTS_PLAN: AndroidRecordPlan = {
  extension: 'aac',
  contentType: 'audio/aac',
  output: 'aac-adts',
  sampleRate: ADTS_SAMPLE_RATE,
  bitRate: ADTS_BIT_RATE,
  channels: ADTS_CHANNELS,
};

export function androidRecordPlan(format: VoiceContainer): AndroidRecordPlan {
  return format === 'audio/m4a' ? MPEG4_PLAN : ADTS_PLAN;
}
