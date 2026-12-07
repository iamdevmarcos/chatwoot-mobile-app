import type { AssigneeFilter } from '@/screens/auth/login-preview/inboxCatalog';

const HIDE_ALL_CHATS = 'hide_all_chats_for_agent';
const HIDE_UNASSIGNED = 'hide_unassigned_for_agent';

const MANAGE_ALL = 'conversation_manage';
const MANAGE_TEAM = 'conversation_team_manage';
const UNASSIGNED = 'conversation_unassigned_manage';
const PARTICIPATING = 'conversation_participating_manage';

const ROLES = ['agent', 'administrator', 'ai_manager'];
const CONVERSATION_PERMISSIONS = [MANAGE_ALL, MANAGE_TEAM, UNASSIGNED, PARTICIPATING];

const TAB_PERMISSIONS: Record<AssigneeFilter, readonly string[]> = {
  all: [...ROLES, MANAGE_ALL, MANAGE_TEAM, PARTICIPATING],
  mine: [...ROLES, ...CONVERSATION_PERMISSIONS],
  unassigned: [...ROLES, MANAGE_ALL, MANAGE_TEAM, UNASSIGNED],
};

const TAB_ORDER: readonly AssigneeFilter[] = ['all', 'mine', 'unassigned'];

export function listRole(
  account:
    | {
        role?: string | null;
        custom_role_id?: string | number | null;
      }
    | null
    | undefined,
): string {
  if (account?.custom_role_id) return 'custom_role';
  return account?.role || 'agent';
}

export function visibleAssigneeTabs(input: {
  role: string | null | undefined;
  permissions: readonly string[];
  features?: Record<string, boolean> | null;
}): AssigneeFilter[] {
  const permissions = input.permissions;
  const features = input.features ?? {};
  const permitted = TAB_ORDER.filter(id =>
    TAB_PERMISSIONS[id].some(permission => permissions.includes(permission)),
  );
  const tabs = permitted.length > 0 ? permitted : (['mine'] as AssigneeFilter[]);

  const privileged =
    input.role === 'administrator' ||
    input.role === 'ai_manager' ||
    permissions.includes(MANAGE_ALL) ||
    permissions.includes(MANAGE_TEAM);

  if (privileged) return tabs;

  return tabs.filter(id => {
    if (id === 'all' && features[HIDE_ALL_CHATS]) return false;
    if (id === 'unassigned' && features[HIDE_UNASSIGNED]) return false;
    return true;
  });
}

export function assigneeTabOrFallback(
  current: AssigneeFilter,
  tabs: readonly AssigneeFilter[],
): AssigneeFilter {
  if (tabs.includes(current)) return current;
  return tabs[0] ?? 'mine';
}
