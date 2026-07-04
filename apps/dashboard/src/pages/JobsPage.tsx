import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Search, Zap, Trash2, Ban, RefreshCcw } from 'lucide-react';
import { jobsApi } from '@/api/jobs';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { JobStatusBadge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState } from '@/components/ui/table';
import { ConfirmDialog } from '@/components/ui/dialog';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { Job } from '@/types';

export function JobsPage() {
  const [searchParams] = useSearchParams();
  const queueId = searchParams.get('queueId') ?? '';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['jobs', queueId, search, statusFilter, page],
    queryFn: () => jobsApi.list(queueId, { search, status: statusFilter || undefined, page, limit: 20 }),
    enabled: !!queueId,
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => jobsApi.delete(id),
    onSuccess: () => {
      toast.success('Job deleted');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
      setDeleteTarget(null);
    },
  });

  const cancelMutation = useMutation({
    mutationFn: (id: string) => jobsApi.cancel(id),
    onSuccess: () => {
      toast.success('Job cancelled');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: (id: string) => jobsApi.retry(id),
    onSuccess: () => {
      toast.success('Job requeued for execution');
      queryClient.invalidateQueries({ queryKey: ['jobs'] });
    },
  });

  if (!queueId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Jobs</h1>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Select a queue from <Link to="/queues" className="text-primary hover:underline">Queues</Link> to explore jobs.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Job Explorer</h1>
          <p className="text-muted-foreground mt-1">Search, filter, retry, and inspect queue jobs.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search jobs by name or ID..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(1); }} className="w-40">
              <option value="">All Status</option>
              <option value="QUEUED">Queued</option>
              <option value="RUNNING">Running</option>
              <option value="COMPLETED">Completed</option>
              <option value="FAILED">Failed</option>
              <option value="CANCELLED">Cancelled</option>
              <option value="DEAD_LETTER">Dead Letter</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton rows={5} cols={7} /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Job ID / Name</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Priority</TableHead>
                    <TableHead>Delay</TableHead>
                    <TableHead>Run At</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items.map((job: Job) => (
                    <TableRow key={job.id}>
                      <TableCell>
                        <Link to={`/jobs/${job.id}`} className="hover:text-primary transition-colors block">
                          <p className="font-mono text-sm font-medium">{job.name}</p>
                          <span className="text-xs text-muted-foreground font-mono">{job.id}</span>
                        </Link>
                      </TableCell>
                      <TableCell><JobStatusBadge status={job.status} /></TableCell>
                      <TableCell><span className="font-mono text-sm">{job.priority}</span></TableCell>
                      <TableCell><span className="font-mono text-sm">{job.delay}s</span></TableCell>
                      <TableCell><span className="text-sm">{format(new Date(job.runAt), 'MMM d, HH:mm:ss')}</span></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{format(new Date(job.createdAt), 'MMM d, HH:mm:ss')}</span></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {(job.status === 'FAILED' || job.status === 'CANCELLED' || job.status === 'DEAD_LETTER') && (
                            <Button variant="ghost" size="icon-sm" onClick={() => retryMutation.mutate(job.id)} title="Retry Job">
                              <RefreshCcw className="h-3.5 w-3.5 text-emerald-400" />
                            </Button>
                          )}
                          {(job.status === 'QUEUED' || job.status === 'RUNNING' || job.status === 'RETRY_PENDING') && (
                            <Button variant="ghost" size="icon-sm" onClick={() => cancelMutation.mutate(job.id)} title="Cancel Job">
                              <Ban className="h-3.5 w-3.5 text-amber-400" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(job.id)} title="Delete Job">
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!data?.items.length && (
                <EmptyState icon={<Zap className="h-8 w-8" />} title="No jobs found" description="No jobs match your search filters or this queue is currently empty." />
              )}
              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3">
                  <p className="text-sm text-muted-foreground">Showing {data.items.length} of {data.total} jobs</p>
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

      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Job?"
        description="Permanently delete this job. If it is currently running, execution status may conflict."
        confirmLabel="Delete Job"
        destructive
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
