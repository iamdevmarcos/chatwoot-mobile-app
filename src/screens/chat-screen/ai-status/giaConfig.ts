const DEFAULT_GIA_URL = 'https://gia.cria.chat';

export const GIA_READY_TIMEOUT_MS = 8000;

export const getGiaBaseUrl = (configured?: string | null): string => {
  const value = configured?.trim();
  if (!value) return DEFAULT_GIA_URL;
  return value.replace(/\/$/, '');
};

export const giaConversationStatusUrl = (
  conversationId: number,
  inboxId?: number | null,
  configuredBaseUrl?: string | null,
): string => {
  const url = new URL(`${getGiaBaseUrl(configuredBaseUrl)}/conversations/${conversationId}/status`);
  if (inboxId) url.searchParams.set('inbox_id', String(inboxId));
  return url.toString();
};

const DEFAULT_CRIA_ORIGIN = 'https://app.cria.chat';

export const giaEmbedReferer = (originUrl?: string | null): string => {
  const value = originUrl?.trim();
  if (!value) return `${DEFAULT_CRIA_ORIGIN}/`;
  try {
    return `${new URL(value).origin}/`;
  } catch {
    const normalized = value.replace(/\/$/, '');
    return `${normalized}/`;
  }
};

export const giaWebViewSource = (pageUrl: string, originUrl?: string | null) => ({
  uri: pageUrl,
  headers: {
    Referer: giaEmbedReferer(originUrl),
  },
});
