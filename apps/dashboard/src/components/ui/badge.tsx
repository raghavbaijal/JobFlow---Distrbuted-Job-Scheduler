import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';
import type { JobStatus, WorkerStatus, QueueState } from '@/types';

// ─── Badge ──────────────────────────────────────────────────────────────────

const badgeVariants = cva(
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2',
  {
    variants: {
      variant: {
        default: 'bg-primary/20 text-primary border border-primary/30',
        secondary: 'bg-secondary text-secondary-foreground border border-border',
        destructive: 'bg-destructive/20 text-destructive border border-destructive/30',
        outline: 'border border-border text-foreground',
        success: 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
        warning: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
        info: 'bg-blue-500/20 text-blue-400 border border-blue-500/30',
        purple: 'bg-purple-500/20 text-purple-400 border border-purple-500/30',
      },
    },
    defaultVariants: { variant: 'default' },
  },
);

export interface BadgeProps extends React.HTMLAttributes<HTMLDivElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}

// ─── Job Status Badge ────────────────────────────────────────────────────────

const JOB_STATUS_CONFIG: Record<JobStatus, { label: string; variant: BadgeProps['variant'] }> = {
  CREATED: { label: 'Created', variant: 'secondary' },
  QUEUED: { label: 'Queued', variant: 'info' },
  SCHEDULED: { label: 'Scheduled', variant: 'purple' },
  CLAIMED: { label: 'Claimed', variant: 'warning' },
  RUNNING: { label: 'Running', variant: 'default' },
  RETRY_PENDING: { label: 'Retry Pending', variant: 'warning' },
  COMPLETED: { label: 'Completed', variant: 'success' },
  FAILED: { label: 'Failed', variant: 'destructive' },
  CANCELLED: { label: 'Cancelled', variant: 'secondary' },
  DEAD_LETTER: { label: 'Dead Letter', variant: 'destructive' },
};

export function JobStatusBadge({ status }: { status: JobStatus }) {
  const config = JOB_STATUS_CONFIG[status] ?? { label: status, variant: 'secondary' as const };
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// ─── Worker Status Badge ─────────────────────────────────────────────────────

const WORKER_STATUS_CONFIG: Record<WorkerStatus, { label: string; variant: BadgeProps['variant'] }> = {
  ACTIVE: { label: 'Active', variant: 'success' },
  INACTIVE: { label: 'Inactive', variant: 'secondary' },
};

export function WorkerStatusBadge({ status }: { status: WorkerStatus }) {
  const config = WORKER_STATUS_CONFIG[status];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}

// ─── Queue State Badge ───────────────────────────────────────────────────────

const QUEUE_STATE_CONFIG: Record<QueueState, { label: string; variant: BadgeProps['variant'] }> = {
  ACTIVE: { label: 'Active', variant: 'success' },
  PAUSED: { label: 'Paused', variant: 'warning' },
  DRAINING: { label: 'Draining', variant: 'info' },
  DISABLED: { label: 'Disabled', variant: 'secondary' },
};

export function QueueStateBadge({ state }: { state: QueueState }) {
  const config = QUEUE_STATE_CONFIG[state];
  return <Badge variant={config.variant}>{config.label}</Badge>;
}
