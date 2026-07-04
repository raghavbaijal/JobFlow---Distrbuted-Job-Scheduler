import { useParams, useSearchParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { projectsApi } from '@/api/projects';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CardSkeleton } from '@/components/ui/skeleton';
import { ArrowLeft, FolderOpen, List, Cpu } from 'lucide-react';

export function ProjectDetailPage() {
  const { projectId } = useParams<{ projectId: string }>();
  const [searchParams] = useSearchParams();
  const orgId = searchParams.get('organizationId') ?? '';

  const { data: project, isLoading } = useQuery({
    queryKey: ['project', projectId, orgId],
    queryFn: () => projectsApi.getById(projectId!, orgId),
    enabled: !!projectId && !!orgId,
  });

  if (isLoading) return <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  if (!project) return <div className="text-muted-foreground text-center py-10">Project not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to={`/projects?organizationId=${orgId}`}><Button variant="ghost" size="icon-sm"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <FolderOpen className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-bold">{project.name}</h1>
          </div>
          {project.description && <p className="text-muted-foreground mt-1">{project.description}</p>}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Details</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {[
                { label: 'Slug', value: project.slug },
                { label: 'Status', value: project.status },
                { label: 'ID', value: project.id },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium font-mono">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>

        <Card>
          <CardHeader><CardTitle>Quick Links</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <Link to={`/queues?projectId=${project.id}`} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 transition-colors">
              <List className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">View Queues ({project.queueCount ?? 0})</span>
            </Link>
            <Link to={`/workers?projectId=${project.id}`} className="flex items-center gap-2 p-2 rounded-md hover:bg-muted/50 transition-colors">
              <Cpu className="h-4 w-4 text-primary" />
              <span className="text-sm font-medium">View Workers ({project.workerCount ?? 0})</span>
            </Link>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
