import { SETTINGS_PUSH_FLAGS, toggleFlag } from '../notificationFlags';

describe('toggleFlag', () => {
  it('adds a flag that is off', () => {
    expect(toggleFlag(['push_conversation_mention'], SETTINGS_PUSH_FLAGS.newConversation)).toEqual([
      'push_conversation_mention',
      'push_conversation_creation',
    ]);
  });

  it('lists the push events the server actually sends', () => {
    expect(Object.values(SETTINGS_PUSH_FLAGS)).toEqual([
      'push_conversation_creation',
      'push_conversation_assignment',
      'push_assigned_conversation_new_message',
      'push_participating_conversation_new_message',
      'push_conversation_mention',
    ]);
  });

  it('removes a flag that is on and keeps the others', () => {
    expect(
      toggleFlag(
        [SETTINGS_PUSH_FLAGS.newConversation, SETTINGS_PUSH_FLAGS.assignedToMe],
        SETTINGS_PUSH_FLAGS.newConversation,
      ),
    ).toEqual([SETTINGS_PUSH_FLAGS.assignedToMe]);
  });
});
