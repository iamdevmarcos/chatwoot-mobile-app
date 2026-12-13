import i18n from '@/i18n';

import { attachmentContentLabel } from '../attachmentLabel';

describe('attachmentContentLabel', () => {
  const previousLocale = i18n.locale;

  afterEach(() => {
    i18n.locale = previousLocale;
  });

  it('uses the platform reel label in Portuguese', () => {
    i18n.locale = 'pt_BR';

    expect(attachmentContentLabel('ig_reel')).toBe('Reels do Instagram');
  });

  it('uses the platform reel label in English', () => {
    i18n.locale = 'en';

    expect(attachmentContentLabel('ig_reel')).toBe('Instagram Reel');
  });

  it('falls back to the file label when the attachment type has no translation', () => {
    i18n.locale = 'pt_BR';

    expect(attachmentContentLabel('not_a_real_type')).toBe('Anexo');
  });

  it('uses the file label when the message has no file type', () => {
    i18n.locale = 'pt_BR';

    expect(attachmentContentLabel(null)).toBe('Anexo');
  });
});
