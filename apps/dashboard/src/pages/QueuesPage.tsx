import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Search, List, Pause, Play, Trash2 } from 'lucide-react';
import { queuesApi, type CreateQueueInput } from '@/api/queues';
import { Button } from '@/components/ui/button';
import { Input, FormField } from '@/components/ui/input';
import { QueueStateBadge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import type { QueueWithMetrics } from '@/types';
import { useOrg } from '@/contexts/OrgContext';

const createQueueSchema = z.object({
  name: z
    .string()
    .min(1, 'Name is required')
    .max(100, 'Queue name cannot exceed 100 characters')
    .regex(/^[a-zA-Z0-9-_]+$/, 'Queue name must only contain alphanumeric characters, hyphens, and underscores'),
  description: z.string().optional(),
  concurrencyLimit: z.coerce.number().int().min(1, 'Concurrency limit must be at least 1'),
  priority: z.coerce.number().int().min(0, 'Priority must be at least 0'),
  maxRetries: z.coerce.number().int().min(0, 'Max retries cannot be negative'),
  visibilityTimeout: z.coerce.number().int().min(1, 'Visibility timeout must be at least 1'),
});
type CreateQueueFormData = z.infer<typeof createQueueSchema>;

export function QueuesPage() {
  const [searchParams] = useSearchParams();
  useOrg();
  const projectId = searchParams.get('projectId') ?? '';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['queues', projectId, search],
    queryFn: () => queuesApi.list(projectId, { search, limit: 50 }),
    enabled: !!projectId,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateQueueInput) => queuesApi.create(projectId, input),
    onSuccess: () => {
      toast.success('Queue created');
      queryClient.invalidateQueries({ queryKey: ['queues'] });
      setShowCreate(false);
      reset();
    },
  });

  const pauseMutation = useMutation({
    mutationFn: (id: string) => queuesApi.pause(id),
    onSuccess: () => { toast.success('Queue paused'); queryClient.invalidateQueries({ queryKey: ['queues'] }); },
  });

  const resumeMutation = useMutation({
    mutationFn: (id: string) => queuesApi.resume(id),
    onSuccess: () => { toast.success('Queue resumed'); queryClient.invalidateQueries({ queryKey: ['queues'] }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => queuesApi.delete(id),
    onSuccess: () => {
      toast.success('Queue deleted');
      queryClient.invalidateQueries({ queryKey: ['queues'] });
      setDeleteTarget(null);
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<CreateQueueFormData>({
    resolver: zodResolver(createQueueSchema),
    defaultValues: {
      concurrencyLimit: 10,
      priority: 0,
      maxRetries: 3,
      visibilityTimeout: 30,
    },
  });

  const onSubmit = (formData: CreateQueueFormData) => createMutation.mutate(formData);

  if (!projectId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Queues</h1>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Select a project from <Link to="/projects" className="text-primary hover:underline">Projects</Link> to view queues.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Queues</h1>
          <p className="text-muted-foreground mt-1">Manage job queues, concurrency, and retry policies.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> New Queue</Button>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search queues..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton rows={5} cols={8} /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Queue</TableHead>
                    <TableHead>State</TableHead>
                    <TableHead>Concurrency</TableHead>
                    <TableHead>Queued</TableHead>
                    <TableHead>Running</TableHead>
                    <TableHead>Completed</TableHead>
                    <TableHead>Failed</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items.map((queue: QueueWithMetrics) => (
                    <TableRow key={queue.id}>
                      <TableCell>
                        <Link to={`/queues/${queue.id}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                          <List className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{queue.name}</p>
                            {queue.description && <p className="text-xs text-muted-foreground">{queue.description}</p>}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell><QueueStateBadge state={queue.state} /></TableCell>
                      <TableCell><span className="font-mono text-sm">{queue.concurrencyLimit}</span></TableCell>
                      <TableCell><span className="font-mono text-sm text-blue-400">{queue.metrics?.queuedJobs ?? 0}</span></TableCell>
                      <TableCell><span className="font-mono text-sm text-amber-400">{queue.metrics?.runningJobs ?? 0}</span></TableCell>
                      <TableCell><span className="font-mono text-sm text-emerald-400">{queue.metrics?.completedJobs ?? 0}</span></TableCell>
                      <TableCell><span className="font-mono text-sm text-red-400">{queue.metrics?.failedJobs ?? 0}</span></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          {queue.state === 'PAUSED' ? (
                            <Button variant="ghost" size="icon-sm" onClick={() => resumeMutation.mutate(queue.id)} title="Resume">
                              <Play className="h-3.5 w-3.5 text-emerald-400" />
                            </Button>
                          ) : (
                            <Button variant="ghost" size="icon-sm" onClick={() => pauseMutation.mutate(queue.id)} title="Pause">
                              <Pause className="h-3.5 w-3.5 text-amber-400" />
                            </Button>
                          )}
                          <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(queue.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!data?.items.length && (
                <EmptyState icon={<List className="h-8 w-8" />} title="No queues yet" description="Create your first queue to start accepting jobs." action={<Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Create Queue</Button>} />
              )}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Queue</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6">
            <FormField label="Queue Name" error={errors.name?.message}>
              <Input placeholder="email-notifications" {...register('name')} />
            </FormField>
            <FormField label="Description" error={errors.description?.message}>
              <Input placeholder="Optional description" {...register('description')} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Concurrency Limit" error={errors.concurrencyLimit?.message}>
                <Input type="number" defaultValue={10} {...register('concurrencyLimit')} />
              </FormField>
              <FormField label="Max Retries" error={errors.maxRetries?.message}>
                <Input type="number" defaultValue={3} {...register('maxRetries')} />
              </FormField>
            </div>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreate(false); reset(); }}>Cancel</Button>
            <Button onClick={handleSubmit(onSubmit)} loading={createMutation.isPending}>Create Queue</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog open={!!deleteTarget} onOpenChange={(o) => !o && setDeleteTarget(null)} title="Delete Queue?" description="All jobs in this queue will be deleted. This cannot be undone." confirmLabel="Delete Queue" destructive onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)} loading={deleteMutation.isPending} />
    </div>
  );
}
