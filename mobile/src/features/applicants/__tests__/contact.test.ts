import { mailtoUrl, MAX_DECISION_MESSAGE, telUrl } from "@/features/applicants/contact";

describe("contact", () => {
  it("builds a mailto link with the encoded job title as subject", () => {
    expect(mailtoUrl("a@b.vn", "QA Tester & Intern")).toBe("mailto:a@b.vn?subject=QA%20Tester%20%26%20Intern");
  });

  it("falls back to a default subject without a job title", () => {
    expect(mailtoUrl("a@b.vn", null).endsWith("subject=PartUni%20application")).toBe(true);
  });

  it("encodes + and ? in the address", () => {
    expect(mailtoUrl("a+b?c@d.vn", null)).toBe("mailto:a%2Bb%3Fc@d.vn?subject=PartUni%20application");
  });

  it("builds a tel link", () => {
    expect(telUrl("+84901234567")).toBe("tel:+84901234567");
  });

  it("limits the decision message to 500 characters", () => {
    expect(MAX_DECISION_MESSAGE).toBe(500);
  });
});
