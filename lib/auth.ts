import { betterAuth, APIError } from "better-auth";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import {admin} from "better-auth/plugins"


const client = new MongoClient(process.env.BETTER_AUTH_DB_URI as string);
const db = client.db('wedplandb');

const baseURL =
  process.env.BETTER_AUTH_URL?.trim() ||
  (process.env.VERCEL_URL
    ? `https://${process.env.VERCEL_URL}`
    : "http://localhost:3000")

const trustedOrigins = Array.from(
  new Set(
    [
      "http://localhost:3000",
      "https://wedplan-client-plum.vercel.app",
      baseURL,
      process.env.BETTER_AUTH_URL?.trim(),
      process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : undefined,
      process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : undefined,
    ].filter((origin): origin is string => Boolean(origin))
  )
)

export const auth = betterAuth({
  baseURL,
  trustedOrigins,
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      signupRole: {
        type: ["customer", "vendor"],
        defaultValue: "customer",
        input: true,
      },
      businessName: {
        type: "string",
        required: false,
        input: true,
      },
      phone: {
        type: "string",
        required: false,
        input: true,
      },
      location: {
        type: "string",
        required: false,
        input: true,
      },
      bio: {
        type: "string",
        required: false,
        input: true,
      },
      subscriptionPlan: {
        type: ["free", "premium"],
        defaultValue: "free",
        input: false,
      },
      premium: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      subscriptionStatus: {
        type: "string",
        defaultValue: "inactive",
        input: false,
      },
      cancelAtPeriodEnd: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      currentPeriodEnd: {
        type: "string",
        required: false,
        input: false,
      },
      stripeCustomerId: {
        type: "string",
        required: false,
        input: false,
      },
      stripeSubscriptionId: {
        type: "string",
        required: false,
        input: false,
      },
      subscriptionExpiresAt: {
        type: "string",
        required: false,
        input: false,
      },
      blocked: {
        type: "boolean",
        defaultValue: false,
        input: false,
      },
      blockedAt: {
        type: "string",
        required: false,
        input: false,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const allowedRole = user.signupRole === "vendor" ? "vendor" : "customer";
          const trimmedBusinessName =
            allowedRole === "vendor" && typeof user.businessName === "string"
              ? user.businessName.trim() || undefined
              : undefined;
          const { signupRole: _signupRole, ...userData } = user;
          return {
            data: {
              ...userData,
              role: allowedRole,
              businessName: trimmedBusinessName,
            },
          };
        },
      },
    },
    session: {
      create: {
        before: async (session) => {
          const userFilters: Record<string, unknown>[] = [{ id: session.userId }];
          if (ObjectId.isValid(session.userId)) {
            userFilters.push({ _id: new ObjectId(session.userId) });
          } else {
            userFilters.push({ _id: session.userId });
          }
          const userDoc = await db.collection("user").findOne({ $or: userFilters });
          if (userDoc?.blocked === true || userDoc?.banned === true) {
            throw new APIError("FORBIDDEN", {
              message: "Your account has been blocked by an administrator.",
            });
          }
          return { data: session };
        },
      },
    },
  },
  socialProviders: {
        google: { 
            clientId: process.env.BETTER_AUTH_GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.BETTER_AUTH_GOOGLE_CLIENT_SECRET as string,
        }, 
    },
    plugins: [admin({ defaultRole: "customer" })],
  database: mongodbAdapter(db, {
    client,
  }),
});
