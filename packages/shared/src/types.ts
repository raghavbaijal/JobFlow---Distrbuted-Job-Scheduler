export interface PaginatedResult<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    totalCount: number;
    totalPages: number;
  };
}

export type DeepPartial<T> = T extends unknown ? { [P in keyof T]?: DeepPartial<T[P]> } : never;
