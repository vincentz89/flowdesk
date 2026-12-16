import { getServerEnv } from "@/config/env";

export interface AirtableRecord<TFields = Record<string, unknown>> {
  id: string;
  createdTime: string;
  fields: TFields;
}

interface AirtableListResponse<TFields> {
  records: AirtableRecord<TFields>[];
  offset?: string;
}

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

export class AirtableApiError extends Error {
  constructor(
    message: string,
    public readonly statusCode: number
  ) {
    super(message);
    this.name = "AirtableApiError";
  }
}

const CACHE_TTL_MS = 60_000;
const MAX_RETRIES = 3;
const readCache = new Map<string, CacheEntry<unknown>>();
const inFlightRequests = new Map<string, Promise<unknown>>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export class AirtableClient {
  private readonly baseUrl: string;
  private readonly token: string;

  constructor() {
    const env = getServerEnv();
    this.token = env.AIRTABLE_PERSONAL_ACCESS_TOKEN;
    this.baseUrl = `https://api.airtable.com/v0/${encodeURIComponent(
      env.AIRTABLE_BASE_ID
    )}/${encodeURIComponent(env.AIRTABLE_REQUESTS_TABLE_ID)}`;
  }

  public invalidateCache(): void {
    readCache.clear();
  }

  private async request<T>(
    url: string,
    init: RequestInit = {},
    attempt = 0
  ): Promise<T> {
    const response = await fetch(url, {
      ...init,
      headers: {
        Authorization: `Bearer ${this.token}`,
        "Content-Type": "application/json",
        ...init.headers,
      },
      cache: "no-store",
    });

    if (response.status === 429 || (response.status >= 500 && response.status < 600)) {
      if (attempt < MAX_RETRIES) {
        const retryAfterHeader = response.headers.get("Retry-After");
        const delayMs = retryAfterHeader
          ? Number(retryAfterHeader) * 1000
          : Math.pow(2, attempt) * 500 + Math.floor(Math.random() * 200);
        await sleep(delayMs);
        return this.request<T>(url, init, attempt + 1);
      }
      throw new AirtableApiError("Upstream data store temporarily unavailable", response.status);
    }

    if (!response.ok) {
      throw new AirtableApiError("Failed to communicate with data store", response.status);
    }

    return (await response.json()) as T;
  }

  public async listRecords<TFields>(params?: {
    filterByFormula?: string;
    view?: string;
    maxRecords?: number;
  }): Promise<AirtableRecord<TFields>[]> {
    const cacheKey = JSON.stringify(params ?? {});
    const cached = readCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as AirtableRecord<TFields>[];
    }

    const pending = inFlightRequests.get(cacheKey);
    if (pending) {
      return pending as Promise<AirtableRecord<TFields>[]>;
    }

    const fetchPromise = (async () => {
      const allRecords: AirtableRecord<TFields>[] = [];
      let offset: string | undefined;

      do {
        const searchParams = new URLSearchParams();
        if (params?.filterByFormula) {
          searchParams.set("filterByFormula", params.filterByFormula);
        }
        if (params?.view) {
          searchParams.set("view", params.view);
        }
        if (params?.maxRecords) {
          searchParams.set("maxRecords", String(params.maxRecords));
        }
        searchParams.set("sort[0][field]", "Created At");
        searchParams.set("sort[0][direction]", "desc");
        if (offset) {
          searchParams.set("offset", offset);
        }

        const url = `${this.baseUrl}?${searchParams.toString()}`;
        const page = await this.request<AirtableListResponse<TFields>>(url, {
          method: "GET",
        });

        allRecords.push(...page.records);
        offset = page.offset;
      } while (offset);

      readCache.set(cacheKey, {
        data: allRecords,
        expiresAt: Date.now() + CACHE_TTL_MS,
      });

      return allRecords;
    })().finally(() => {
      inFlightRequests.delete(cacheKey);
    });

    inFlightRequests.set(cacheKey, fetchPromise);
    return fetchPromise;
  }

  public async getRecord<TFields>(recordId: string): Promise<AirtableRecord<TFields>> {
    const cacheKey = `record:${recordId}`;
    const cached = readCache.get(cacheKey);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as AirtableRecord<TFields>;
    }

    const url = `${this.baseUrl}/${encodeURIComponent(recordId)}`;
    const record = await this.request<AirtableRecord<TFields>>(url, { method: "GET" });

    readCache.set(cacheKey, {
      data: record,
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return record;
  }

  public async createRecord<TFields>(
    fields: Partial<TFields>
  ): Promise<AirtableRecord<TFields>> {
    const record = await this.request<AirtableRecord<TFields>>(this.baseUrl, {
      method: "POST",
      body: JSON.stringify({ fields }),
    });
    this.invalidateCache();
    return record;
  }

  public async updateRecord<TFields>(
    recordId: string,
    fields: Partial<TFields>
  ): Promise<AirtableRecord<TFields>> {
    const url = `${this.baseUrl}/${encodeURIComponent(recordId)}`;
    const record = await this.request<AirtableRecord<TFields>>(url, {
      method: "PATCH",
      body: JSON.stringify({ fields }),
    });
    this.invalidateCache();
    return record;
  }
}