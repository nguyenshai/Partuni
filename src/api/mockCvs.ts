import type { CvSummary } from "../types/cv";

/** Fake CV library of the mock student (used only when EXPO_PUBLIC_USE_MOCK=true). */

const delay = (ms = 300) => new Promise<void>((resolve) => setTimeout(resolve, ms));

const CVS: CvSummary[] = [
  {
    id: "cv-1",
    displayName: "Main CV",
    originalFilename: "NguyenVanA_CV.pdf",
    sizeBytes: 2_100_000,
    uploadedAt: "2026-10-16T07:20:00.000Z",
  },
  {
    id: "cv-2",
    displayName: "Internship CV",
    originalFilename: "NguyenVanA_Internship.pdf",
    sizeBytes: 1_400_000,
    uploadedAt: "2026-10-18T03:00:00.000Z",
  },
];

export async function mockListCvs(): Promise<CvSummary[]> {
  await delay();
  return [...CVS];
}

export function mockHasCv(id: string): boolean {
  return CVS.some((cv) => cv.id === id);
}