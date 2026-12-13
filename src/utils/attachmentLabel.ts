import i18n from '@/i18n';

const missingTranslation = (value: string) => value.startsWith('[missing "');

export function attachmentContentLabel(fileType?: string | null): string {
  const type = fileType || 'file';
  const label = i18n.t(`CONVERSATION.ATTACHMENTS.${type}.CONTENT`);
  if (!missingTranslation(label)) {
    return label;
  }
  if (type === 'file') {
    return label;
  }
  return i18n.t('CONVERSATION.ATTACHMENTS.file.CONTENT');
}
