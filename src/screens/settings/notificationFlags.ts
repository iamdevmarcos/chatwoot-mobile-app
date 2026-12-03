export const SETTINGS_PUSH_FLAGS = {
  newConversation: 'push_conversation_creation',
  assignedToMe: 'push_conversation_assignment',
  assignedMessage: 'push_assigned_conversation_new_message',
  participatingMessage: 'push_participating_conversation_new_message',
  mentions: 'push_conversation_mention',
} as const;

export function toggleFlag(flags: string[], flag: string): string[] {
  if (flags.includes(flag)) {
    return flags.filter(item => item !== flag);
  }
  return [...flags, flag];
}
