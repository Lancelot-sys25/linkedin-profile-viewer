import { handleProfileRequest } from "@/lib/profile-service";

// Cho phép Vercel serverless đợi tối đa 60 giây khi Apify đang chạy scraper
export const maxDuration = 60;

export async function POST(request: Request) {
  return handleProfileRequest(request);
}