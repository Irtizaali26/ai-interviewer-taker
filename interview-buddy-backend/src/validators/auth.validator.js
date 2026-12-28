// Request-body schemas for auth routes. Used with validate.middleware.js.

import { z } from "zod";

// Common misspellings of popular email domains, mapped to the correct domain.
const TYPO_DOMAINS = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "gmail.co": "gmail.com",
  "gmail.cm": "gmail.com",
  "gnail.com": "gmail.com",
  "gmailcom": "gmail.com",
  "hotmial.com": "hotmail.com",
  "hotmal.com": "hotmail.com",
  "hotmai.com": "hotmail.com",
  "yahooo.com": "yahoo.com",
  "yaho.com": "yahoo.com",
  "outlok.com": "outlook.com",
  "outllok.com": "outlook.com",
};

const emailField = z
  .string()
  .trim()
  .toLowerCase()
  .email("Invalid email address.")
  .refine((email) => !(email.split("@")[1] in TYPO_DOMAINS), (email) => ({
    message: `Did you mean ${email.split("@")[0]}@${TYPO_DOMAINS[email.split("@")[1]]}?`,
  }));

// Letters only, with single spaces, hyphens or apostrophes between parts
// (e.g. "Mary-Jane O'Neil"). No digits or other symbols.
const NAME_RE = /^\p{L}+(?:[ '-]\p{L}+)*$/u;

const nameField = z
  .string()
  .trim()
  .min(2, "Name must be at least 2 characters.")
  .max(50, "Name must be at most 50 characters.")
  .regex(NAME_RE, "Name can only contain letters, spaces, hyphens and apostrophes.");

export const registerSchema = z.object({
  name: nameField,
  email: emailField,
  password: z.string().min(8, "Password must be at least 8 characters."),
});

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email("Invalid email address."),
  password: z.string().min(1, "Password is required."),
});
