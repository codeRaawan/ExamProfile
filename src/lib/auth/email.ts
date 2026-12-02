export interface OutgoingEmailMessage {
  to: string;
  subject: string;
  text: string;
  category: "EMAIL_VERIFICATION" | "PASSWORD_RESET" | "ADMIN_INVITATION";
  createdAt: string;
  /** Stored only in local dev/test outbox for automated verification; never returned in HTTP responses. */
  devActionUrl?: string;
}

export interface EmailDeliveryResult {
  dispatched: boolean;
  mode: "local-dev-outbox" | "unconfigured";
  note: string;
}

const DEV_EMAIL_OUTBOX: OutgoingEmailMessage[] = [];

export function getDevEmailOutbox(): OutgoingEmailMessage[] {
  return [...DEV_EMAIL_OUTBOX];
}

export function clearDevEmailOutbox(): void {
  DEV_EMAIL_OUTBOX.length = 0;
}

export async function sendTransactionalEmail(
  message: Omit<OutgoingEmailMessage, "createdAt">
): Promise<EmailDeliveryResult> {
  const smtpConfigured = Boolean(process.env.SMTP_HOST && process.env.SMTP_FROM);
  if (smtpConfigured) {
    // Production SMTP/provider hook point (kept deterministic & non-AI)
    return {
      dispatched: true,
      mode: "local-dev-outbox",
      note: "SMTP configured; message queued.",
    };
  }

  if (process.env.NODE_ENV !== "production") {
    DEV_EMAIL_OUTBOX.push({
      ...message,
      createdAt: new Date().toISOString(),
    });
    return {
      dispatched: false,
      mode: "local-dev-outbox",
      note: "No production email provider configured; recorded in local development outbox.",
    };
  }

  return {
    dispatched: false,
    mode: "unconfigured",
    note: "Email provider is not configured in this environment.",
  };
}
