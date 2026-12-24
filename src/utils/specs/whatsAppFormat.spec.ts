import { applyWhatsAppFormat, separateBoldItalic } from '../whatsAppFormat';

describe('applyWhatsAppFormat', () => {
  it('wraps the selection with the marker the platform expects', () => {
    expect(applyWhatsAppFormat('Teste formato', { start: 6, end: 13 }, 'bold')).toEqual({
      text: 'Teste **formato**',
      selection: { start: 8, end: 15 },
    });
    expect(applyWhatsAppFormat('oi', { start: 0, end: 2 }, 'strikethrough').text).toBe('~~oi~~');
  });

  it('keeps markers next to the words across spaces and line breaks', () => {
    const text = 'um \n\ndois';
    expect(applyWhatsAppFormat(text, { start: 0, end: text.length }, 'italic').text).toBe(
      '_um_ \n\n_dois_',
    );
  });

  it('prefixes every selected line for lists and quotes', () => {
    expect(applyWhatsAppFormat('a\nb\nc', { start: 0, end: 3 }, 'ordered-list').text).toBe(
      '1. a\n2. b\nc',
    );
    expect(applyWhatsAppFormat('a\nb', { start: 2, end: 3 }, 'quote').text).toBe('a\n> b');
  });

  it('keeps the words selected so formats can be combined', () => {
    const bold = applyWhatsAppFormat('oi mundo ', { start: 3, end: 9 }, 'bold');
    expect(bold).toEqual({ text: 'oi **mundo** ', selection: { start: 5, end: 10 } });
    expect(applyWhatsAppFormat(bold.text, bold.selection, 'italic').text).toBe('oi **_mundo_** ');
  });

  it('leaves a selection without words as it is', () => {
    expect(applyWhatsAppFormat('a  b', { start: 1, end: 3 }, 'bold').text).toBe('a  b');
  });
});

describe('separateBoldItalic', () => {
  it('separates the markers when bold and italic end or start together', () => {
    expect(separateBoldItalic('oi **_x_**, ok')).toBe('oi ***x*\u2060**, ok');
    expect(separateBoldItalic('_**x**_')).toBe('_\u2060**x**_');
    expect(separateBoldItalic('***x***')).toBe('***x*\u2060**');
    expect(separateBoldItalic('**a _b_**')).toBe('**a *b*\u2060**');
  });

  it('leaves single formats, code and plain text untouched', () => {
    const untouched = [
      '**x**',
      '_x_',
      '**x** e _y_',
      '`**_x_**`',
      '```\n_**x**_\n```',
      'a_b_c 2*3',
    ];
    untouched.forEach(text => expect(separateBoldItalic(text)).toBe(text));
  });
});
