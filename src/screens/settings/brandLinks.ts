export const BRAND_LINKS = {
  privacy: 'https://cria.chat/privacidade',
  terms: 'https://cria.chat/termos',
  feedbackEmail: 'contato@cria.chat',
} as const;

const DEFAULT_ANDROID_PACKAGE = 'com.marcos.criachat';

export function storeListingUrl(platform: string, applicationId?: string | null): string {
  if (platform === 'android') {
    return `https://play.google.com/store/apps/details?id=${applicationId || DEFAULT_ANDROID_PACKAGE}`;
  }
  return 'https://apps.apple.com/br/search?term=CriaChat';
}
