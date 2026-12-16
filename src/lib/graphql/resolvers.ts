import { GraphQLError } from "graphql";
import { ZodError } from "zod";
import { AirtableApiError } from "@/lib/airtable/client";
import type { GraphQLContext } from "@/lib/graphql/context";
import { checkRateLimit } from "@/lib/utils/rate-limit";
import { RequestService } from "@/services/request.service";
import type { RequestPriority, RequestStatus, RequestsFilter } from "@/types/request";

let defaultService: RequestService | null = null;

function getDefaultService(): RequestService {
  if (!defaultService) {
    defaultService = new RequestService();
  }
  return defaultService;
}

function requireAdmin(ctx: GraphQLContext): string {
  if (!ctx.isAdmin || !ctx.adminEmail) {
    throw new GraphQLError("Administrator authorization required.", {
      extensions: { code: "UNAUTHORIZED" },
    });
  }
  return ctx.adminEmail;
}

function handleResolverError(error: unknown): never {
  if (error instanceof GraphQLError) throw error;

  if (error instanceof ZodError) {
    throw new GraphQLError(error.issues[0]?.message ?? "Invalid input.", {
      extensions: { code: "BAD_USER_INPUT" },
    });
  }

  if (error instanceof Error && error.message === "REQUEST_NOT_FOUND") {
    throw new GraphQLError("Service request not found.", {
      extensions: { code: "NOT_FOUND" },
    });
  }

  if (error instanceof AirtableApiError) {
    throw new GraphQLError("Unable to process request with backend data store.", {
      extensions: { code: "SERVICE_UNAVAILABLE" },
    });
  }

  throw new GraphQLError("Internal server error.", {
    extensions: { code: "INTERNAL_SERVER_ERROR" },
  });
}

export const resolvers = {
  Query: {
    requests: async (
      _parent: unknown,
      args: { filter?: RequestsFilter },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      try {
        return await getDefaultService().listRequests(args.filter);
      } catch (error) {
        handleResolverError(error);
      }
    },

    requestById: async (
      _parent: unknown,
      args: { requestId: string },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      try {
        return await getDefaultService().getRequestById(args.requestId);
      } catch (error) {
        handleResolverError(error);
      }
    },

    requestByPublicId: async (
      _parent: unknown,
      args: { requestId: string },
      ctx: GraphQLContext
    ) => {
      const rate = checkRateLimit(`track:${ctx.clientIp}`, 30, 60_000);
      if (!rate.allowed) {
        throw new GraphQLError("Too many lookup attempts. Please try again later.", {
          extensions: { code: "TOO_MANY_REQUESTS" },
        });
      }
      try {
        return await getDefaultService().getPublicRequest(args.requestId);
      } catch (error) {
        handleResolverError(error);
      }
    },

    dashboardSummary: async (
      _parent: unknown,
      _args: unknown,
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      try {
        return await getDefaultService().getDashboardSummary();
      } catch (error) {
        handleResolverError(error);
      }
    },
  },

  Mutation: {
    submitRequest: async (
      _parent: unknown,
      args: { input: unknown },
      ctx: GraphQLContext
    ) => {
      const rate = checkRateLimit(`submit:${ctx.clientIp}`, 5, 60_000);
      if (!rate.allowed) {
        throw new GraphQLError("Submission rate limit exceeded. Try again shortly.", {
          extensions: { code: "TOO_MANY_REQUESTS" },
        });
      }

      try {
        const created = await getDefaultService().submitRequest(args.input);
        return {
          success: true,
          requestId: created.requestId,
          message:
            "Request saved successfully. Use your reference ID to track processing status.",
        };
      } catch (error) {
        handleResolverError(error);
      }
    },

    updateRequestStatus: async (
      _parent: unknown,
      args: { requestId: string; status: RequestStatus; note?: string },
      ctx: GraphQLContext
    ) => {
      const adminEmail = requireAdmin(ctx);
      try {
        return await getDefaultService().updateStatus(args, adminEmail);
      } catch (error) {
        handleResolverError(error);
      }
    },

    updateRequestPriority: async (
      _parent: unknown,
      args: { requestId: string; priority: RequestPriority },
      ctx: GraphQLContext
    ) => {
      requireAdmin(ctx);
      try {
        return await getDefaultService().updatePriority(args);
      } catch (error) {
        handleResolverError(error);
      }
    },

    addInternalNote: async (
      _parent: unknown,
      args: { requestId: string; note: string },
      ctx: GraphQLContext
    ) => {
      const adminEmail = requireAdmin(ctx);
      try {
        return await getDefaultService().addInternalNote(args, adminEmail);
      } catch (error) {
        handleResolverError(error);
      }
    },
  },
};