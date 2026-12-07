import "server-only";

import { createHash, randomBytes } from "node:crypto";

/** How long a survey's private resume link works. */
export const SURVEY_TOKEN_DAYS = 60;

/** A fresh resume token (only ever in the customer's link / device) and its stored hash. */
export function newSurveyToken(): { token: string; tokenHash: string; expires: Date } {
  const token = randomBytes(32).toString("base64url");
  return {
    token,
    tokenHash: hashSurveyToken(token),
    expires: new Date(Date.now() + SURVEY_TOKEN_DAYS * 24 * 60 * 60 * 1000),
  };
}

export function hashSurveyToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/** Quick shape check before touching the DB (base64url, 43 chars for 32 bytes). */
export const looksLikeSurveyToken = (token: unknown): token is string =>
  typeof token === "string" && /^[A-Za-z0-9_-]{40,64}$/.test(token);
