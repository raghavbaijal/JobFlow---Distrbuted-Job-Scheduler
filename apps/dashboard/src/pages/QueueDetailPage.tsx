import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, List, Pause, Play } from 'lucide-react';
import { queuesApi } from '@/api/queues';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { QueueStateBadge } from '@/components/ui/badge';
import { CardSkeleton } from '@/components/ui/skeleton';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

export function QueueDetailPage() {
  const { queueId } = useParams<{ queueId: string }>();
  const queryClient = useQueryClient();

  const { data: queue, isLoading } = useQuery({
    queryKey: ['queue', queueId],
    queryFn: () => queuesApi.getById(queueId!),
    enabled: !!queueId,
  });

  const { data: metrics } = useQuery({
    queryKey: ['queue-metrics', queueId],
    queryFn: () => queuesApi.getMetrics(queueId!),
    enabled: !!queueId,
    refetchInterval: 5000,
  });

  const pauseMutation = useMutation({
    mutationFn: () => queuesApi.pause(queueId!),
    onSuccess: () => { toast.success('Queue paused'); queryClient.invalidateQueries({ queryKey: ['queue', queueId] }); },
  });

  const resumeMutation = useMutation({
    mutationFn: () => queuesApi.resume(queueId!),
    onSuccess: () => { toast.success('Queue resumed'); queryClient.invalidateQueries({ queryKey: ['queue', queueId] }); },
  });

  if (isLoading) return <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  if (!queue) return <div className="text-muted-foreground">Queue not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/queues"><Button variant="ghost" size="icon-sm"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <List className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-bold">{queue.name}</h1>
            <QueueStateBadge state={queue.state} />
          </div>
          {queue.description && <p className="text-muted-foreground mt-1">{queue.description}</p>}
        </div>
        <div className="flex gap-2">
          {queue.state === 'PAUSED' ? (
            <Button variant="success" onClick={() => resumeMutation.mutate()} loading={resumeMutation.isPending}><Play className="h-4 w-4" /> Resume</Button>
          ) : (
            <Button variant="warning" onClick={() => pauseMutation.mutate()} loading={pauseMutation.isPending}><Pause className="h-4 w-4" /> Pause</Button>
          )}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        {[{ label: 'Queued', value: metrics?.queuedJobs ?? 0, color: 'text-blue-400' }, { label: 'Running', value: metrics?.runningJobs ?? 0, color: 'text-amber-400' }, { label: 'Completed', value: metrics?.completedJobs ?? 0, color: 'text-emerald-400' }, { label: 'Failed', value: metrics?.failedJobs ?? 0, color: 'text-red-400' }].map((stat) => (
          <Card key={stat.label}>
            <CardContent className="p-4">
              <p className="text-sm text-muted-foreground">{stat.label}</p>
              <p className={`text-2xl font-bold mt-1 ${stat.color}`}>{stat.value}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Configuration</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {[
                { label: 'Concurrency Limit', value: queue.concurrencyLimit },
                { label: 'Max Retries', value: queue.maxRetries },
                { label: 'Priority', value: queue.priority },
                { label: 'Visibility Timeout', value: `${queue.visibilityTimeout}s` },
                { label: 'Polling Interval', value: `${queue.pollingInterval}ms` },
                { label: 'Default Queue', value: queue.isDefault ? 'Yes' : 'No' },
                { label: 'Version', value: queue.version },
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
          <CardHeader><CardTitle>Performance</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {[
                { label: 'Throughput', value: `${(metrics?.throughput ?? 0).toFixed(2)} jobs/min` },
                { label: 'Avg Execution Time', value: `${(metrics?.avgExecutionTime ?? 0).toFixed(0)}ms` },
                { label: 'Retried Jobs', value: metrics?.retriedJobs ?? 0 },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between">
                  <dt className="text-sm text-muted-foreground">{label}</dt>
                  <dd className="text-sm font-medium font-mono">{String(value)}</dd>
                </div>
              ))}
            </dl>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
