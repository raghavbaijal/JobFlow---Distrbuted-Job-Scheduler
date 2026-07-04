import { useQuery } from '@tanstack/react-query';
import { Building2, Users, FolderOpen } from 'lucide-react';
import { organizationsApi } from '@/api/organizations';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CardSkeleton } from '@/components/ui/skeleton';
import { useOrg } from '@/contexts/OrgContext';
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import type { Organization, Membership } from '@/types';
import { format } from 'date-fns';

export function OrganizationsPage() {
  const { setCurrentOrg, setMemberships } = useOrg();

  const { data, isLoading, error } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => organizationsApi.list(),
  });

  useEffect(() => {
    if (data?.length) {
      setCurrentOrg(data[0]);
      const constructedMemberships: Membership[] = data.map((org) => ({
        id: `mem-${org.id}`,
        organizationId: org.id,
        userId: '',
        role: org.userRole ?? 'MEMBER',
      }));
      setMemberships(constructedMemberships);
    }
  }, [data, setCurrentOrg, setMemberships]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Organizations</h1>
        <p className="text-muted-foreground mt-1">Manage your organizations and memberships.</p>
      </div>

      {isLoading && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          Failed to load organizations. Please try again.
        </div>
      )}

      {data && (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.map((org: Organization) => {
            const role = org.userRole;
            return (
              <Link key={org.id} to={`/projects?organizationId=${org.id}`}>
                <Card className="hover:border-primary/50 hover:bg-card/80 transition-all cursor-pointer group">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary group-hover:bg-primary/20 transition-colors">
                        <Building2 className="h-5 w-5" />
                      </div>
                      {role && (
                        <Badge variant={role === 'OWNER' ? 'default' : role === 'ADMIN' ? 'info' : 'secondary'}>
                          {role}
                        </Badge>
                      )}
                    </div>
                    <CardTitle className="mt-3">{org.name}</CardTitle>
                    <CardDescription>/{org.slug}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <FolderOpen className="h-3.5 w-3.5" />
                        <span>Projects</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Users className="h-3.5 w-3.5" />
                        <span>Members</span>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-muted-foreground">
                      Created {format(new Date(org.createdAt), 'MMM d, yyyy')}
                    </p>
                  </CardContent>
                </Card>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
