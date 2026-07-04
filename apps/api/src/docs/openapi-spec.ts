export const openApiSpec = {
  openapi: '3.1.0',
  info: {
    title: 'Distributed Job Scheduler API Gateway',
    description: 'Enterprise-grade background worker and task queue manager service endpoints.',
    version: '1.0.0',
  },
  servers: [
    {
      url: 'http://localhost:4000',
      description: 'Local Development Gateway',
    },
  ],
  security: [
    {
      BearerAuth: [],
    },
  ],
  paths: {
    '/live': {
      get: {
        summary: 'Fast Liveness Probe',
        description: 'Verifies the server container process is running and accepting TCP traffic.',
        security: [],
        responses: {
          '200': {
            description: 'Server process is alive.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/SuccessResponse',
                },
              },
            },
          },
        },
      },
    },
    '/ready': {
      get: {
        summary: 'Downstream Readiness Probe',
        description: 'Verifies that downstream data store attachments (PostgreSQL) are operational.',
        security: [],
        responses: {
          '200': {
            description: 'Integrations are active and ready.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/SuccessResponse',
                },
              },
            },
          },
          '503': {
            description: 'Database or integration is offline.',
            content: {
              'application/json': {
                schema: {
                  $ref: '#/components/schemas/FailureResponse',
                },
              },
            },
          },
        },
      },
    },
    '/health': {
      get: {
        summary: 'Detailed Telemetry Report',
        description: 'Returns telemetry information, memory profiles, database latencies, and platform uptime metrics.',
        security: [],
        responses: {
          '200': {
            description: 'Server operational diagnostics.',
          },
        },
      },
    },
    '/auth/register': {
      post: {
        summary: 'Register a New User',
        description: 'Creates a new user profile, spins up a personal workspace organisation, and launches an authentication session. Sets a secure HTTPOnly cookie carrying the refresh token, and returns the short-lived Bearer access token.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/RegisterRequest',
              },
            },
          },
        },
        responses: {
          '201': {
            description: 'Account and session initialized successfully.',
            headers: {
              'Set-Cookie': {
                schema: {
                  type: 'string',
                  example: 'refresh_token=abc123xyz...; Path=/auth; HttpOnly; Secure; SameSite=Lax',
                },
              },
            },
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/AuthResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/login': {
      post: {
        summary: 'Authenticate User Credentials',
        description: 'Verifies email and password. Launches a session, sets the refresh token cookie, and returns the access token.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                $ref: '#/components/schemas/LoginRequest',
              },
            },
          },
        },
        responses: {
          '200': {
            description: 'Login successful.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/AuthResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/refresh': {
      post: {
        summary: 'Rotate Session Tokens',
        description: 'Exchanges the HTTPOnly refresh token cookie for a new access token and rotated refresh token cookie.',
        security: [
          { CookieAuth: [] },
        ],
        responses: {
          '200': {
            description: 'Session rotated.',
          },
        },
      },
    },
    '/auth/logout': {
      post: {
        summary: 'Terminate Session',
        description: 'Revokes the current active session and clears the client HTTPOnly cookie.',
        responses: {
          '200': {
            description: 'Logout success.',
          },
        },
      },
    },
    '/auth/me': {
      get: {
        summary: 'Retrieve Authenticated User Context',
        description: 'Returns profile details and organisation memberships for the currently active user.',
        responses: {
          '200': {
            description: 'User details fetched successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/CurrentUser' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/auth/sessions': {
      get: {
        summary: 'List Active Session Identities',
        description: 'Surfaces session identifier, authenticated user identifier, and active role payloads.',
        responses: {
          '200': {
            description: 'Session list fetched.',
          },
        },
      },
      delete: {
        summary: 'Revoke All Device Sessions',
        description: 'Revokes every active token set belonging to the user.',
        responses: {
          '200': {
            description: 'All sessions successfully revoked.',
          },
        },
      },
    },
    '/organizations': {
      get: {
        summary: "List User's Organizations",
        description: 'Returns all organizations the authenticated user belongs to.',
        responses: {
          '200': {
            description: 'List of user organizations.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'array',
                      items: { $ref: '#/components/schemas/OrganizationListItem' },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/organizations/{id}': {
      get: {
        summary: 'Get Organization Details',
        description: 'Returns organization details including member and project counts.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Organization details.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/OrganizationDetail' },
                  },
                },
              },
            },
          },
        },
      },
      patch: {
        summary: 'Update Organization',
        description: 'Allows updating organization name.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateOrganizationRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Organization updated.',
          },
        },
      },
    },
    '/projects': {
      post: {
        summary: 'Create Project',
        description: 'Creates a new background task tracking project.',
        parameters: [
          {
            name: 'organizationId',
            in: 'query',
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateProjectRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Project created successfully.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/ProjectResponse' },
                  },
                },
              },
            },
          },
        },
      },
      get: {
        summary: 'List Projects',
        description: 'Returns list of projects with sorting, searching, and status filters.',
        parameters: [
          {
            name: 'organizationId',
            in: 'query',
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'List of projects.',
          },
        },
      },
    },
    '/projects/{projectId}': {
      get: {
        summary: 'Get Project Details',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Project config.',
          },
        },
      },
      patch: {
        summary: 'Update Project',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateProjectRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Project updated.',
          },
        },
      },
      delete: {
        summary: 'Soft Delete Project',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Project soft deleted.',
          },
        },
      },
    },
    '/projects/{projectId}/queues': {
      post: {
        summary: 'Create Queue',
        description: 'Creates a new task queue inside the target project. Restricted to OWNER or ADMIN.',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateQueueRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Queue created.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/QueueResponse' },
                  },
                },
              },
            },
          },
        },
      },
      get: {
        summary: 'List Queues in Project',
        description: 'Retrieves all queues in the project, supported by search, status filter, and sorting.',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 20 },
          },
          {
            name: 'search',
            in: 'query',
            schema: { type: 'string' },
          },
          {
            name: 'state',
            in: 'query',
            schema: { type: 'string', enum: ['ACTIVE', 'PAUSED', 'DRAINING', 'DISABLED'] },
          },
        ],
        responses: {
          '200': {
            description: 'Queues list retrieved.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        items: {
                          type: 'array',
                          items: { $ref: '#/components/schemas/QueueResponse' },
                        },
                        total: { type: 'integer', example: 1 },
                        page: { type: 'integer', example: 1 },
                        limit: { type: 'integer', example: 20 },
                        totalPages: { type: 'integer', example: 1 },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/queues/{queueId}': {
      get: {
        summary: 'Get Queue Details',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Queue config details.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/QueueResponse' },
                  },
                },
              },
            },
          },
        },
      },
      patch: {
        summary: 'Update Queue Configuration',
        description: 'Updates descriptive, concurrency, priority, timeouts, or policy details. OWNER or ADMIN.',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateQueueRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Queue updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/QueueResponse' },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        summary: 'Delete Queue',
        description: 'Permanently deletes the queue. Restricted to OWNER only.',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Queue deleted.',
          },
        },
      },
    },
    '/queues/{queueId}/pause': {
      post: {
        summary: 'Pause Queue',
        description: 'Transitions queue state to PAUSED. Block claiming of new tasks.',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Queue paused.',
          },
        },
      },
    },
    '/queues/{queueId}/resume': {
      post: {
        summary: 'Resume Queue',
        description: 'Transitions queue state to ACTIVE. Resumes claiming of tasks.',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Queue resumed.',
          },
        },
      },
    },
    '/queues/{queueId}/metrics': {
      get: {
        summary: 'Get Queue Metrics',
        description: 'Computes and returns live queue counts, throughput, average execution times, and worker profiles.',
        parameters: [
          {
            name: 'queueId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Live queue metrics.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/QueueMetricsResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/projects/{projectId}/retry-policies': {
      post: {
        summary: 'Create Retry Policy',
        description: 'Registers a new retry backoff policy configuration. OWNER or ADMIN.',
        parameters: [
          {
            name: 'projectId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/CreateRetryPolicyRequest' },
            },
          },
        },
        responses: {
          '201': {
            description: 'Retry policy created.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/RetryPolicyResponse' },
                  },
                },
              },
            },
          },
        },
      },
    },
    '/retry-policies/{policyId}': {
      patch: {
        summary: 'Update Retry Policy',
        parameters: [
          {
            name: 'policyId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/UpdateRetryPolicyRequest' },
            },
          },
        },
        responses: {
          '200': {
            description: 'Policy updated.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: { $ref: '#/components/schemas/RetryPolicyResponse' },
                  },
                },
              },
            },
          },
        },
      },
      delete: {
        summary: 'Delete Retry Policy',
        description: 'Permanently deletes policy from project. OWNER only.',
        parameters: [
          {
            name: 'policyId',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Policy deleted.',
          },
        },
      },
    },
    '/workers': {
      get: {
        summary: 'List Registered Workers',
        description: 'Queries active or inactive workers associated with a project. Requires ORGANIZATION member role.',
        parameters: [
          {
            name: 'projectId',
            in: 'query',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
          {
            name: 'page',
            in: 'query',
            schema: { type: 'integer', default: 1 },
          },
          {
            name: 'limit',
            in: 'query',
            schema: { type: 'integer', default: 20 },
          },
          {
            name: 'status',
            in: 'query',
            schema: { type: 'string', enum: ['ACTIVE', 'INACTIVE'] },
          },
        ],
        responses: {
          '200': {
            description: 'Workers list retrieved successfully.',
          },
        },
      },
    },
    '/workers/{id}': {
      get: {
        summary: 'Get Worker Details',
        description: 'Retrieves metadata, status, heartbeat age and runtime statistics for a worker instance.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Worker detail retrieved successfully.',
          },
        },
      },
    },
    '/workers/{id}/jobs': {
      get: {
        summary: 'List Active Claimed Jobs',
        description: 'Returns all jobs currently running or locked under this worker instance lease.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Active jobs list retrieved.',
          },
        },
      },
    },
    '/workers/{id}/pause': {
      post: {
        summary: 'Pause Worker Instance',
        description: 'Transitions a worker status to INACTIVE. Restricts worker from claiming new tasks. OWNER/ADMIN only.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Worker successfully paused.',
          },
        },
      },
    },
    '/workers/{id}/resume': {
      post: {
        summary: 'Resume Worker Instance',
        description: 'Transitions worker status back to ACTIVE to resume polling. OWNER/ADMIN only.',
        parameters: [
          {
            name: 'id',
            in: 'path',
            required: true,
            schema: { type: 'string', format: 'uuid' },
          },
        ],
        responses: {
          '200': {
            description: 'Worker successfully resumed.',
          },
        },
      },
    },
  },
  components: {
    securitySchemes: {
      BearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
      CookieAuth: {
        type: 'apiKey',
        in: 'cookie',
        name: 'refresh_token',
      },
    },
    schemas: {
      SuccessResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
        },
      },
      FailureResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'VALIDATION_ERROR' },
              message: { type: 'string', example: 'Validation Failed' },
              details: { type: 'object', nullable: true },
              requestId: { type: 'string', example: '85ab89d5-7fd0-4cc8-8d4e-b56574fbc11e' },
              timestamp: { type: 'string', example: '2026-07-04T00:00:00.000Z' },
            },
          },
        },
      },
      RegisterRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'dev@example.com' },
          password: { type: 'string', format: 'password', minLength: 8, example: 'SuperSecurePass123!' },
          firstName: { type: 'string', example: 'Jane' },
          lastName: { type: 'string', example: 'Doe' },
          organizationName: { type: 'string', example: 'Acme Corp' },
        },
      },
      LoginRequest: {
        type: 'object',
        required: ['email', 'password'],
        properties: {
          email: { type: 'string', format: 'email', example: 'dev@example.com' },
          password: { type: 'string', format: 'password', example: 'SuperSecurePass123!' },
        },
      },
      AuthResponse: {
        type: 'object',
        properties: {
          user: {
            type: 'object',
            properties: {
              id: { type: 'string', example: 'user_01jhg73jds...' },
              email: { type: 'string', example: 'dev@example.com' },
            },
          },
          accessToken: { type: 'string', example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' },
        },
      },
      CurrentUser: {
        type: 'object',
        properties: {
          id: { type: 'string', example: 'user_01jhg73ds...' },
          email: { type: 'string', example: 'dev@example.com' },
        },
      },
      OrganizationListItem: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
          userRole: { type: 'string' },
        },
      },
      OrganizationDetail: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
          memberCount: { type: 'integer' },
          projectCount: { type: 'integer' },
        },
      },
      UpdateOrganizationRequest: {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      },
      CreateProjectRequest: {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      },
      UpdateProjectRequest: {
        type: 'object',
        properties: {
          name: { type: 'string' },
        },
      },
      ProjectResponse: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          slug: { type: 'string' },
        },
      },
      CreateQueueRequest: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'email-sending' },
          description: { type: 'string', example: 'Transactional email queue' },
          concurrencyLimit: { type: 'integer', default: 10 },
          priority: { type: 'integer', default: 0 },
          maxRetries: { type: 'integer', default: 3 },
          visibilityTimeout: { type: 'integer', default: 30 },
          pollingInterval: { type: 'integer', default: 1000 },
          isDefault: { type: 'boolean', default: false },
          defaultRetryPolicyId: { type: 'string', format: 'uuid', nullable: true },
          metadata: { type: 'object', nullable: true },
        },
      },
      UpdateQueueRequest: {
        type: 'object',
        properties: {
          description: { type: 'string', nullable: true },
          concurrencyLimit: { type: 'integer' },
          priority: { type: 'integer' },
          maxRetries: { type: 'integer' },
          visibilityTimeout: { type: 'integer' },
          pollingInterval: { type: 'integer' },
          isDefault: { type: 'boolean' },
          state: { type: 'string', enum: ['ACTIVE', 'PAUSED', 'DRAINING', 'DISABLED'] },
          defaultRetryPolicyId: { type: 'string', format: 'uuid', nullable: true },
          metadata: { type: 'object', nullable: true },
        },
      },
      QueueResponse: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid', example: 'que-123...' },
          projectId: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          description: { type: 'string', nullable: true },
          concurrencyLimit: { type: 'integer' },
          priority: { type: 'integer' },
          maxRetries: { type: 'integer' },
          visibilityTimeout: { type: 'integer' },
          pollingInterval: { type: 'integer' },
          isDefault: { type: 'boolean' },
          state: { type: 'string', enum: ['ACTIVE', 'PAUSED', 'DRAINING', 'DISABLED'] },
          defaultRetryPolicyId: { type: 'string', format: 'uuid', nullable: true },
          metadata: { type: 'object', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      QueueMetricsResponse: {
        type: 'object',
        properties: {
          queueId: { type: 'string', format: 'uuid' },
          queuedJobs: { type: 'integer' },
          scheduledJobs: { type: 'integer' },
          runningJobs: { type: 'integer' },
          completedJobs: { type: 'integer' },
          failedJobs: { type: 'integer' },
          retriedJobs: { type: 'integer' },
          deadLetterJobs: { type: 'integer' },
          workerCount: { type: 'integer' },
          averageExecutionTime: { type: 'integer', description: 'Avg time in ms' },
          throughput: { type: 'number', description: 'Avg jobs/sec processed' },
          lastProcessedAt: { type: 'string', format: 'date-time', nullable: true },
        },
      },
      CreateRetryPolicyRequest: {
        type: 'object',
        required: ['name'],
        properties: {
          name: { type: 'string', example: 'exponential-backoff' },
          maxAttempts: { type: 'integer', default: 3 },
          backoffType: { type: 'string', enum: ['CONSTANT', 'LINEAR', 'EXPONENTIAL'], default: 'EXPONENTIAL' },
          backoffDelayMs: { type: 'integer', default: 1000 },
          maxBackoffDelayMs: { type: 'integer', default: 60000 },
          backoffMultiplier: { type: 'number', default: 2.0 },
        },
      },
      UpdateRetryPolicyRequest: {
        type: 'object',
        properties: {
          maxAttempts: { type: 'integer' },
          backoffType: { type: 'string', enum: ['CONSTANT', 'LINEAR', 'EXPONENTIAL'] },
          backoffDelayMs: { type: 'integer' },
          maxBackoffDelayMs: { type: 'integer' },
          backoffMultiplier: { type: 'number' },
        },
      },
      RetryPolicyResponse: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          projectId: { type: 'string', format: 'uuid' },
          name: { type: 'string' },
          maxAttempts: { type: 'integer' },
          backoffType: { type: 'string', enum: ['CONSTANT', 'LINEAR', 'EXPONENTIAL'] },
          backoffDelayMs: { type: 'integer' },
          maxBackoffDelayMs: { type: 'integer' },
          backoffMultiplier: { type: 'number' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
    },
  },
};
export type OpenApiSpec = typeof openApiSpec;
