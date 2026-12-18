import { transformNotification } from '../camelCaseKeys';
import {
  conversationIdFromPush,
  findConversationLinkFromPush,
  findNotificationFromFCM,
  shouldPresentForegroundNotification,
} from '../pushUtils';

describe('findNotificationFromFCM', () => {
  it('should return notification from FCM HTTP v1 message', () => {
    const message = {
      data: {
        payload: '{"data": {"notification": {"id": 123, "title": "Test Notification"}}}',
      },
    };
    const result = findNotificationFromFCM({ message });
    expect(result).toEqual({ id: 123, title: 'Test Notification' });
  });

  it.each([
    ['no data', {}],
    ['no notification field', { data: {} }],
    ['a malformed payload', { data: { payload: 'not json' } }],
    ['a payload without a notification', { data: { payload: '{"data": {}}' } }],
    ['a malformed legacy notification', { data: { notification: 'not json' } }],
  ])('returns null for a message with %s', (_case, message) => {
    expect(findNotificationFromFCM({ message })).toBeNull();
  });

  it('should return notification from FCM legacy message', () => {
    const message = {
      data: {
        notification: '{"id": 456, "title": "Legacy Notification"}',
      },
    };
    const result = findNotificationFromFCM({ message });
    expect(result).toEqual({ id: 456, title: 'Legacy Notification' });
  });
});

describe('findConversationLinkFromPush', () => {
  it('should return conversation link if notification_type is conversation_creation', () => {
    const notification = {
      id: 8687,
      notificationType: 'conversation_creation',
      primaryActorId: 14902,
      primaryActorType: 'Conversation',
      primaryActor: { id: 14428 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/1/conversations/14428/14902/Conversation',
    );
  });

  it('should use the account id from the notification when present', () => {
    const notification = {
      id: 8687,
      accountId: 7,
      notificationType: 'conversation_creation',
      primaryActorId: 14902,
      primaryActorType: 'Conversation',
      primaryActor: { id: 14428 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/7/conversations/14428/14902/Conversation',
    );
  });

  it('should fall back to the current account when the notification omits the account id', () => {
    const notification = {
      id: 8687,
      notificationType: 'conversation_creation',
      primaryActorId: 14902,
      primaryActorType: 'Conversation',
      primaryActor: { id: 14428 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 5,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/5/conversations/14428/14902/Conversation',
    );
  });

  it('should return conversation link if notification_type is unowned_conversation_creation', () => {
    const notification = {
      id: 8688,
      notificationType: 'unowned_conversation_creation',
      primaryActorId: 14902,
      primaryActorType: 'Conversation',
      primaryActor: { id: 14902 },
    };
    const result = findConversationLinkFromPush({
      notification: transformNotification(notification),
      installationUrl: 'https://app.chatwoot.com',
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/1/conversations/14902/14902/Conversation',
    );
  });

  it('should return conversation link if notification_type is assigned_conversation_new_message', () => {
    const notification = {
      id: 8694,
      notificationType: 'assigned_conversation_new_message',
      primaryActorId: 58731,
      primaryActorType: 'Message',
      primaryActor: { conversationId: 14429, id: 58731 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/1/conversations/14429/58731/Message',
    );
  });

  it('should return conversation link if notification_type is conversation_mention', () => {
    const notification = {
      id: 8690,
      notificationType: 'conversation_mention',
      primaryActorId: 58725,
      primaryActorType: 'Message',
      primaryActor: { conversationId: 14428, id: 58725 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/1/conversations/14428/58725/Message',
    );
  });

  it('should return conversation link if notification_type is participating_conversation_new_message', () => {
    const notification = {
      id: 8678,
      notificationType: 'participating_conversation_new_message',
      primaryActorId: 58712,
      primaryActorType: 'Message',
      primaryActor: { conversationId: 14427, id: 58712 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(
      'https://app.chatwoot.com/app/accounts/1/conversations/14427/58712/Message',
    );
  });

  it('should return nothing if notification_type is not valid', () => {
    const notification = {
      id: 8678,
      notificationType: 'participating_conversation_message',
      primaryActorId: 58712,
      primaryActorType: 'Message',
      primaryActor: { conversationId: 14427, id: 58712 },
    };
    const installationUrl = 'https://app.chatwoot.com';
    const transformedNotification = transformNotification(notification);
    const result = findConversationLinkFromPush({
      notification: transformedNotification,
      installationUrl,
      currentAccountId: 1,
    });
    expect(result).toBe(undefined);
  });
});

const messagePayload = JSON.stringify({
  data: {
    notification: {
      notification_type: 'assigned_conversation_new_message',
      primary_actor_type: 'Conversation',
      primary_actor: { id: 42 },
    },
  },
});

describe('shouldPresentForegroundNotification', () => {
  const message = {
    notification: { title: 'Nova mensagem', body: 'Oi' },
    data: { payload: messagePayload },
  };

  it('shows a message notification when that conversation is not open', () => {
    expect(conversationIdFromPush(message)).toBe(42);
    expect(shouldPresentForegroundNotification(message, 7)).toBe(true);
  });

  it('skips the banner when the conversation is already open', () => {
    expect(shouldPresentForegroundNotification(message, 42)).toBe(false);
  });

  it('skips a push that has no title or body', () => {
    expect(shouldPresentForegroundNotification({ data: { payload: messagePayload } }, 7)).toBe(
      false,
    );
  });
});
