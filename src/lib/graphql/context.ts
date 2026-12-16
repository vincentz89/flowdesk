import { auth, isAuthorizedAdminEmail } from "@/lib/auth/auth";

export interface GraphQLContext {
  adminEmail: string | null;
  isAdmin: boolean;
  clientIp: string;
}

export async function createGraphQLContext(request: Request): Promise<GraphQLContext> {
  const session = await auth();
  const email = session?.user?.email ?? null;
  const isAdmin = isAuthorizedAdminEmail(email);

  const forwarded = request.headers.get("x-forwarded-for");
  const clientIp = forwarded ? forwarded.split(",")[0].trim() : "unknown";

  return {
    adminEmail: isAdmin ? email : null,
    isAdmin,
    clientIp,
  };
}