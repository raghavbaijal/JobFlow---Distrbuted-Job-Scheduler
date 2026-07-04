export interface ProjectCreatedEvent {
  eventId: string;
  eventName: 'project.created';
  timestamp: Date;
  payload: {
    projectId: string;
    organizationId: string;
    name: string;
    slug: string;
    description: string | null;
    metadata: Record<string, unknown> | null;
    creatorUserId: string;
  };
}

export interface ProjectUpdatedEvent {
  eventId: string;
  eventName: 'project.updated';
  timestamp: Date;
  payload: {
    projectId: string;
    organizationId: string;
    name: string;
    slug: string;
    description: string | null;
    metadata: Record<string, unknown> | null;
    editorUserId: string;
    previousState: {
      name: string;
      slug: string;
      description: string | null;
      metadata: Record<string, unknown> | null;
    };
  };
}

export interface ProjectDeletedEvent {
  eventId: string;
  eventName: 'project.deleted';
  timestamp: Date;
  payload: {
    projectId: string;
    organizationId: string;
    deletedByUserId: string;
  };
}

export interface ProjectArchivedEvent {
  eventId: string;
  eventName: 'project.archived';
  timestamp: Date;
  payload: {
    projectId: string;
    organizationId: string;
    archivedByUserId: string;
  };
}

export interface ProjectRestoredEvent {
  eventId: string;
  eventName: 'project.restored';
  timestamp: Date;
  payload: {
    projectId: string;
    organizationId: string;
    restoredByUserId: string;
  };
}
