export type NeonFilterOp = 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'like' | 'ilike' | 'in' | 'is';

export interface NeonFilter {
  column: string;
  op: NeonFilterOp;
  value: unknown;
}

export interface NeonOrder {
  column: string;
  ascending?: boolean;
}

export interface NeonQueryOptions {
  select?: string;
  filters?: NeonFilter[];
  order?: NeonOrder;
  limit?: number;
  offset?: number;
  returning?: string;
}

export interface NeonApiError {
  message: string;
  code?: string;
  hint?: string | null;
}

export interface NeonApiResponse<T> {
  data: T | null;
  error: NeonApiError | null;
  count: number;
}

const apiUrl = import.meta.env.VITE_NEON_API_URL;
const apiKey = import.meta.env.VITE_NEON_API_KEY;

function ensureConfig() {
  if (!apiUrl || !apiKey) {
    throw new Error('Missing Neon API environment variables');
  }
}

async function request<T>(payload: Record<string, unknown>): Promise<NeonApiResponse<T>> {
  ensureConfig();

  const response = await fetch(apiUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': apiKey,
    },
    body: JSON.stringify(payload),
  });

  const body = await response.json().catch(() => null);

  if (!response.ok || body?.error) {
    const error = body?.error || {
      message: `HTTP ${response.status}`,
      code: 'HTTP_ERROR',
      hint: null,
    };

    return {
      data: null,
      error,
      count: 0,
    };
  }

  return body as NeonApiResponse<T>;
}

export const neonDb = {
  select<T = Record<string, unknown>>(table: string, options: NeonQueryOptions = {}) {
    return request<T[]>({
      table,
      operation: 'select',
      select: options.select || '*',
      filters: options.filters || [],
      order: options.order,
      limit: options.limit,
      offset: options.offset,
      returning: options.returning || '*',
    });
  },

  insert<T = Record<string, unknown>>(table: string, data: unknown, returning = '*') {
    return request<T[]>({
      table,
      operation: 'insert',
      data,
      returning,
    });
  },

  update<T = Record<string, unknown>>(table: string, filters: NeonFilter[], data: unknown, returning = '*') {
    return request<T[]>({
      table,
      operation: 'update',
      filters,
      update: data,
      returning,
    });
  },

  delete<T = Record<string, unknown>>(table: string, filters: NeonFilter[], returning = '*') {
    return request<T[]>({
      table,
      operation: 'delete',
      filters,
      returning,
    });
  },

  upsert<T = Record<string, unknown>>(table: string, data: unknown, onConflict: string, returning = '*') {
    return request<T[]>({
      table,
      operation: 'upsert',
      data,
      onConflict,
      returning,
    });
  },
};

export default neonDb;
