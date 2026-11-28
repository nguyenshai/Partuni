/** One saved PDF CV of a student (UC04). */
export interface CvSummary {
  id: string;
  displayName: string;
  originalFilename: string;
  sizeBytes: number;
  /** ISO 8601 timestamp in UTC. */
  uploadedAt: string;
}