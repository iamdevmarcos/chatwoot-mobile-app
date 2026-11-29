import { messageAudioTranscript } from '../audioTranscript';

const audioMessage = (transcribedText?: string | null, fileType = 'audio') => ({
  transcribedText,
  attachments: [{ fileType }],
});

describe('messageAudioTranscript', () => {
  it('returns the trimmed transcript of an audio message', () => {
    expect(messageAudioTranscript(audioMessage('  Thanks for watching!  '))).toBe(
      'Thanks for watching!',
    );
  });

  it('returns nothing when the message has no transcript', () => {
    expect(messageAudioTranscript(audioMessage(null))).toBeNull();
    expect(messageAudioTranscript(audioMessage('   '))).toBeNull();
    expect(messageAudioTranscript({ transcribedText: 'Hello', attachments: [] })).toBeNull();
  });

  it('ignores a transcript on a message that is not audio', () => {
    expect(messageAudioTranscript(audioMessage('Thanks for watching!', 'image'))).toBeNull();
  });
});
