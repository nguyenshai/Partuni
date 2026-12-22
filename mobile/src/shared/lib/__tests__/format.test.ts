import { AVAILABILITY_LABELS, salaryUnit } from "@/shared/lib/format";
import { stateTone } from "@/shared/components/StateBadge";

test("AVAILABILITY_LABELS_unavailable_label", () => expect(AVAILABILITY_LABELS.UNAVAILABLE).toBe("Unavailable"));
test("stateTone_open_green", () => expect(stateTone("OPEN")).toBe("green"));
test("stateTone_expired_gray", () => expect(stateTone("EXPIRED")).toBe("gray"));
test("stateTone_unavailable_gray", () => expect(stateTone("UNAVAILABLE")).toBe("gray"));
test("stateTone_closed_stillRed", () => expect(stateTone("CLOSED")).toBe("red"));
test("stateTone_active_green", () => expect(stateTone("ACTIVE")).toBe("green"));
test("stateTone_suspended_red", () => expect(stateTone("SUSPENDED")).toBe("red"));

test("salaryUnit_month_perMonth", () => expect(salaryUnit("MONTH")).toBe("VND/month"));
test("salaryUnit_hour_perHour", () => expect(salaryUnit("HOUR")).toBe("VND/hour"));
