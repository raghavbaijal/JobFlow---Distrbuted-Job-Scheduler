import { useQuery } from '@tanstack/react-query';
import {
  Activity,
  Zap,
  CheckCircle2,
  XCircle,
  RefreshCcw,
  AlertTriangle,
  Cpu,
  List,
  TrendingUp,
  Clock,
} from 'lucide-react';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { organizationsApi } from '@/api/organizations';
import { workersApi } from '@/api/workers';
import { projectsApi } from '@/api/projects';
import { StatCard } from '@/components/ui/card';
import { CardSkeleton } from '@/components/ui/skeleton';
import { useAuth } from '@/contexts/AuthContext';
import { useSocket } from '@/contexts/SocketContext';
import { useOrg } from '@/contexts/OrgContext';
import { useSocketEvent } from '@/hooks/useSocket';
import { useCallback, useState } from 'react';
import { format } from 'date-fns';
import { cn } from '@/lib/utils';
import { WorkerStatusBadge } from '@/components/ui/badge';
import type { Worker } from '@/types';

function generateChartData() {
  return Array.from({ length: 24 }, (_, i) => ({
    time: `${i.toString().padStart(2, '0')}:00`,
    completed: Math.floor(Math.random() * 200 + 50),
    failed: Math.floor(Math.random() * 20),
    queued: Math.floor(Math.random() * 100 + 20),
  }));
}

const CHART_DATA = generateChartData();

const CUSTOM_TOOLTIP_STYLE = {
  backgroundColor: 'hsl(222 47% 14%)',
  border: '1px solid hsl(222 47% 20%)',
  borderRadius: '8px',
  color: 'hsl(213 31% 91%)',
};

