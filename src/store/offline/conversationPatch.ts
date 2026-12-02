import type { RootState } from '@/store';
import type { Agent, Team } from '@/types';

export const resolveAgent = (state: RootState, agentId: number | undefined): Agent | null => {
  if (!agentId) return null;
  for (const agents of Object.values(state.assignableAgents.records)) {
    const found = agents.find(agent => agent.id === agentId);
    if (found) return found;
  }
  const user = state.auth.user;
  if (user?.id === agentId) {
    return {
      id: user.id,
      name: user.name,
      thumbnail: user.thumbnail || user.avatar_url,
    };
  }
  return { id: agentId, name: '' };
};

export const resolveTeam = (state: RootState, teamId: number | undefined): Team | null => {
  if (!teamId) return null;
  return (
    state.teams.entities[teamId] ?? {
      id: teamId,
      name: '',
      description: null,
      allowAutoAssign: false,
      accountId: 0,
      isMember: false,
    }
  );
};

export const pinnedIdsAfter = (state: RootState, conversationId: number, pinned: boolean) => {
  const ids = Object.values(state.conversations.entities)
    .filter(conversation => conversation?.pinned)
    .map(conversation => conversation!.id);
  if (pinned) return [...new Set([...ids, conversationId])];
  return ids.filter(id => id !== conversationId);
};

export const unixNow = () => Math.floor(Date.now() / 1000);
