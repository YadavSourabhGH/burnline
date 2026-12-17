import { randomBytes } from "node:crypto";

const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";

/**
 * Ten characters from an alphabet with no vowels and no look-alikes, so a
 * report id survives being read out loud or typed from a screenshot.
 */
export function newReportId(): string {
  const bytes = randomBytes(10);
  let id = "";
  for (const byte of bytes) {
    id += ALPHABET[byte % ALPHABET.length];
  }
  return id;
}
