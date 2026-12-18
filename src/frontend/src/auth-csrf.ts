// CSRF-Schutz nach dem Double-Submit-Muster (TASK-26): Das Token steht in
// einem lesbaren Cookie und muss im Request-Header byte-gleich wiederholt
// werden. Ein Angreifer kann das Cookie nicht lesen und den Header daher
// nicht fälschen.
import { randomBytes, timingSafeEqual } from "node:crypto";

export const CSRF_COOKIE = "csrf";
export const CSRF_HEADER = "X-CSRF-Token";

const TOKEN_BYTES = 32;

export function generateCsrfToken(): string {
  return randomBytes(TOKEN_BYTES).toString("base64url");
}

export function verifyCsrfToken(
  cookieValue: string | undefined,
  headerValue: string | undefined
): boolean {
  if (
    cookieValue === undefined ||
    headerValue === undefined ||
    cookieValue === "" ||
    headerValue === ""
  ) {
    return false;
  }
  const cookie = Buffer.from(cookieValue, "utf8");
  const header = Buffer.from(headerValue, "utf8");
  return cookie.length === header.length && timingSafeEqual(cookie, header);
}
