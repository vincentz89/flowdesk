import { z } from "zod";

const envSchema = z.object({
  AIRTABLE_PERSONAL_ACCESS_TOKEN: z.string().min(1),
  AIRTABLE_BASE_ID: z.string().min(1),
  AIRTABLE_REQUESTS_TABLE_ID: z.string().min(1).default("SERVICE REQUESTS"),
  AUTH_SECRET: z.string().min(16),
  GITHUB_CLIENT_ID: z.string().min(1),
  GITHUB_CLIENT_SECRET: z.string().min(1),
  ADMIN_EMAIL_ALLOWLIST: z.string().default(""),
  NEXT_PUBLIC_APP_URL: z.string().url().default("http://localhost:3000"),
});

export type ServerEnv = z.infer<typeof envSchema>;

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (cachedEnv) return cachedEnv;
  const parsed = envSchema.safeParse(process.env);
  if (!parsed.success) {
    throw new Error("Invalid server environment configuration.");
  }
  cachedEnv = parsed.data;
  return cachedEnv;
}

export function getAdminAllowlist(): string[] {
  const { ADMIN_EMAIL_ALLOWLIST } = getServerEnv();
  return ADMIN_EMAIL_ALLOWLIST.split(",")
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
}