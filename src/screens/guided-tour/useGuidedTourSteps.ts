import { useMemo } from 'react';

import { CONVERSATION_PERMISSIONS } from '@/constants/permissions';
import { useAppSelector } from '@/hooks';
import { listRole, visibleAssigneeTabs } from '@/screens/chats/assigneeInboxTabs';
import { hasCrmAdminAccess } from '@/screens/crm/crmModel';
import { selectCurrentUserAccount, selectUser } from '@/store/auth/authSelectors';

import { buildGuidedTourSteps } from './guidedTour';
import type { GuidedTourStep } from './guidedTour';

export function useGuidedTourSteps(): GuidedTourStep[] {
  const user = useAppSelector(selectUser);
  const account = useAppSelector(selectCurrentUserAccount);
  const features = useAppSelector(state => state.account.features);

  return useMemo(() => {
    const permissions = account?.permissions ?? [];
    return buildGuidedTourSteps({
      conversations: CONVERSATION_PERMISSIONS.some(item => permissions.includes(item)),
      manager: hasCrmAdminAccess(account?.role, user?.type),
      assigneeTabCount: visibleAssigneeTabs({ role: listRole(account), permissions, features })
        .length,
    });
  }, [account, features, user?.type]);
}
