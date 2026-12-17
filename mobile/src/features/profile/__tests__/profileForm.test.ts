import { buildProfileInput, MAX_LINKS, toProfileForm, type ProfileForm } from "@/features/profile/profileForm";
import { PHONE_MESSAGE } from "@/shared/lib/validation";

const base: ProfileForm = {
  fullName: "Student One",
  contactEmail: "student@partuni.test",
  phone: "",
  education: "",
  skills: "",
  experience: "",
  availability: "",
  links: [],
};
const build = (over: Partial<ProfileForm>) => buildProfileInput({ ...base, ...over });

describe("buildProfileInput", () => {
  test("blankName_error", () => {
    expect(build({ fullName: "  " }).errors.fullName).toBe("Full name is required");
  });

  test("name201chars_error", () => {
    expect(build({ fullName: "a".repeat(201) }).errors.fullName).toBe("At most 200 characters");
    expect(build({ fullName: "a".repeat(200) }).errors.fullName).toBeUndefined();
  });

  test("badEmail_error", () => {
    expect(build({ contactEmail: "nope" }).errors.contactEmail).toBe("Enter a valid email");
  });

  test("email255_error", () => {
    const email = "a".repeat(255 - "@b.com".length) + "@b.com";
    expect(email.length).toBe(255);
    expect(build({ contactEmail: email }).errors.contactEmail).toBe("Enter a valid email");
  });

  test("phone_normalized", () => {
    expect(build({ phone: "090 123 4567" }).input?.phone).toBe("0901234567");
    expect(build({ phone: "12" }).errors.phone).toBe(PHONE_MESSAGE);
  });

  test("optionalBlank_null", () => {
    const r = build({ education: "   " });
    expect(r.input?.education).toBeNull();
    expect(build({ education: "x".repeat(2001) }).errors.education).toBe("At most 2000 characters");
  });

  test("emptyLinkRows_dropped", () => {
    const r = build({
      links: [
        { label: " ", url: "" },
        { label: "GitHub", url: "https://g.com" },
      ],
    });
    expect(r.errors).toEqual({});
    expect(r.input?.portfolioLinks).toEqual([{ label: "GitHub", url: "https://g.com" }]);
  });

  test("linkIndexKeys", () => {
    const r = build({
      links: [
        { label: "GitHub", url: "https://g.com" },
        { label: "", url: "ftp://x" },
      ],
    });
    expect(r.input).toBeNull();
    expect(r.errors["portfolioLinks[1].label"]).toBe("Label is required");
    expect(r.errors["portfolioLinks[1].url"]).toBe("Enter an http:// or https:// link");
    expect(r.errors["portfolioLinks[0].label"]).toBeUndefined();
  });

  test("linkLengths", () => {
    const r = build({ links: [{ label: "l".repeat(101), url: "https://" + "u".repeat(2041) }] });
    expect(r.errors["portfolioLinks[0].label"]).toBe("At most 100 characters");
    expect(r.errors["portfolioLinks[0].url"]).toBe("At most 2048 characters");
  });

  test("elevenLinks_error", () => {
    const links = Array.from({ length: MAX_LINKS + 1 }, (_, i) => ({ label: `L${i}`, url: "https://x.com" }));
    expect(build({ links }).errors.portfolioLinks).toBe("At most 10 links");
  });

  test("valid_buildsInput", () => {
    const r = build({
      fullName: "  Ann  ",
      contactEmail: " ann@x.com ",
      skills: " Excel ",
      links: [{ label: " GitHub ", url: " https://g.com " }],
    });
    expect(r.errors).toEqual({});
    expect(r.input).toEqual({
      fullName: "Ann",
      contactEmail: "ann@x.com",
      phone: null,
      education: null,
      skills: "Excel",
      experience: null,
      availability: null,
      portfolioLinks: [{ label: "GitHub", url: "https://g.com" }],
    });
  });
});

test("toProfileForm maps nulls to empty strings", () => {
  const f = toProfileForm({
    fullName: "A",
    contactEmail: "a@b.co",
    phone: null,
    education: null,
    skills: "S",
    experience: null,
    availability: null,
    portfolioLinks: [{ label: "L", url: "https://u.com" }],
    complete: true,
  });
  expect(f.phone).toBe("");
  expect(f.skills).toBe("S");
  expect(f.links).toEqual([{ label: "L", url: "https://u.com" }]);
});
