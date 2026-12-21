export type LinkedInUrlValidationResult =
  | {
      ok: true;
      username: string;
      canonicalUrl: string;
    }
  | {
      ok: false;
      error: string;
    };

const LINKEDIN_HOST_REGEX = /^(?:[a-z]{2,3}\.|www\.|m\.)?linkedin\.com$/i;
const USERNAME_REGEX = /^[a-z0-9][a-z0-9-_%]{1,98}[a-z0-9]$/i;

export function parseLinkedInProfileUrl(rawInput: string): LinkedInUrlValidationResult {
  const trimmed = rawInput.trim();

  if (!trimmed) {
    return {
      ok: false,
      error: "Please enter a LinkedIn profile URL.",
    };
  }

  // Cho phép người dùng dán thiếu "https://" (ví dụ: linkedin.com/in/williamhgates)
  const withProtocol = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed: URL;
  try {
    parsed = new URL(withProtocol);
  } catch {
    return {
      ok: false,
      error: "That does not look like a valid URL.",
    };
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return {
      ok: false,
      error: "Only http and https URLs are supported.",
    };
  }

  if (!LINKEDIN_HOST_REGEX.test(parsed.hostname)) {
    return {
      ok: false,
      error: "URL must be on linkedin.com (for example: https://www.linkedin.com/in/username).",
    };
  }

  // Tách các đoạn đường dẫn, bỏ dấu "/" thừa
  const segments = parsed.pathname.split("/").filter(Boolean);

  if (segments[0]?.toLowerCase() !== "in" || !segments[1]) {
    return {
      ok: false,
      error: "Please paste a personal LinkedIn profile URL containing /in/username (not a company or job page).",
    };
  }

  const rawUsername = decodeURIComponent(segments[1]).toLowerCase();

  if (!USERNAME_REGEX.test(rawUsername)) {
    return {
      ok: false,
      error: "The LinkedIn username in this URL contains invalid characters.",
    };
  }

  return {
    ok: true,
    username: rawUsername,
    canonicalUrl: `https://www.linkedin.com/in/${rawUsername}`,
  };
}