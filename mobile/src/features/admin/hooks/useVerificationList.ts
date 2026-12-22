import { useRef, useState } from "react";
import { listVerifications } from "@/features/admin/api";
import type { VerificationStatus } from "@/features/company/types";
import { useLoad } from "@/shared/lib/useLoad";

export type VerificationFilter = VerificationStatus | "ALL";

/** UC19 Verification requests, newest first; Pending is shown first because that is the work to do. */
export function useVerificationList() {
  const [status, setStatus] = useState<VerificationFilter>("PENDING");
  const applied = useRef<VerificationFilter>("PENDING");
  const requests = useLoad(() => listVerifications(applied.current === "ALL" ? undefined : applied.current));
  function choose(value: VerificationFilter) {
    setStatus(value);
    applied.current = value;
    requests.reload();
  }
  return { status, requests, choose };
}
