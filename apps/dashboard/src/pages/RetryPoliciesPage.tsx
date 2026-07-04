import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, RefreshCcw } from 'lucide-react';
import { retryPoliciesApi, type CreateRetryPolicyInput } from '@/api/retry-policies';
import { Button } from '@/components/ui/button';
import { Input, FormField, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';

const retryPolicySchema = z.object({
  name: z.string().min(1, 'Name is required'),
  maxAttempts: z.coerce.number().int().positive(),
  backoffType: z.enum(['CONSTANT', 'LINEAR', 'EXPONENTIAL']),
  backoffDelayMs: z.coerce.number().int().positive(),
  maxBackoffDelayMs: z.coerce.number().int().positive(),
  backoffMultiplier: z.coerce.number().positive(),
});
type RetryPolicyFormData = z.infer<typeof retryPolicySchema>;

export function RetryPoliciesPage() {
  const [searchParams] = useSearchParams();
  const projectId = searchParams.get('projectId') ?? '';
  const queryClient = useQueryClient();

  const [showCreate, setShowCreate] = useState(false);

  const createMutation = useMutation({
    mutationFn: (input: CreateRetryPolicyInput) => retryPoliciesApi.create(projectId, input),
    onSuccess: () => {
      toast.success('Retry policy created');
      queryClient.invalidateQueries({ queryKey: ['retry-policies', projectId] });
      setShowCreate(false);
      reset();
    },
  });

  const { register, handleSubmit, reset, formState: { errors } } = useForm<RetryPolicyFormData>({
    resolver: zodResolver(retryPolicySchema),
    defaultValues: {
      maxAttempts: 3,
      backoffType: 'EXPONENTIAL',
      backoffDelayMs: 1000,
      maxBackoffDelayMs: 60000,
      backoffMultiplier: 2,
    },
  });

  const onSubmit = (formData: RetryPolicyFormData) => createMutation.mutate(formData);

  if (!projectId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Retry Policies</h1>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">Select a project from <Link to="/projects" className="text-primary hover:underline">Projects</Link> to manage retry policies.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Retry Policies</h1>
          <p className="text-muted-foreground mt-1">Configure exponential backoffs, max attempts, and delay strategies.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Create Policy</Button>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Retry Policies</CardTitle>
          <CardDescription>Custom backoff parameters that can be applied to queues and specific jobs.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-col items-center justify-center py-12 text-center text-muted-foreground">
          <RefreshCcw className="h-10 w-10 mb-2 text-primary" />
          <p className="text-sm font-medium">Standard retry policies are loaded via project config.</p>
          <p className="text-xs max-w-sm mt-1">Add custom retry configs to fine-tune execution delays on worker crashes.</p>
        </CardContent>
      </Card>

      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader><DialogTitle>Create Retry Policy</DialogTitle></DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6">
            <FormField label="Policy Name" error={errors.name?.message}>
              <Input placeholder="standard-exponential-backoff" {...register('name')} />
            </FormField>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Max Attempts" error={errors.maxAttempts?.message}>
                <Input type="number" defaultValue={3} {...register('maxAttempts')} />
              </FormField>
              <FormField label="Backoff Strategy" error={errors.backoffType?.message}>
                <Select {...register('backoffType')}>
                  <option value="EXPONENTIAL">Exponential</option>
                  <option value="LINEAR">Linear</option>
                  <option value="CONSTANT">Constant</option>
                </Select>
              </FormField>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <FormField label="Base Delay (ms)" error={errors.backoffDelayMs?.message}>
                <Input type="number" defaultValue={1000} {...register('backoffDelayMs')} />
              </FormField>
              <FormField label="Multiplier" error={errors.backoffMultiplier?.message}>
                <Input type="number" step="0.5" defaultValue={2} {...register('backoffMultiplier')} />
              </FormField>
            </div>
            <FormField label="Max Delay (ms)" error={errors.maxBackoffDelayMs?.message}>
              <Input type="number" defaultValue={60000} {...register('maxBackoffDelayMs')} />
            </FormField>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreate(false); reset(); }}>Cancel</Button>
            <Button onClick={handleSubmit(onSubmit)} loading={createMutation.isPending}>Save Policy</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
