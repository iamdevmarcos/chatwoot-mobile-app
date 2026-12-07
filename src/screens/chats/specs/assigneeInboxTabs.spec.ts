import { assigneeTabOrFallback, listRole, visibleAssigneeTabs } from '../assigneeInboxTabs';

describe('assignee inbox tabs', () => {
  it('keeps every tab for an administrator', () => {
    expect(
      visibleAssigneeTabs({
        role: 'administrator',
        permissions: ['administrator'],
        features: { hide_all_chats_for_agent: true, hide_unassigned_for_agent: true },
      }),
    ).toEqual(['all', 'mine', 'unassigned']);
  });

  it('hides Todos for an agent when the account hides all chats', () => {
    expect(
      visibleAssigneeTabs({
        role: 'agent',
        permissions: ['agent'],
        features: { hide_all_chats_for_agent: true },
      }),
    ).toEqual(['mine', 'unassigned']);
  });

  it('hides Não atribuídas when that flag is on for an agent', () => {
    expect(
      visibleAssigneeTabs({
        role: 'agent',
        permissions: ['agent'],
        features: { hide_all_chats_for_agent: true, hide_unassigned_for_agent: true },
      }),
    ).toEqual(['mine']);
  });

  it('drops Todos for a custom role that only handles unassigned chats', () => {
    expect(
      visibleAssigneeTabs({
        role: 'custom_role',
        permissions: ['conversation_unassigned_manage', 'custom_role'],
        features: {},
      }),
    ).toEqual(['mine', 'unassigned']);
  });

  it('falls back to Minhas when the current tab is hidden', () => {
    expect(assigneeTabOrFallback('all', ['mine', 'unassigned'])).toBe('mine');
    expect(assigneeTabOrFallback('unassigned', ['mine', 'unassigned'])).toBe('unassigned');
    expect(assigneeTabOrFallback('all', [])).toBe('mine');
  });

  it('treats a custom role as its own role even when the base role is administrator', () => {
    expect(listRole({ role: 'administrator', custom_role_id: '4' })).toBe('custom_role');
    expect(listRole({ role: 'agent' })).toBe('agent');
    expect(listRole(null)).toBe('agent');
  });
});
