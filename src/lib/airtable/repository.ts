import { AirtableClient } from "@/lib/airtable/client";
import {
  type AirtableRequestFields,
  mapAirtableToRequest,
  mapRequestToAirtableFields,
} from "@/lib/airtable/mapper";
import type { ServiceRequest } from "@/types/request";

function escapeFormulaValue(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

export class RequestRepository {
  constructor(private readonly client: AirtableClient = new AirtableClient()) {}

  public async findAll(): Promise<ServiceRequest[]> {
    const records = await this.client.listRecords<AirtableRequestFields>();
    return records.map(mapAirtableToRequest);
  }

  public async findByRecordId(recordId: string): Promise<ServiceRequest | null> {
    try {
      const record = await this.client.getRecord<AirtableRequestFields>(recordId);
      return mapAirtableToRequest(record);
    } catch {
      return null;
    }
  }

  public async findByRequestId(requestId: string): Promise<ServiceRequest | null> {
    const escaped = escapeFormulaValue(requestId);
    const records = await this.client.listRecords<AirtableRequestFields>({
      filterByFormula: `{Request ID} = '${escaped}'`,
      maxRecords: 1,
    });
    if (records.length === 0) return null;
    return mapAirtableToRequest(records[0]);
  }

  public async create(payload: Omit<ServiceRequest, "id">): Promise<ServiceRequest> {
    const fields = mapRequestToAirtableFields(payload);
    const created = await this.client.createRecord<AirtableRequestFields>(fields);
    return mapAirtableToRequest(created);
  }

  public async update(
    recordId: string,
    updates: Partial<AirtableRequestFields>
  ): Promise<ServiceRequest> {
    const updated = await this.client.updateRecord<AirtableRequestFields>(
      recordId,
      updates
    );
    return mapAirtableToRequest(updated);
  }
}