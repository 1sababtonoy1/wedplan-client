import { betterAuth, APIError } from "better-auth";
import { MongoClient, ObjectId } from "mongodb";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import {admin} from "better-auth/plugins"


const client = new MongoClient(process.env.BETTER_AUTH_DB_URI as string);
const db = client.db('wedplandb');

export const auth = betterAuth({
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 6,
  },
  user: {
    additionalFields: {
      role: {
        type: ["customer", "vendor", "admin"],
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
          const allowedRole = user.role === "vendor" ? "vendor" : "customer";
          const trimmedBusinessName =
            allowedRole === "vendor" && typeof user.businessName === "string"
              ? user.businessName.trim() || undefined
              : undefined;
          return {
            data: {
              ...user,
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
            clientId: process.env.GOOGLE_CLIENT_ID as string, 
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string, 
        }, 
    },
    plugins:[
      admin(),
    ],
  database: mongodbAdapter(db, {
    client,
  }),
});