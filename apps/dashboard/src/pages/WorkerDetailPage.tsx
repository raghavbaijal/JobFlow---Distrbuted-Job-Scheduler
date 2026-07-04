import { useParams, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowLeft, Cpu, Pause, Play } from 'lucide-react';
import { workersApi } from '@/api/workers';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { WorkerStatusBadge } from '@/components/ui/badge';
import { CardSkeleton } from '@/components/ui/skeleton';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { format } from 'date-fns';

export function WorkerDetailPage() {
  const { workerId } = useParams<{ workerId: string }>();
  const queryClient = useQueryClient();

  const { data: worker, isLoading } = useQuery({
    queryKey: ['worker', workerId],
    queryFn: () => workersApi.getById(workerId!),
    enabled: !!workerId,
  });

  const { data: workerJobs } = useQuery({
    queryKey: ['worker-jobs', workerId],
    queryFn: () => workersApi.getJobs(workerId!),
    enabled: !!workerId,
  });

  const pauseMutation = useMutation({
    mutationFn: () => workersApi.pause(workerId!),
    onSuccess: () => {
      toast.success('Worker paused');
      queryClient.invalidateQueries({ queryKey: ['worker', workerId] });
    },
  });

  const resumeMutation = useMutation({
    mutationFn: () => workersApi.resume(workerId!),
    onSuccess: () => {
      toast.success('Worker resumed');
      queryClient.invalidateQueries({ queryKey: ['worker', workerId] });
    },
  });

  if (isLoading) return <div className="space-y-4"><CardSkeleton /><CardSkeleton /></div>;
  if (!worker) return <div className="text-muted-foreground text-center py-10">Worker not found.</div>;

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link to="/workers"><Button variant="ghost" size="icon-sm"><ArrowLeft className="h-4 w-4" /></Button></Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <Cpu className="h-5 w-5 text-muted-foreground" />
            <h1 className="text-2xl font-bold font-mono">{worker.name}</h1>
            <WorkerStatusBadge status={worker.status} />
          </div>
          <p className="text-xs text-muted-foreground font-mono mt-1">ID: {worker.id}</p>
        </div>
        <div className="flex gap-2">
          {worker.status === 'ACTIVE' ? (
            <Button variant="warning" onClick={() => pauseMutation.mutate()} loading={pauseMutation.isPending}><Pause className="h-4 w-4" /> Pause Worker</Button>
          ) : (
            <Button variant="success" onClick={() => resumeMutation.mutate()} loading={resumeMutation.isPending}><Play className="h-4 w-4" /> Resume Worker</Button>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Details</CardTitle></CardHeader>
          <CardContent>
            <dl className="space-y-3">
              {[
                { label: 'IP Address', value: worker.ipAddress },
                { label: 'Last Heartbeat', value: format(new Date(worker.lastHeartbeatAt), 'yyyy-MM-dd HH:mm:ss') },
                { label: 'Registered At', value: format(new Date(worker.createdAt), 'yyyy-MM-dd HH:mm:ss') },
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
          <CardHeader><CardTitle>Active Executions ({workerJobs?.length ?? 0})</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {workerJobs?.map((job) => (
              <Link key={job.id} to={`/jobs/${job.id}`} className="block p-3 rounded-md bg-secondary hover:bg-muted/50 border border-border transition-colors">
                <p className="font-mono text-sm font-medium truncate">{job.name}</p>
                <div className="flex items-center justify-between mt-1 text-xs text-muted-foreground">
                  <span>Priority: {job.priority}</span>
                  <span>Run At: {format(new Date(job.runAt), 'HH:mm:ss')}</span>
                </div>
              </Link>
            ))}
            {!workerJobs?.length && (
              <p className="text-sm text-muted-foreground text-center py-6">No jobs currently executing on this worker</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
