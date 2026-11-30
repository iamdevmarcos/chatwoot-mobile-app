import { SETTINGS_PUSH_FLAGS, toggleFlag } from '../notificationFlags';

describe('toggleFlag', () => {
  it('adds a flag that is off', () => {
    expect(toggleFlag(['push_conversation_mention'], SETTINGS_PUSH_FLAGS.newConversation)).toEqual([
      'push_conversation_mention',
      'push_conversation_creation',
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
