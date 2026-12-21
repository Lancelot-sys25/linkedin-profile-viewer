import { z } from "zod";
import type {
  EducationItem,
  ExperienceItem,
  LinkedInProfile,
} from "@/types/profile";

// Một số field ngày tháng từ Apify có thể là chuỗi ("Jan 2022") hoặc object ({ text: "Jan 2022", year: 2022 })
const DateValueSchema = z.union([
  z.string(),
  z.object({
    text: z.string().optional().nullable(),
    month: z.union([z.string(), z.number()]).optional().nullable(),
    year: z.union([z.string(), z.number()]).optional().nullable(),
  }),
]);

const ImageValueSchema = z.union([
  z.string(),
  z.object({
    url: z.string().optional().nullable(),
  }),
]);

const LocationValueSchema = z.union([
  z.string(),
  z.object({
    linkedinText: z.string().optional().nullable(),
    parsed: z
      .object({
        text: z.string().optional().nullable(),
      })
      .optional()
      .nullable(),
  }),
]);

const RawExperienceSchema = z.object({
  position: z.string().optional().nullable(),
  title: z.string().optional().nullable(),
  companyName: z.string().optional().nullable(),
  company: z.string().optional().nullable(),
  companyLogo: ImageValueSchema.optional().nullable(),
  logo: ImageValueSchema.optional().nullable(),
  location: z.string().optional().nullable(),
  startDate: DateValueSchema.optional().nullable(),
  endDate: DateValueSchema.optional().nullable(),
  duration: z.string().optional().nullable(),
  description: z.string().optional().nullable(),
});

const RawEducationSchema = z.object({
  schoolName: z.string().optional().nullable(),
  school: z.string().optional().nullable(),
  degree: z.string().optional().nullable(),
  fieldOfStudy: z.string().optional().nullable(),
  startDate: DateValueSchema.optional().nullable(),
  endDate: DateValueSchema.optional().nullable(),
  schoolLogo: ImageValueSchema.optional().nullable(),
  logo: ImageValueSchema.optional().nullable(),
});

const RawSkillSchema = z.union([
  z.string(),
  z.object({
    name: z.string().optional().nullable(),
  }),
]);

const RawApifyProfileSchema = z.object({
  publicIdentifier: z.string().optional().nullable(),
  linkedinUrl: z.string().optional().nullable(),
  firstName: z.string().optional().nullable(),
  lastName: z.string().optional().nullable(),
  fullName: z.string().optional().nullable(),
  headline: z.string().optional().nullable(),
  about: z.string().optional().nullable(),
  summary: z.string().optional().nullable(),
  photo: ImageValueSchema.optional().nullable(),
  profilePicture: ImageValueSchema.optional().nullable(),
  location: LocationValueSchema.optional().nullable(),
  experience: z.array(RawExperienceSchema).optional().nullable(),
  positions: z.array(RawExperienceSchema).optional().nullable(),
  education: z.array(RawEducationSchema).optional().nullable(),
  skills: z.array(RawSkillSchema).optional().nullable(),
});

function extractText(value?: string | null): string | undefined {
  const cleaned = value?.trim();
  return cleaned ? cleaned : undefined;
}

function extractImageUrl(
  value?: z.infer<typeof ImageValueSchema> | null
): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return extractText(value);
  return extractText(value.url);
}

function extractDate(
  value?: z.infer<typeof DateValueSchema> | null
): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return extractText(value);
  if (value.text) return extractText(value.text);
  const parts = [value.month, value.year].filter(Boolean).map(String);
  return parts.length > 0 ? parts.join(" ") : undefined;
}

function extractLocation(
  value?: z.infer<typeof LocationValueSchema> | null
): string | undefined {
  if (!value) return undefined;
  if (typeof value === "string") return extractText(value);
  return extractText(value.linkedinText) ?? extractText(value.parsed?.text);
}

/**
 * Chuyển JSON thô từ Apify sang LinkedInProfile chuẩn của app.
 * Trả về null nếu dữ liệu không có tên (ví dụ profile không tồn tại hoặc bị ẩn hoàn toàn).
 */
export function mapApifyProfile(
  rawInput: unknown,
  fallback: { username: string; canonicalUrl: string }
): LinkedInProfile | null {
  const parsed = RawApifyProfileSchema.safeParse(rawInput);
  if (!parsed.success) {
    return null;
  }

  const raw = parsed.data;
  const combinedName = [raw.firstName, raw.lastName]
    .map(extractText)
    .filter(Boolean)
    .join(" ");
  const fullName = extractText(raw.fullName) ?? (combinedName || undefined);

  if (!fullName) {
    return null;
  }

  const rawExperiences = raw.experience ?? raw.positions ?? [];
  const experience: ExperienceItem[] = rawExperiences
    .map((item): ExperienceItem | null => {
      const title = extractText(item.position) ?? extractText(item.title);
      const company = extractText(item.companyName) ?? extractText(item.company);
      if (!title && !company) return null;

      return {
        title: title ?? "Role",
        company: company ?? "Company",
        companyLogo:
          extractImageUrl(item.companyLogo) ?? extractImageUrl(item.logo),
        location: extractText(item.location),
        startDate: extractDate(item.startDate),
        endDate: extractDate(item.endDate),
        duration: extractText(item.duration),
        description: extractText(item.description),
      };
    })
    .filter((item): item is ExperienceItem => item !== null);

  const education: EducationItem[] = (raw.education ?? [])
    .map((item): EducationItem | null => {
      const school = extractText(item.schoolName) ?? extractText(item.school);
      if (!school) return null;

      return {
        school,
        degree: extractText(item.degree),
        fieldOfStudy: extractText(item.fieldOfStudy),
        startDate: extractDate(item.startDate),
        endDate: extractDate(item.endDate),
        schoolLogo:
          extractImageUrl(item.schoolLogo) ?? extractImageUrl(item.logo),
      };
    })
    .filter((item): item is EducationItem => item !== null);

  // Lọc trùng kỹ năng bằng Set để UI không hiện 2 thẻ giống hệt nhau
  const skillsSet = new Set<string>();
  for (const skill of raw.skills ?? []) {
    const label =
      typeof skill === "string" ? extractText(skill) : extractText(skill.name);
    if (label) {
      skillsSet.add(label);
    }
  }

  return {
    username: extractText(raw.publicIdentifier)?.toLowerCase() ?? fallback.username,
    profileUrl: extractText(raw.linkedinUrl) ?? fallback.canonicalUrl,
    fullName,
    headline: extractText(raw.headline) ?? "LinkedIn Member",
    location: extractLocation(raw.location),
    about: extractText(raw.about) ?? extractText(raw.summary),
    photoUrl: extractImageUrl(raw.photo) ?? extractImageUrl(raw.profilePicture),
    experience,
    education,
    skills: Array.from(skillsSet),
    fetchedAt: new Date().toISOString(),
  };
}