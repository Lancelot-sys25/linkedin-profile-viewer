import type { LinkedInProfile } from "@/types/profile";
import { ProviderError, type LinkedInProvider } from "./types";

const MOCK_PROFILES: Record<string, Omit<LinkedInProfile, "fetchedAt">> = {
  williamhgates: {
    username: "williamhgates",
    profileUrl: "https://www.linkedin.com/in/williamhgates",
    fullName: "Bill Gates",
    headline: "Chair, Gates Foundation and Founder, Breakthrough Energy",
    location: "Seattle, Washington, United States",
    about:
      "Chair of the Gates Foundation. Founder of Breakthrough Energy. Co-founder of Microsoft. Voracious reader. Avid traveler. Active blogger.",
    experience: [
      {
        title: "Co-chair",
        company: "Bill & Melinda Gates Foundation",
        startDate: "2000",
        endDate: "Present",
        location: "Seattle, WA",
        description:
          "Working to reduce global poverty, expand healthcare access, and improve education worldwide.",
      },
      {
        title: "Founder",
        company: "Breakthrough Energy",
        startDate: "2015",
        endDate: "Present",
        description:
          "Accelerating innovation in clean energy technologies to reach net-zero emissions.",
      },
      {
        title: "Co-founder",
        company: "Microsoft",
        startDate: "1975",
        endDate: "2020",
        location: "Redmond, WA",
        description:
          "Co-founded Microsoft and led software architecture and product strategy.",
      },
    ],
    education: [
      {
        school: "Harvard University",
        degree: "Attended",
        fieldOfStudy: "Applied Mathematics & Computer Science",
        startDate: "1973",
        endDate: "1975",
      },
    ],
    skills: [
      "Philanthropy",
      "Software Architecture",
      "Product Strategy",
      "Global Health",
      "Clean Energy",
    ],
  },
};

export class MockLinkedInProvider implements LinkedInProvider {
  public readonly name = "mock";

  async fetchProfile(
    canonicalUrl: string,
    username: string
  ): Promise<LinkedInProfile> {
    if (username === "not-found" || username === "404") {
      throw new ProviderError(
        "NOT_FOUND",
        "LinkedIn profile was not found or is not publicly visible.",
        404
      );
    }

    const preset = MOCK_PROFILES[username];
    if (preset) {
      return { ...preset, fetchedAt: new Date().toISOString() };
    }

    return {
      username,
      profileUrl: canonicalUrl,
      fullName: username
        .split("-")
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
        .join(" "),
      headline: "Software Engineer (Mock Profile for Local Development)",
      location: "Ho Chi Minh City, Vietnam",
      experience: [
        {
          title: "Software Engineer",
          company: "Example Tech",
          startDate: "2024",
          endDate: "Present",
        },
      ],
      education: [
        {
          school: "FPT University",
          degree: "B.S. in Software Engineering",
          startDate: "2023",
          endDate: "2027",
        },
      ],
      skills: ["TypeScript", "Next.js", "React", "REST APIs"],
      fetchedAt: new Date().toISOString(),
    };
  }
}