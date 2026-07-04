import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { Organization, Membership } from '@/types';
import { useAuth } from './AuthContext';
import { organizationsApi } from '@/api/organizations';

interface OrgContextValue {
  currentOrg: Organization | null;
  memberships: Membership[];
  setCurrentOrg: (org: Organization) => void;
  setMemberships: (m: Membership[]) => void;
}

const OrgContext = createContext<OrgContextValue | null>(null);

export function OrgProvider({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [currentOrg, setCurrentOrgState] = useState<Organization | null>(null);
  const [memberships, setMembershipsState] = useState<Membership[]>([]);

  const setCurrentOrg = useCallback((org: Organization) => {
    setCurrentOrgState(org);
    localStorage.setItem('currentOrgId', org.id);
  }, []);

  const setMemberships = useCallback((m: Membership[]) => {
    setMembershipsState(m);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setCurrentOrgState(null);
      setMembershipsState([]);
      return;
    }

    organizationsApi.list()
      .then((orgs) => {
        if (orgs.length > 0) {
          const savedOrgId = localStorage.getItem('currentOrgId');
          const matchedOrg = orgs.find((o) => o.id === savedOrgId);
          const activeOrg = matchedOrg || orgs[0];
          
          setCurrentOrgState(activeOrg);
          localStorage.setItem('currentOrgId', activeOrg.id);

          const constructedMemberships: Membership[] = orgs.map((org) => ({
            id: `mem-${org.id}`,
            organizationId: org.id,
            userId: '',
            role: org.userRole ?? 'MEMBER',
          }));
          setMembershipsState(constructedMemberships);
        }
      })
      .catch(() => {
        // Handle silently
      });
  }, [isAuthenticated]);

  return (
    <OrgContext.Provider value={{ currentOrg, memberships, setCurrentOrg, setMemberships }}>
      {children}
    </OrgContext.Provider>
  );
}

export function useOrg() {
  const ctx = useContext(OrgContext);
  if (!ctx) throw new Error('useOrg must be used within OrgProvider');
  return ctx;
}
