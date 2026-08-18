const typeDefs = `#graphql
  type User {
    id: ID!
    email: String!
    name: String!
    role: String!
    loginAt: String
  }

  type AuthPayload {
    success: Boolean!
    token: String
    sessionId: String
    user: User
    message: String
  }

  type ServiceHealth {
    status: String!
    service: String!
    uptime: Int!
    redisMode: String!
  }

  type Query {
    me: User
    users: [User!]!
    health: ServiceHealth!
  }

  type Mutation {
    login(email: String!, password: String!): AuthPayload!
    logout: Boolean!
  }
`;

module.exports = typeDefs;
