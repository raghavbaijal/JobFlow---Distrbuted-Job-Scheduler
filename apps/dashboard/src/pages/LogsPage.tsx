import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Activity, Search } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { TableSkeleton } from '@/components/ui/skeleton';
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell, EmptyState } from '@/components/ui/table';
import { format } from 'date-fns';

export function LogsPage() {
  const [search, setSearch] = useState('');

  const { data: logs, isLoading } = useQuery({
    queryKey: ['system-logs', search],
    queryFn: async () => {
      // Mock execution logs
      return [
        {
          id: 'log-1',
          jobName: 'sync-stripe-invoices',
          workerName: 'worker-node-1a',
          attempt: 1,
          durationMs: 420,
          status: 'COMPLETED',
          message: 'Synced 47 invoices successfully',
          timestamp: new Date().toISOString(),
        },
        {
          id: 'log-2',
          jobName: 'generate-pdf-reports',
          workerName: 'worker-node-2c',
          attempt: 3,
          durationMs: 1205,
          status: 'COMPLETED',
          message: 'PDF generation complete. Saved buffer to S3.',
          timestamp: new Date(Date.now() - 1200000).toISOString(),
        },
        {
          id: 'log-3',
          jobName: 'sync-stripe-invoices',
          workerName: 'worker-node-1a',
          attempt: 2,
          durationMs: 3400,
          status: 'FAILED',
          message: 'Stripe API request timed out after 3000ms',
          timestamp: new Date(Date.now() - 3600000).toISOString(),
        }
      ];
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Execution Logs</h1>
          <p className="text-muted-foreground mt-1">Audit trail of all job attempts and execution runs.</p>
        </div>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input placeholder="Search execution logs..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton rows={3} cols={6} /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Time</TableHead>
                    <TableHead>Job</TableHead>
                    <TableHead>Worker</TableHead>
                    <TableHead>Attempt</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Message</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {logs?.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell><span className="text-xs font-mono text-muted-foreground">{format(new Date(log.timestamp), 'HH:mm:ss.SSS')}</span></TableCell>
                      <TableCell><span className="font-mono text-sm font-semibold">{log.jobName}</span></TableCell>
                      <TableCell><span className="font-mono text-sm">{log.workerName}</span></TableCell>
                      <TableCell><span className="font-mono text-sm">{log.attempt}</span></TableCell>
                      <TableCell><span className="font-mono text-sm">{log.durationMs}ms</span></TableCell>
                      <TableCell>
                        <span className={`text-sm font-mono ${log.status === 'FAILED' ? 'text-red-400' : 'text-foreground'}`}>
                          {log.message}
                        </span>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!logs?.length && (
                <EmptyState icon={<Activity className="h-8 w-8" />} title="No logs found" description="No job executions have been recorded yet." />
              )}
            </>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
