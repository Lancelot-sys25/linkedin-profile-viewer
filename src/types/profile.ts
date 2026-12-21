export interface ExperienceItem {
  title: string;
  company: string;
  companyLogo?: string;
  location?: string;
  startDate?: string;
  endDate?: string;
  duration?: string;
  description?: string;
}

export interface EducationItem {
  school: string;
  degree?: string;
  fieldOfStudy?: string;
  startDate?: string;
  endDate?: string;
  schoolLogo?: string;
}

export interface LinkedInProfile {
  username: string;
  profileUrl: string;
  fullName: string;
  headline: string;
  location?: string;
  about?: string;
  photoUrl?: string;
  experience: ExperienceItem[];
  education: EducationItem[];
  skills: string[];
  fetchedAt: string;
}

export type ProfileErrorCode =
  | "INVALID_URL"
  | "NOT_FOUND"
  | "RATE_LIMITED"
  | "PROVIDER_CONFIG_ERROR"
  | "UPSTREAM_ERROR";

export type ProfileApiResponse =
  | {
      ok: true;
      cached: boolean;
      source: string;
      profile: LinkedInProfile;
    }
  | {
      ok: false;
      code: ProfileErrorCode;
      message: string;
    };