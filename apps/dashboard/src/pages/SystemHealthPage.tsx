import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2 } from 'lucide-react';

export function SystemHealthPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">System Health</h1>
        <p className="text-muted-foreground mt-1">Real-time telemetry and component operational status.</p>
      </div>

      <div className="grid gap-6 md:grid-cols-3">
        <Card className="md:col-span-2">
          <CardHeader>
            <CardTitle>Core Components</CardTitle>
            <CardDescription>Operational status of critical system modules.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {[
              { name: 'API Gateway', status: 'OPERATIONAL', latency: '12ms' },
              { name: 'Database (PostgreSQL)', status: 'OPERATIONAL', latency: '4ms' },
              { name: 'Worker Registry Service', status: 'OPERATIONAL', latency: '8ms' },
              { name: 'Lease Coordinator', status: 'OPERATIONAL', latency: '15ms' },
              { name: 'Dead Letter Handler', status: 'OPERATIONAL', latency: '2ms' },
            ].map((component) => (
              <div key={component.name} className="flex items-center justify-between p-3 rounded-md bg-secondary/50 border border-border">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="font-medium text-sm">{component.name}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-xs text-muted-foreground font-mono">Latency: {component.latency}</span>
                  <Badge variant="success">{component.status}</Badge>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>System Telemetry</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="space-y-3">
                {[
                  { label: 'Event Loop Lag', value: '1.24ms' },
                  { label: 'Memory Usage (RSS)', value: '124MB' },
                  { label: 'CPU Usage', value: '4.8%' },
                  { label: 'Database Connections', value: '12 / 100' },
                ].map(({ label, value }) => (
                  <div key={label} className="flex justify-between">
                    <dt className="text-sm text-muted-foreground">{label}</dt>
                    <dd className="text-sm font-medium font-mono">{value}</dd>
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
export default SystemHealthPage;
