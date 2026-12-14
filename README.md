<div align="center">

# 💍 WedPlan

### A thoughtful way to plan a wedding—and find the people who make it special.

Discover wedding services, connect with trusted vendors, and keep bookings in one place. WedPlan brings couples, vendors, and administrators together in a curated wedding marketplace.

[🌐 Visit WedPlan](https://wedplan-client-plum.vercel.app/) · [Client repository](https://github.com/1sababtonoy1/wedplan-client) · [Server repository](https://github.com/1sababtonoy1/wedplan-server)

![Next.js](https://img.shields.io/badge/Next.js-16-black?logo=nextdotjs) ![React](https://img.shields.io/badge/React-19-149eca?logo=react) ![TypeScript](https://img.shields.io/badge/TypeScript-5-3178c6?logo=typescript) ![MongoDB](https://img.shields.io/badge/Database-MongoDB-47a248?logo=mongodb)

</div>

---

## ✨ Features

- **A curated service marketplace** to browse wedding venues, photography, florists, catering, styling, and other services.
- **Separate customer and vendor experiences** with role-based dashboards.
- **Vendor service management** to publish service packages, manage availability, and track approval status.
- **Booking requests** for couples and vendors to manage inquiries and responses.
- **Admin tools** for user oversight, service review, and platform transaction history.
- **Premium subscriptions** with Stripe checkout and subscription status tracking.
- **Account and profile settings** with Google sign-in support and profile photo uploads.
- **Responsive interface** with light and dark themes.

## 🧰 Technology Stack

| Area | Technologies |
| --- | --- |
| Web application | Next.js 16, React 19, TypeScript |
| UI | Tailwind CSS 4, Base UI, Lucide icons, Sonner |
| Authentication | Better Auth, Google OAuth |
| Data | MongoDB |
| Payments | Stripe |
| Image uploads | ImgBB |
| API server | Node.js, Express 5 |
| Hosting | Vercel (client) |

## 🚀 Getting Started

WedPlan has a Next.js client and a separate Express API server. Run each in its own terminal. You’ll need Node.js, npm, MongoDB access, and the credentials for the services you want to use.

### 1. Get the code

```bash
git clone https://github.com/1sababtonoy1/wedplan-client.git
git clone https://github.com/1sababtonoy1/wedplan-server.git
```

### 2. Configure the server

```bash
cd wedplan-server
npm install
```

Create a `.env` file in `wedplan-server`:

```env
PORT=5000
DB_USER=your_mongodb_username
DB_PASSWORD=your_mongodb_password
CLIENT_URL=http://localhost:3000
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_PREMIUM_PRICE_ID=your_stripe_price_id
```

`STRIPE_SECRET_KEY` and `STRIPE_PREMIUM_PRICE_ID` are needed for subscription checkout. Keep all secret values private and out of Git.

### 3. Configure the client

```bash
cd ../wedplan-client
npm install
```

Create a `.env.local` file in `wedplan-client`:

```env
BETTER_AUTH_DB_URI=your_mongodb_connection_string
BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_BETTER_AUTH_URL=http://localhost:3000
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_APP_URL=http://localhost:3000
BETTER_AUTH_GOOGLE_CLIENT_ID=your_google_oauth_client_id
BETTER_AUTH_GOOGLE_CLIENT_SECRET=your_google_oauth_client_secret
STRIPE_SECRET_KEY=your_stripe_secret_key
STRIPE_WEBHOOK_SECRET=your_stripe_webhook_secret
STRIPE_PREMIUM_PRICE_ID=your_stripe_price_id
IMGBB_API_KEY=your_imgbb_api_key
```

Google sign-in, Stripe payments, and image uploads each require their corresponding credentials. Configure Google OAuth’s local callback as `http://localhost:3000/api/auth/callback/google`. For Stripe webhooks in local development, point Stripe’s webhook listener to the webhook endpoint configured for the app.

## ▶️ Run Locally

Start the API server in the `wedplan-server` directory:

```bash
node index.js
```

Start the Next.js client in a second terminal, from `wedplan-client`:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser. The Express API listens on port `5000` by default.

To check the client’s TypeScript types or create a production build:

```bash
npm run typecheck
npm run build
```

## 🔗 Project Links

- **Live website:** [wedplan-client-plum.vercel.app](https://wedplan-client-plum.vercel.app/)
- **Client repository:** [github.com/1sababtonoy1/wedplan-client](https://github.com/1sababtonoy1/wedplan-client)
- **Server repository:** [github.com/1sababtonoy1/wedplan-server](https://github.com/1sababtonoy1/wedplan-server)

---

<div align="center">

Made for couples planning a day worth remembering. 💐

</div>
