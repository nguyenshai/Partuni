import { AVAILABILITY_LABELS } from "@/lib/format";
import { stateTone } from "@/components/StateBadge";

test("AVAILABILITY_LABELS_unavailable_label", () => expect(AVAILABILITY_LABELS.UNAVAILABLE).toBe("Unavailable"));
test("stateTone_open_green", () => expect(stateTone("OPEN")).toBe("green"));
test("stateTone_expired_gray", () => expect(stateTone("EXPIRED")).toBe("gray"));
test("stateTone_unavailable_gray", () => expect(stateTone("UNAVAILABLE")).toBe("gray"));
test("stateTone_closed_stillRed", () => expect(stateTone("CLOSED")).toBe("red"));
