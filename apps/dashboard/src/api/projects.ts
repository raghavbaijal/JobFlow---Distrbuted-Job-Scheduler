import apiClient from '@/lib/api-client';
import type { Project, ProjectWithMetrics, PaginatedResponse } from '@/types';

export interface ProjectQueryParams {
  organizationId: string;
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface CreateProjectInput {
  name: string;
  slug: string;
  description?: string;
  metadata?: Record<string, unknown>;
}

export const projectsApi = {
  list: async (params: ProjectQueryParams): Promise<PaginatedResponse<ProjectWithMetrics>> => {
    const { data } = await apiClient.get('/projects', { params });
    return data.data;
  },
  getById: async (id: string, organizationId: string): Promise<ProjectWithMetrics> => {
    const { data } = await apiClient.get(`/projects/${id}`, { params: { organizationId } });
    return data.data;
  },
  create: async (organizationId: string, input: CreateProjectInput): Promise<Project> => {
    const { data } = await apiClient.post('/projects', input, { params: { organizationId } });
    return data.data;
  },
  update: async (id: string, organizationId: string, input: Partial<CreateProjectInput> & { status?: string }): Promise<Project> => {
    const { data } = await apiClient.patch(`/projects/${id}`, input, { params: { organizationId } });
    return data.data;
  },
  delete: async (id: string, organizationId: string): Promise<void> => {
    await apiClient.delete(`/projects/${id}`, { params: { organizationId } });
  },
};
