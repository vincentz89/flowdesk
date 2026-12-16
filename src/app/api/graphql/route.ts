import { createSchema, createYoga } from "graphql-yoga";
import { createGraphQLContext, type GraphQLContext } from "@/lib/graphql/context";
import { resolvers } from "@/lib/graphql/resolvers";
import { typeDefs } from "@/lib/graphql/schema";

const yoga = createYoga<{ request: Request }, GraphQLContext>({
  schema: createSchema({
    typeDefs,
    resolvers,
  }),
  graphqlEndpoint: "/api/graphql",
  context: ({ request }) => createGraphQLContext(request),
  fetchAPI: { Response },
});

export async function GET(request: Request) {
  return yoga.handleRequest(request, { request });
}

export async function POST(request: Request) {
  return yoga.handleRequest(request, { request });
}