import { describe, it, expect } from "vitest";
import { mapApifyProfile } from "@/lib/profile-mapper";

const FALLBACK = {
  username: "williamhgates",
  canonicalUrl: "https://www.linkedin.com/in/williamhgates",
};

describe("mapApifyProfile", () => {
  it("maps a complete Apify profile payload into LinkedInProfile", () => {
    const raw = {
      publicIdentifier: "WilliamHGates",
      linkedinUrl: "https://www.linkedin.com/in/williamhgates",
      firstName: "Bill",
      lastName: "Gates",
      headline: "Chair, Gates Foundation and Founder, Breakthrough Energy",
      about: "Co-chair of the Bill & Melinda Gates Foundation.",
      photo: "https://example.com/bill.jpg",
      location: { linkedinText: "Seattle, Washington, United States" },
      experience: [
        {
          position: "Co-chair",
          companyName: "Bill & Melinda Gates Foundation",
          companyLogo: { url: "https://example.com/logo.png" },
          startDate: { text: "2000" },
          endDate: { text: "Present" },
          location: "Seattle, WA",
        },
      ],
      education: [
        {
          schoolName: "Harvard University",
          degree: "Attended",
          startDate: { year: 1973 },
          endDate: { year: 1975 },
        },
      ],
      skills: [
        { name: "Philanthropy" },
        { name: "Software Engineering" },
        { name: "Philanthropy" }, // cố tình trùng để test deduplication
      ],
    };

    const result = mapApifyProfile(raw, FALLBACK);

    expect(result).not.toBeNull();
    expect(result?.username).toBe("williamhgates");
    expect(result?.fullName).toBe("Bill Gates");
    expect(result?.photoUrl).toBe("https://example.com/bill.jpg");
    expect(result?.location).toBe("Seattle, Washington, United States");
    expect(result?.experience).toHaveLength(1);
    expect(result?.experience[0].companyLogo).toBe("https://example.com/logo.png");
    expect(result?.education[0].school).toBe("Harvard University");
    expect(result?.skills).toEqual(["Philanthropy", "Software Engineering"]);
  });

  it("handles minimal profiles missing photo, experience, education, and skills", () => {
    const raw = {
      fullName: "Jane Doe",
      headline: null,
      photo: null,
    };

    const result = mapApifyProfile(raw, FALLBACK);

    expect(result).not.toBeNull();
    expect(result?.fullName).toBe("Jane Doe");
    expect(result?.headline).toBe("LinkedIn Member");
    expect(result?.photoUrl).toBeUndefined();
    expect(result?.experience).toEqual([]);
    expect(result?.education).toEqual([]);
    expect(result?.skills).toEqual([]);
  });

  it("supports string arrays for skills and fallback fields", () => {
    const raw = {
      fullName: "Nguyen Hoang Phuc",
      headline: "Software Engineering Intern",
      skills: ["TypeScript", "Next.js", "   "],
    };

    const result = mapApifyProfile(raw, FALLBACK);
    expect(result?.skills).toEqual(["TypeScript", "Next.js"]);
  });

  it("returns null when payload is empty or missing name", () => {
    expect(mapApifyProfile({}, FALLBACK)).toBeNull();
    expect(mapApifyProfile({ headline: "No name" }, FALLBACK)).toBeNull();
    expect(mapApifyProfile(null, FALLBACK)).toBeNull();
  });

  it("decodes HTML entities in profile text fields", () => {
    const raw = {
      fullName: "Nguyen Hoang Phuc",
      headline: "Backend Developer &amp; C# Enthusiast",
      about:
        "Focusing on ASP.NET Core &amp; C#. Built &quot;REST APIs&quot; &amp; full-stack apps &#39;end-to-end&#x27;.",
      experience: [
        {
          position: "R&amp;D Intern",
          companyName: "Foo &amp; Bar Corp",
          description: "Worked on C# &lt;3 &amp; SQL Server.",
        },
      ],
      education: [
        {
          schoolName: "FPT University",
          fieldOfStudy: "Software Engineering &amp; AI",
        },
      ],
      skills: ["ASP.NET Core &amp; C#", "CI/CD &amp; Docker"],
    };

    const result = mapApifyProfile(raw, FALLBACK);

    expect(result).not.toBeNull();
    expect(result?.headline).toBe("Backend Developer & C# Enthusiast");
    expect(result?.about).toBe(
      `Focusing on ASP.NET Core & C#. Built "REST APIs" & full-stack apps 'end-to-end'.`
    );
    expect(result?.experience[0].title).toBe("R&D Intern");
    expect(result?.experience[0].company).toBe("Foo & Bar Corp");
    expect(result?.experience[0].description).toBe(
      "Worked on C# <3 & SQL Server."
    );
    expect(result?.education[0].fieldOfStudy).toBe(
      "Software Engineering & AI"
    );
    expect(result?.skills).toEqual(["ASP.NET Core & C#", "CI/CD & Docker"]);
  });
});