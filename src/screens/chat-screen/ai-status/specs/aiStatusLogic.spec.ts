import {
  canSeeAiStatus,
  giaAppContextPayload,
  giaInjectedContextScript,
  giaSessionCredentials,
  giaThemeFromApp,
  isGiaReadyMessage,
} from '../aiStatusLogic';
import {
  giaConversationStatusUrl,
  getGiaBaseUrl,
  giaEmbedReferer,
  giaWebViewSource,
} from '../giaConfig';

describe('ai status logic', () => {
  it('shows the trigger only when the inbox AI is active', () => {
    expect(canSeeAiStatus('active')).toBe(true);
    expect(canSeeAiStatus('paused')).toBe(false);
    expect(canSeeAiStatus(undefined)).toBe(false);
  });

  it('builds the GIA status URL with the conversation and inbox', () => {
    expect(getGiaBaseUrl('https://gia.example.com/')).toBe('https://gia.example.com');
    expect(giaConversationStatusUrl(2455, 12)).toBe(
      'https://gia.cria.chat/conversations/2455/status?inbox_id=12',
    );
  });

  it('sends the CriaChat referer required by the GIA shell', () => {
    expect(giaEmbedReferer('https://app.cria.chat/')).toBe('https://app.cria.chat/');
    expect(giaEmbedReferer(null)).toBe('https://app.cria.chat/');
    expect(
      giaWebViewSource('https://gia.cria.chat/conversations/1/status', 'https://app.cria.chat'),
    ).toEqual({
      uri: 'https://gia.cria.chat/conversations/1/status',
      headers: { Referer: 'https://app.cria.chat/' },
    });
  });

  it('omits session credentials when auth headers are incomplete', () => {
    expect(giaSessionCredentials(null)).toBeNull();
    expect(
      giaSessionCredentials({ 'access-token': 'tok', uid: '', client: 'c' } as never),
    ).toBeNull();
  });

  it('builds the iframe context from the signed-in agent', () => {
    const payload = giaAppContextPayload({
      user: {
        id: 9,
        name: 'Pedro',
        email: 'pedro@cria.chat',
        account_id: 3,
        role: 'agent',
        type: 'User',
      } as never,
      accountId: 3,
      role: 'agent',
      headers: { 'access-token': 'tok', uid: 'pedro@cria.chat', client: 'abc' },
      theme: 'light',
      locale: 'pt_BR',
      originUrl: 'https://app.cria.chat/',
    });

    expect(payload.event).toBe('appContext');
    expect(payload.data.currentAgent).toEqual(
      expect.objectContaining({ id: 9, accountId: 3, email: 'pedro@cria.chat' }),
    );
    expect(payload.data.sessionCredentials).toEqual({
      'access-token': 'tok',
      'token-type': 'Bearer',
      client: 'abc',
      uid: 'pedro@cria.chat',
    });
    const script = giaInjectedContextScript(payload);
    expect(script).toContain('appContext');
    expect(script).toContain('dispatchEvent');
    expect(script).toContain('chatwoot-dashboard-app:fetch-info');
    expect(script).toContain('https://app.cria.chat/');
  });

  it('accepts GIA ready pings and rejects other origins', () => {
    expect(giaThemeFromApp('system', true)).toBe('dark');
    expect(isGiaReadyMessage('chatwoot-dashboard-app:fetch-info', 'https://gia.cria.chat')).toBe(
      true,
    );
    expect(isGiaReadyMessage('{"event":"ready"}', 'https://gia.cria.chat')).toBe(true);
    expect(
      isGiaReadyMessage('{"event":"ready"}', 'https://gia.cria.chat', 'https://evil.example'),
    ).toBe(false);
  });
});
