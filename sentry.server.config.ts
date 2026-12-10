// This file configures the initialization of Sentry on the server.
// The config you add here will be used whenever the server handles a request.
// https://docs.sentry.io/platforms/javascript/guides/nextjs/

import * as Sentry from "@sentry/nextjs";
import { scrubBreadcrumb, scrubSpan } from "./src/lib/sentry-scrub";

Sentry.init({
  dsn: "https://642f561f31075bc76a01012a81157235@o4510669433733120.ingest.us.sentry.io/4510669457195008",

  integrations: [
    // Add the Vercel AI SDK integration to sentry.server.config.ts
    Sentry.vercelAIIntegration({
      recordInputs: true,
      recordOutputs: true,
    }),
    Sentry.consoleLoggingIntegration({ levels: ["log", "warn", "error"] }),
  ],

  // Define how likely traces are sampled. Adjust this value in production, or use tracesSampler for greater control.
  tracesSampleRate: 1,
  sendDefaultPii: true,

  // Enable logs to be sent to Sentry
  enableLogs: true,

  // Webhook URLs (and Telegram bot tokens) are bearer secrets; outgoing fetches would otherwise ship them in spans and breadcrumbs.
  beforeSendSpan: scrubSpan,
  beforeBreadcrumb: scrubBreadcrumb,

  // Setting this option to true will print useful information to the console while you're setting up Sentry.
  debug: false,
});
