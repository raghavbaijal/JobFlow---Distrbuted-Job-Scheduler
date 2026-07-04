export async function apiRequestSimulate(params: { limit: number; page: number }) {
  return {
    success: true,
    page: params.page,
    limit: params.limit,
    total: 2,
    items: [
      {
        id: 'p1',
        name: 'Sync Core',
        slug: 'sync-core',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
      {
        id: 'p2',
        name: 'Analytics API',
        slug: 'analytics-api',
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
      },
    ],
  };
}
