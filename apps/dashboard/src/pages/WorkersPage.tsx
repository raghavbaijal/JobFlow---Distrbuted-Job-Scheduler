import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Cpu, Pause, Play } from 'lucide-react';
import { workersApi } from '@/api/workers';
import { projectsApi } from '@/api/projects';
import { Button } from '@/components/ui/button';
import { Select } from '@/components/ui/input';
import { WorkerStatusBadge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState } from '@/components/ui/table';
import { useOrg } from '@/contexts/OrgContext';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Worker } from '@/types';

export function WorkersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const projectId = searchParams.get('projectId') ?? '';
  const queryClient = useQueryClient();

  const { currentOrg } = useOrg();
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(1);

  const { data: projectsData } = useQuery({
    queryKey: ['projects', currentOrg?.id],
    queryFn: () => projectsApi.list({ organizationId: currentOrg?.id ?? '' }),
    enabled: !!currentOrg?.id,
  });

  const firstProjectId = projectsData?.items?.[0]?.id ?? '';
  const activeProjectId = projectId || firstProjectId;

  const { data, isLoading } = useQuery({
    queryKey: ['workers', activeProjectId, statusFilter, page],
    queryFn: () => workersApi.list({ projectId: activeProjectId, status: statusFilter || undefined, page, limit: 20 }),
    enabled: !!activeProjectId,
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => workersApi.pause(id),
    onSuccess: () => {
      toast.success('Worker paused');
      queryClient.invalidateQueries({ queryKey: ['workers'] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => workersApi.resume(id),
    onSuccess: () => {
      toast.success('Worker resumed');
      queryClient.invalidateQueries({ queryKey: ['workers'] });
    },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Workers</h1>
          <p className="text-muted-foreground mt-1">Monitor and manage execution daemon nodes.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <Select
              value={activeProjectId}
              onChange={(e) => {
                setSearchParams({ projectId: e.target.value });
                setPage(1);
              }}
              className="flex-1"
            >
              <option value="" disabled>Select Project...</option>
              {projectsData?.items?.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </Select>
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-40">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton rows={5} cols={6} /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Worker Name</TableHead>
                    <TableHead>IP Address</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Last Heartbeat</TableHead>
                    <TableHead>Registered At</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items?.map((worker: Worker) => (
                    <TableRow key={worker.id}>
                      <TableCell>
                        <Link to={`/workers/${worker.id}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                          <Cpu className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium font-mono text-sm">{worker.name}</span>
                        </Link>
                      </TableCell>
                      <TableCell><span className="font-mono text-sm">{worker.ipAddress}</span></TableCell>
                      <TableCell><WorkerStatusBadge status={worker.status} /></TableCell>
                      <TableCell><span className="text-sm">{format(new Date(worker.lastHeartbeatAt), 'MMM d, HH:mm:ss')}</span></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{format(new Date(worker.createdAt), 'MMM d, yyyy')}</span></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {worker.status === 'ACTIVE' ? (
                            <Button variant="ghost" size="icon-sm" onClick={() => pauseMutation.mutate(worker.id)} title="Pause Worker">
                              <Pause className="h-3.5 w-3.5 text-amber-400" />
                            </Button>
                          ) : (
                            <Button variant="ghost" size="icon-sm" onClick={() => resumeMutation.mutate(worker.id)} title="Resume Worker">
                              <Play className="h-3.5 w-3.5 text-emerald-400" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!data?.items?.length && (
                <EmptyState icon={<Cpu className="h-8 w-8" />} title="No workers registered" description="Daemon workers will automatically appear here once they boot up and register." />
              )}
              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3">
                  <p className="text-sm text-muted-foreground">Showing {data?.items?.length ?? 0} of {data?.total ?? 0} workers</p>
                  <div className="flex gap-2">
                    <Button variant="outline" size="sm" disabled={page === 1} onClick={() => setPage(p => p - 1)}>Previous</Button>
                    <Button variant="outline" size="sm" disabled={page >= data.totalPages} onClick={() => setPage(p => p + 1)}>Next</Button>
                  </div>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
