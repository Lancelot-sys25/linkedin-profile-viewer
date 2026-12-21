"use client";

import {
  Briefcase,
  Database,
  Download,
  ExternalLink,
  GraduationCap,
  MapPin,
  Printer,
  Sparkles,
} from "lucide-react";
import { AvatarImage } from "@/components/AvatarImage";
import type { LinkedInProfile } from "@/types/profile";

interface ProfileViewProps {
  profile: LinkedInProfile;
  cached: boolean;
  source: string;
}

function formatDateRange(start?: string, end?: string, duration?: string): string {
  const range = [start, end].filter(Boolean).join(" – ");
  if (range && duration) return `${range} · ${duration}`;
  return range || duration || "";
}

export function ProfileView({ profile, cached, source }: ProfileViewProps) {
  function handleExportJson() {
    const blob = new Blob([JSON.stringify(profile, null, 2)], {
      type: "application/json",
    });
    const objectUrl = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = objectUrl;
    link.download = `${profile.username}-linkedin-profile.json`;
    link.click();
    URL.revokeObjectURL(objectUrl);
  }

  function handlePrintPdf() {
    window.print();
  }

  return (
    <article className="space-y-6">
      {/* Thanh trạng thái nguồn dữ liệu & nút Export (ẩn khi in PDF) */}
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-3 py-1 text-xs font-medium text-slate-600 dark:text-slate-300">
          <Database className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400" />
          <span>
            {cached
              ? "Loaded from cache (0 external API calls)"
              : `Live lookup via ${source}`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={handleExportJson}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Download className="h-3.5 w-3.5" />
            Export JSON
          </button>
          <button
            type="button"
            onClick={handlePrintPdf}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <Printer className="h-3.5 w-3.5" />
            Export PDF
          </button>
        </div>
      </div>

      {/* 1. Profile Header */}
      <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <AvatarImage
            src={profile.photoUrl}
            alt={profile.fullName}
            sizeClass="h-20 w-20 sm:h-24 sm:w-24 text-2xl"
          />
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white break-words">
                {profile.fullName}
              </h2>
              <a
                href={profile.profileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="no-print inline-flex items-center gap-1 text-xs font-medium text-blue-600 hover:underline dark:text-blue-400"
              >
                LinkedIn
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>
            <p className="text-base text-slate-700 dark:text-slate-300 break-words">
              {profile.headline}
            </p>
            {profile.location && (
              <p className="inline-flex items-center gap-1.5 text-sm text-slate-500 dark:text-slate-400">
                <MapPin className="h-4 w-4 shrink-0" />
                <span>{profile.location}</span>
              </p>
            )}
          </div>
        </div>

        {profile.about && (
          <div className="mt-5 pt-5 border-t border-slate-100 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">
              About
            </h3>
            <p className="text-sm leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-line break-words">
              {profile.about}
            </p>
          </div>
        )}
      </section>

      {/* 2. Experience (dạng Timeline + Company Logos) */}
      <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-5">
          <Briefcase className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Experience
          </h3>
        </div>

        {profile.experience.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No public experience entries listed on this profile.
          </p>
        ) : (
          <ol className="relative border-l-2 border-slate-200 dark:border-slate-800 ml-3 space-y-6">
            {profile.experience.map((item, idx) => {
              const dateLabel = formatDateRange(
                item.startDate,
                item.endDate,
                item.duration
              );
              return (
                <li
                  key={`${item.company}-${item.title}-${idx}`}
                  className="pl-6 relative"
                >
                  {/* Chấm tròn trên trục timeline */}
                  <span className="absolute -left-[9px] top-1.5 h-4 w-4 rounded-full border-2 border-blue-600 bg-white dark:bg-slate-900 dark:border-blue-400" />

                  <div className="flex items-start gap-3">
                    <AvatarImage
                      src={item.companyLogo}
                      alt={item.company}
                      sizeClass="h-10 w-10 text-xs"
                      roundedClass="rounded-lg"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      <h4 className="font-semibold text-slate-900 dark:text-white break-words">
                        {item.title}
                      </h4>
                      <p className="text-sm font-medium text-slate-700 dark:text-slate-300 break-words">
                        {item.company}
                      </p>
                      {(dateLabel || item.location) && (
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          {[dateLabel, item.location].filter(Boolean).join(" · ")}
                        </p>
                      )}
                      {item.description && (
                        <p className="pt-1 text-sm leading-relaxed text-slate-600 dark:text-slate-300 whitespace-pre-line break-words">
                          {item.description}
                        </p>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {/* 3. Education */}
      <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-5">
          <GraduationCap className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Education
          </h3>
        </div>

        {profile.education.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No public education entries listed on this profile.
          </p>
        ) : (
          <ul className="space-y-4">
            {profile.education.map((edu, idx) => {
              const degreeLine = [edu.degree, edu.fieldOfStudy]
                .filter(Boolean)
                .join(", ");
              const dateLine = formatDateRange(edu.startDate, edu.endDate);
              return (
                <li
                  key={`${edu.school}-${idx}`}
                  className="flex items-start gap-3"
                >
                  <AvatarImage
                    src={edu.schoolLogo}
                    alt={edu.school}
                    sizeClass="h-10 w-10 text-xs"
                    roundedClass="rounded-lg"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h4 className="font-semibold text-slate-900 dark:text-white break-words">
                      {edu.school}
                    </h4>
                    {degreeLine && (
                      <p className="text-sm text-slate-700 dark:text-slate-300 break-words">
                        {degreeLine}
                      </p>
                    )}
                    {dateLine && (
                      <p className="text-xs text-slate-500 dark:text-slate-400">
                        {dateLine}
                      </p>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* 4. Skills */}
      <section className="print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 shadow-xs">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="h-5 w-5 text-blue-600 dark:text-blue-400" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Skills
          </h3>
        </div>

        {profile.skills.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            No public skills listed on this profile.
          </p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {profile.skills.map((skill) => (
              <span
                key={skill}
                className="rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-xs font-medium text-slate-800 dark:text-slate-200"
              >
                {skill}
              </span>
            ))}
          </div>
        )}
      </section>
    </article>
  );
}