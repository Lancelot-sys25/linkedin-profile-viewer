import { describe, it, expect } from "vitest";
import { parseLinkedInProfileUrl } from "@/lib/linkedin-url";

describe("parseLinkedInProfileUrl", () => {
  it("accepts a standard LinkedIn profile URL", () => {
    const result = parseLinkedInProfileUrl("https://www.linkedin.com/in/williamhgates");
    expect(result).toEqual({
      ok: true,
      username: "williamhgates",
      canonicalUrl: "https://www.linkedin.com/in/williamhgates",
    });
  });

  it("normalizes uppercase, trailing slash, country subdomain, and query params", () => {
    const result = parseLinkedInProfileUrl(
      "  https://vn.linkedin.com/in/WilliamHGates/?trk=public_profile#about  "
    );
    expect(result).toEqual({
      ok: true,
      username: "williamhgates",
      canonicalUrl: "https://www.linkedin.com/in/williamhgates",
    });
  });

  it("accepts URLs without protocol prefix", () => {
    const result = parseLinkedInProfileUrl("linkedin.com/in/satyanadella/");
    expect(result).toEqual({
      ok: true,
      username: "satyanadella",
      canonicalUrl: "https://www.linkedin.com/in/satyanadella",
    });
  });

  it("rejects empty input", () => {
    const result = parseLinkedInProfileUrl("   ");
    expect(result.ok).toBe(false);
  });

  it("rejects non-LinkedIn domains", () => {
    const result = parseLinkedInProfileUrl("https://github.com/in/williamhgates");
    expect(result.ok).toBe(false);
  });

  it("rejects spoofed domains containing linkedin.com", () => {
    const result = parseLinkedInProfileUrl("https://evil-linkedin.com/in/williamhgates");
    expect(result.ok).toBe(false);
  });

  it("rejects company and jobs pages", () => {
    expect(parseLinkedInProfileUrl("https://www.linkedin.com/company/google").ok).toBe(false);
    expect(parseLinkedInProfileUrl("https://www.linkedin.com/jobs/view/12345").ok).toBe(false);
  });

  it("rejects /in/ without a username", () => {
    const result = parseLinkedInProfileUrl("https://www.linkedin.com/in/");
    expect(result.ok).toBe(false);
  });
});