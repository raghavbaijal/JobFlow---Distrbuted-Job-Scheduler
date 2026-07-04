export interface IDomainEvent<T = unknown> {
  eventId: string;
  eventName: string;
  occurredAt: Date;
  payload: T;
  correlationId?: string;
  userId?: string;
}

export const EVENT_NAMES = {
  USER_REGISTERED: 'user.registered',
  USER_LOGGED_IN: 'user.logged_in',
  ORGANIZATION_CREATED: 'organization.created',
  PROJECT_CREATED: 'project.created',
} as const;

export type EventName = (typeof EVENT_NAMES)[keyof typeof EVENT_NAMES];

export interface UserRegisteredEventPayload {
  userId: string;
  email: string;
  firstName?: string;
  lastName?: string;
}

export interface UserLoggedInEventPayload {
  userId: string;
  email: string;
  ipAddress?: string;
}

export interface OrganizationCreatedEventPayload {
  organizationId: string;
  name: string;
  slug: string;
  ownerUserId: string;
}

export interface ProjectCreatedEventPayload {
  projectId: string;
  organizationId: string;
  name: string;
  slug: string;
}
