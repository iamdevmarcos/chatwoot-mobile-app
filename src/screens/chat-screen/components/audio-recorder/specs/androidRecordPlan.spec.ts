import { androidRecordPlan } from '../androidRecordPlan';

describe('androidRecordPlan', () => {
  it('records WhatsApp, Telegram and Instagram notes as aac in an mp4 container', () => {
    expect(androidRecordPlan('audio/m4a')).toMatchObject({
      extension: 'm4a',
      contentType: 'audio/mp4',
      output: 'mpeg4',
    });
  });

  it('records other inboxes as an adts aac stream', () => {
    expect(androidRecordPlan('audio/wav')).toMatchObject({
      extension: 'aac',
      contentType: 'audio/aac',
      output: 'aac-adts',
    });
  });
});
