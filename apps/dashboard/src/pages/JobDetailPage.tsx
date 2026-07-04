import { useParams, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Ban, RefreshCcw } from 'lucide-react';
import { jobsApi } from '@/api/jobs';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { JobStatusBadge } from '@/components/ui/badge';
import { CardSkeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { format } from 'date-fns';

export function JobDetailPage() {
  const { jobId } = useParams<{ jobId: string }>();
  const queryClient = useQueryClient();

  const { data: job, isLoading } = useQuery({
    queryKey: ['job', jobId],
    queryFn: () => jobsApi.getById(jobId!),
    enabled: !!jobId,
  });

  const cancelMutation = useMutation({
    mutationFn: () => jobsApi.cancel(jobId!),
    onSuccess: () => {
      toast.success('Job cancelled');
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
    },
  });

  const retryMutation = useMutation({
    mutationFn: () => jobsApi.retry(jobId!),
    onSuccess: () => {
      toast.success('Job requeued');
      queryClient.invalidateQueries({ queryKey: ['job', jobId] });
    },
  });

  if (isLoading) return <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  if (!job) return <div className="text-muted-foreground text-center py-10">Job not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to={`/jobs?queueId=${job.queueId}`}><Button variant="ghost" size="icon-sm"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold font-mono">{job.name}</h1>
            <JobStatusBadge status={job.status} />
          </div>
          <p className="text-xs text-muted-foreground font-mono mt-1">ID: {job.id}</p>
        </div>
        <div className="flex gap-2">
          {(job.status === 'QUEUED' || job.status === 'RUNNING' || job.status === 'RETRY_PENDING') && (
            <Button variant="warning" onClick={() => cancelMutation.mutate()} loading={cancelMutation.isPending}><Ban className="h-4 w-4" /> Cancel</Button>
          )}
          {(job.status === 'FAILED' || job.status === 'CANCELLED' || job.status === 'DEAD_LETTER') && (
            <Button variant="success" onClick={() => retryMutation.mutate()} loading={retryMutation.isPending}><RefreshCcw className="h-4 w-4" /> Retry Job</Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2 space-y-6 border-none bg-transparent shadow-none p-0">
          <Card className="w-full">
            <CardHeader><CardTitle>Payload</CardTitle></CardHeader>
            <CardContent>
              <pre className="bg-secondary p-4 rounded-md overflow-x-auto text-xs font-mono text-foreground border border-border">
                {JSON.stringify(job.payload, null, 2)}
              </pre>
            </CardContent>
          </Card>

          {job.metadata && (
            <Card className="w-full">
              <CardHeader><CardTitle>Metadata</CardTitle></CardHeader>
              <CardContent>
                <pre className="bg-secondary p-4 rounded-md overflow-x-auto text-xs font-mono text-foreground border border-border">
                  {JSON.stringify(job.metadata, null, 2)}
                </pre>
              </CardContent>
            </Card>
          )}
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader><CardTitle>Job Stats</CardTitle></CardHeader>
            <CardContent>
              <dl className="space-y-3">
                {[
                  { label: 'Priority', value: job.priority },
                  { label: 'Delay', value: `${job.delay}s` },
                  { label: 'Version', value: job.version },
                  { label: 'Run At', value: format(new Date(job.runAt), 'yyyy-MM-dd HH:mm:ss') },
                  { label: 'Created At', value: format(new Date(job.createdAt), 'yyyy-MM-dd HH:mm:ss') },
                  { label: 'Updated At', value: format(new Date(job.updatedAt), 'yyyy-MM-dd HH:mm:ss') },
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
    </div>
  );
}
