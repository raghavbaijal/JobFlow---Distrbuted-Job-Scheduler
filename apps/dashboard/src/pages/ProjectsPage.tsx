import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useSearchParams, Link } from 'react-router-dom';
import { Plus, Search, FolderOpen, Trash2, MoreHorizontal } from 'lucide-react';
import { projectsApi, type CreateProjectInput } from '@/api/projects';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { TableSkeleton } from '@/components/ui/skeleton';
import { EmptyState, Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { ConfirmDialog } from '@/components/ui/dialog';
import { FormField, Select } from '@/components/ui/input';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import { format } from 'date-fns';
import type { ProjectWithMetrics } from '@/types';
import { useOrg } from '@/contexts/OrgContext';

const createProjectSchema = z.object({
  name: z.string().min(1, 'Name is required').max(100),
  slug: z.string().min(1, 'Slug is required').regex(/^[a-z0-9-]+$/, 'Slug must be lowercase alphanumeric with hyphens'),
  description: z.string().optional(),
});
type CreateProjectFormData = z.infer<typeof createProjectSchema>;

export function ProjectsPage() {
  const [searchParams] = useSearchParams();
  const { currentOrg } = useOrg();
  const orgId = searchParams.get('organizationId') ?? currentOrg?.id ?? '';
  const queryClient = useQueryClient();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<string | null>(null);
  const [page, setPage] = useState(1);

  const { data, isLoading } = useQuery({
    queryKey: ['projects', orgId, search, statusFilter, page],
    queryFn: () => projectsApi.list({ organizationId: orgId, search, status: statusFilter || undefined, page, limit: 20 }),
    enabled: !!orgId,
  });

  const createMutation = useMutation({
    mutationFn: (input: CreateProjectInput) => projectsApi.create(orgId, input),
    onSuccess: () => {
      toast.success('Project created');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setShowCreate(false);
      reset();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => projectsApi.delete(id, orgId),
    onSuccess: () => {
      toast.success('Project deleted');
      queryClient.invalidateQueries({ queryKey: ['projects'] });
      setDeleteTarget(null);
    },
  });

  const { register, handleSubmit, reset, setValue, formState: { errors } } = useForm<CreateProjectFormData>({
    resolver: zodResolver(createProjectSchema),
  });

  const onSubmit = (formData: CreateProjectFormData) => createMutation.mutate(formData);

  if (!orgId) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold">Projects</h1>
        <div className="rounded-lg border border-border bg-card p-8 text-center">
          <p className="text-muted-foreground">No organization selected. Go to <Link to="/organizations" className="text-primary hover:underline">Organizations</Link> first.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Projects</h1>
          <p className="text-muted-foreground mt-1">Manage projects within your organization.</p>
        </div>
        <Button onClick={() => setShowCreate(true)}>
          <Plus className="h-4 w-4" /> New Project
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search projects..."
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                className="pl-9"
              />
            </div>
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="w-40">
              <option value="">All Status</option>
              <option value="ACTIVE">Active</option>
              <option value="ARCHIVED">Archived</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Table */}
      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6"><TableSkeleton rows={5} cols={5} /></div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Project</TableHead>
                    <TableHead>Slug</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Queues</TableHead>
                    <TableHead>Workers</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {data?.items.map((project: ProjectWithMetrics) => (
                    <TableRow key={project.id}>
                      <TableCell>
                        <Link to={`/projects/${project.id}?organizationId=${orgId}`} className="flex items-center gap-2 hover:text-primary transition-colors">
                          <FolderOpen className="h-4 w-4 text-muted-foreground" />
                          <div>
                            <p className="font-medium">{project.name}</p>
                            {project.description && <p className="text-xs text-muted-foreground truncate max-w-[200px]">{project.description}</p>}
                          </div>
                        </Link>
                      </TableCell>
                      <TableCell><code className="text-xs bg-muted px-1.5 py-0.5 rounded font-mono">{project.slug}</code></TableCell>
                      <TableCell>
                        <Badge variant={project.status === 'ACTIVE' ? 'success' : 'secondary'}>{project.status}</Badge>
                      </TableCell>
                      <TableCell><span className="font-mono text-sm">{project.queueCount ?? 0}</span></TableCell>
                      <TableCell><span className="font-mono text-sm">{project.workerCount ?? 0}</span></TableCell>
                      <TableCell><span className="text-sm text-muted-foreground">{format(new Date(project.createdAt), 'MMM d, yyyy')}</span></TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-1">
                          <Link to={`/projects/${project.id}?organizationId=${orgId}`}>
                            <Button variant="ghost" size="icon-sm"><MoreHorizontal className="h-4 w-4" /></Button>
                          </Link>
                          <Button variant="ghost" size="icon-sm" className="text-destructive hover:text-destructive" onClick={() => setDeleteTarget(project.id)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              {!data?.items.length && (
                <EmptyState icon={<FolderOpen className="h-8 w-8" />} title="No projects yet" description="Create your first project to start organizing queues and jobs." action={<Button onClick={() => setShowCreate(true)}><Plus className="h-4 w-4" /> Create Project</Button>} />
              )}
              {/* Pagination */}
              {data && data.totalPages > 1 && (
                <div className="flex items-center justify-between border-t border-border px-4 py-3">
                  <p className="text-sm text-muted-foreground">Showing {data.items.length} of {data.total} projects</p>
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

      {/* Create Dialog */}
      <Dialog open={showCreate} onOpenChange={setShowCreate}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 px-6">
            <FormField label="Project Name" error={errors.name?.message}>
              <Input
                placeholder="My awesome project"
                {...register('name', {
                  onChange: (e) => {
                    setValue('slug', e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
                  }
                })}
              />
            </FormField>
            <FormField label="Slug" error={errors.slug?.message}>
              <Input placeholder="my-awesome-project" {...register('slug')} />
            </FormField>
            <FormField label="Description (optional)" error={errors.description?.message}>
              <Input placeholder="What this project does..." {...register('description')} />
            </FormField>
          </form>
          <DialogFooter>
            <Button variant="outline" onClick={() => { setShowCreate(false); reset(); }}>Cancel</Button>
            <Button onClick={handleSubmit(onSubmit)} loading={createMutation.isPending}>Create Project</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirm */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(o) => !o && setDeleteTarget(null)}
        title="Delete Project?"
        description="This will permanently delete the project and all associated queues and jobs. This cannot be undone."
        confirmLabel="Delete Project"
        destructive
        onConfirm={() => deleteTarget && deleteMutation.mutate(deleteTarget)}
        loading={deleteMutation.isPending}
      />
    </div>
  );
}