export function DashboardPage() {
  const { user } = useAuth();
  const { connected } = useSocket();
  const [recentActivity, setRecentActivity] = useState<Array<{ id: string; type: string; message: string; time: Date }>>([]);

  const { currentOrg } = useOrg();

  const { data: orgsData, isLoading: orgsLoading } = useQuery({
    queryKey: ['organizations'],
    queryFn: () => organizationsApi.list(),
  });

  const { data: projectsData, isLoading: projectsLoading } = useQuery({
    queryKey: ['projects', currentOrg?.id],
    queryFn: () => projectsApi.list({ organizationId: currentOrg?.id ?? '' }),
    enabled: !!currentOrg?.id,
  });

  const firstProjectId = projectsData?.items?.[0]?.id;

  const { data: workersData, isLoading: workersLoading } = useQuery({
    queryKey: ['workers', firstProjectId],
    queryFn: () => workersApi.list({ projectId: firstProjectId, limit: 100 }),
    enabled: !!firstProjectId,
  });

  const handleJobEvent = useCallback((data: { jobId: string; status?: string; error?: string }) => {
    const messages: Record<string, string> = {
      'job:completed': `Job ${data.jobId.slice(0, 8)}... completed`,
      'job:failed': `Job ${data.jobId.slice(0, 8)}... failed: ${data.error ?? 'Unknown error'}`,
      'job:claimed': `Job ${data.jobId.slice(0, 8)}... claimed by worker`,
    };
    const type = data.status ?? 'info';
    const message = messages[type] ?? `Job event: ${type}`;
    setRecentActivity((prev) => [
      { id: crypto.randomUUID(), type, message, time: new Date() },
      ...prev.slice(0, 19),
    ]);
  }, []);

  useSocketEvent<{ jobId: string; status?: string }>('job:completed', handleJobEvent);
  useSocketEvent<{ jobId: string; error?: string }>('job:failed', handleJobEvent);
  useSocketEvent<{ jobId: string }>('job:claimed', (d) => handleJobEvent({ ...d, status: 'job:claimed' }));

  const activeWorkers = workersData?.items?.filter((w: Worker) => w.status === 'ACTIVE').length ?? 0;
  const totalWorkers = workersData?.items?.length ?? 0;
  const orgCount = orgsData?.length ?? 0;

  const isLoading = orgsLoading || projectsLoading || workersLoading;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">
            Good {new Date().getHours() < 12 ? 'morning' : new Date().getHours() < 17 ? 'afternoon' : 'evening'},{' '}
            {user?.firstName ?? 'Engineer'} 👋
          </h1>
          <p className="text-muted-foreground mt-1">Here's what's happening across your infrastructure.</p>
        </div>
        <div className="flex items-center gap-2 rounded-lg border border-border bg-card px-3 py-2">
          <div className={cn('h-2 w-2 rounded-full', connected ? 'bg-emerald-400 animate-pulse' : 'bg-red-400')} />
          <span className="text-sm font-medium">{connected ? 'Live' : 'Disconnected'}</span>
        </div>
      </div>

      {/* Stat Cards */}
      {isLoading ? (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => <CardSkeleton key={i} />)}
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <StatCard
            title="Organizations"
            value={orgCount}
            icon={<List className="h-5 w-5" />}
            subtitle="Active organizations"
          />
          <StatCard
            title="Active Workers"
            value={activeWorkers}
            icon={<Cpu className="h-5 w-5" />}
            subtitle={`${totalWorkers} total registered`}
            valueClassName={activeWorkers > 0 ? 'text-emerald-400' : 'text-muted-foreground'}
          />
          <StatCard
            title="Jobs Completed"
            value="12,847"
            icon={<CheckCircle2 className="h-5 w-5" />}
            subtitle="Last 24 hours"
            trend={{ value: 12, label: 'vs yesterday' }}
          />
          <StatCard
            title="Jobs Failed"
            value="23"
            icon={<XCircle className="h-5 w-5" />}
            subtitle="Last 24 hours"
            valueClassName="text-red-400"
          />
          <StatCard
            title="Running Jobs"
            value="147"
            icon={<Activity className="h-5 w-5" />}
            subtitle="Currently executing"
            valueClassName="text-blue-400"
          />
          <StatCard
            title="Queued Jobs"
            value="2,341"
            icon={<Zap className="h-5 w-5" />}
            subtitle="Pending execution"
          />
          <StatCard
            title="Retry Rate"
            value="1.8%"
            icon={<RefreshCcw className="h-5 w-5" />}
            subtitle="Past 24 hours"
          />
          <StatCard
            title="Dead Letter Queue"
            value="5"
            icon={<AlertTriangle className="h-5 w-5" />}
            subtitle="Requires attention"
            valueClassName="text-amber-400"
          />
        </div>
      )}

      {/* Charts Row */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Throughput chart */}
        <div className="lg:col-span-2 rounded-lg border border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Job Throughput</h3>
            <p className="text-sm text-muted-foreground">Jobs processed over last 24 hours</p>
          </div>
          <div className="h-[220px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={CHART_DATA}>
                <defs>
                  <linearGradient id="completedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(258 90% 66%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(258 90% 66%)" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="failedGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="hsl(0 84% 60%)" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="hsl(0 84% 60%)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(222 47% 20%)" />
                <XAxis dataKey="time" tick={{ fill: 'hsl(215 20% 55%)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fill: 'hsl(215 20% 55%)', fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip contentStyle={CUSTOM_TOOLTIP_STYLE} />
                <Area type="monotone" dataKey="completed" stroke="hsl(258 90% 66%)" fill="url(#completedGrad)" strokeWidth={2} name="Completed" />
                <Area type="monotone" dataKey="failed" stroke="hsl(0 84% 60%)" fill="url(#failedGrad)" strokeWidth={2} name="Failed" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Worker status */}
        <div className="rounded-lg border border-border bg-card p-6">
          <div className="mb-4">
            <h3 className="text-base font-semibold">Worker Status</h3>
            <p className="text-sm text-muted-foreground">{totalWorkers} registered workers</p>
          </div>
          <div className="space-y-3">
            {workersData?.items?.slice(0, 6).map((worker: Worker) => (
              <div key={worker.id} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    'h-2 w-2 rounded-full',
                    worker.status === 'ACTIVE' ? 'bg-emerald-400' : 'bg-slate-500',
                  )} />
                  <div>
                    <p className="text-sm font-medium truncate max-w-[120px]">{worker.name}</p>
                    <p className="text-xs text-muted-foreground">{worker.ipAddress}</p>
                  </div>
                </div>
                <WorkerStatusBadge status={worker.status} />
              </div>
            ))}
            {!workersData?.items?.length && (
              <p className="text-sm text-muted-foreground text-center py-8">No workers registered</p>
            )}
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="rounded-lg border border-border bg-card p-6">
        <div className="mb-4">
          <h3 className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-primary" />
            Real-time Activity
          </h3>
          <p className="text-sm text-muted-foreground">Live job events via Socket.IO</p>
        </div>
        <div className="space-y-2 max-h-64 overflow-y-auto">
          {recentActivity.length === 0 ? (
            <div className="flex flex-col items-center py-10 text-center">
              <Clock className="h-8 w-8 text-muted-foreground mb-2" />
              <p className="text-sm text-muted-foreground">Waiting for live events...</p>
              <p className="text-xs text-muted-foreground mt-1">Activity will appear here in real-time</p>
            </div>
          ) : (
            recentActivity.map((event) => (
              <div key={event.id} className="flex items-center justify-between rounded-md bg-muted/30 px-3 py-2">
                <div className="flex items-center gap-2">
                  <div className={cn(
                    'h-1.5 w-1.5 rounded-full',
                    event.type === 'job:completed' ? 'bg-emerald-400' :
                    event.type === 'job:failed' ? 'bg-red-400' : 'bg-blue-400',
                  )} />
                  <span className="text-sm">{event.message}</span>
                </div>
                <span className="text-xs text-muted-foreground font-mono">
                  {format(event.time, 'HH:mm:ss')}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
