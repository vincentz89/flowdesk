export const typeDefs = /* GraphQL */ `
  enum RequestStatus {
    NEW
    IN_REVIEW
    IN_PROGRESS
    RESOLVED
    CLOSED
  }

  enum RequestPriority {
    LOW
    NORMAL
    HIGH
    URGENT
  }

  type StatusHistoryEntry {
    status: RequestStatus!
    changedAt: String!
    changedBy: String!
    note: String
  }

  type ServiceRequest {
    requestId: String!
    fullName: String!
    email: String!
    company: String!
    serviceCategory: String!
    subject: String!
    description: String!
    priority: RequestPriority!
    status: RequestStatus!
    source: String!
    createdAt: String!
    updatedAt: String!
    statusHistory: [StatusHistoryEntry!]!
    internalNotes: String!
  }

  type PublicRequestView {
    requestId: String!
    status: RequestStatus!
    serviceCategory: String!
    createdAt: String!
    updatedAt: String!
  }

  type PaginatedRequests {
    items: [ServiceRequest!]!
    total: Int!
    page: Int!
    pageSize: Int!
    totalPages: Int!
  }

  type PriorityBreakdown {
    low: Int!
    normal: Int!
    high: Int!
    urgent: Int!
  }

  type DashboardSummary {
    total: Int!
    newCount: Int!
    inReviewCount: Int!
    inProgressCount: Int!
    resolvedCount: Int!
    closedCount: Int!
    byPriority: PriorityBreakdown!
    recentRequests: [ServiceRequest!]!
  }

  type SubmitRequestPayload {
    success: Boolean!
    requestId: String!
    message: String!
  }

  input SubmitRequestInput {
    fullName: String!
    email: String!
    company: String
    serviceCategory: String!
    subject: String!
    description: String!
    priority: RequestPriority
    additionalInfo: String
    website: String
  }

  input RequestsFilterInput {
    search: String
    status: RequestStatus
    priority: RequestPriority
    page: Int
    pageSize: Int
  }

  type Query {
    requests(filter: RequestsFilterInput): PaginatedRequests!
    requestById(requestId: String!): ServiceRequest
    requestByPublicId(requestId: String!): PublicRequestView
    dashboardSummary: DashboardSummary!
  }

  type Mutation {
    submitRequest(input: SubmitRequestInput!): SubmitRequestPayload!
    updateRequestStatus(
      requestId: String!
      status: RequestStatus!
      note: String
    ): ServiceRequest!
    updateRequestPriority(
      requestId: String!
      priority: RequestPriority!
    ): ServiceRequest!
    addInternalNote(requestId: String!, note: String!): ServiceRequest!
  }
`;