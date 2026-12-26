import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Linking } from "react-native";

import { applicantCvPath, decide, getApplicant, listApplicants } from "@/features/applicants/api";
import { MAX_DECISION_MESSAGE, mailtoUrl, telUrl } from "@/features/applicants/contact";
import { useApplicantDetails } from "@/features/applicants/hooks/useApplicantDetails";
import { useApplicantsList } from "@/features/applicants/hooks/useApplicantsList";
import ApplicantDetailsScreen from "@/features/applicants/screens/ApplicantDetailsScreen";
import ApplicantsListScreen from "@/features/applicants/screens/ApplicantsListScreen";
import type { ApplicantSummary, DecisionRequest, RecruiterApplicationDetail } from "@/features/applicants/types";
import { ApiError, request } from "@/shared/api/client";
import { openPdf } from "@/shared/lib/pdf";

jest.mock("expo-router", () => {
  const React = require("react");
  return {
    router: { push: jest.fn() },
    Stack: { Screen: jest.fn(() => null) },
    useLocalSearchParams: jest.fn(),
    useFocusEffect: (effect: () => void | (() => void)) => React.useEffect(effect, [effect]),
  };
});

jest.mock("react-native-safe-area-context", () => ({
  ...jest.requireActual("react-native-safe-area-context"),
  useSafeAreaInsets: () => ({ top: 0, right: 0, bottom: 0, left: 0 }),
}));

jest.mock("@/shared/api/client", () => ({
  ...jest.requireActual("@/shared/api/client"),
  request: jest.fn(),
}));

jest.mock("@/shared/lib/pdf", () => ({ openPdf: jest.fn() }));

const requestMock = request as jest.Mock;
const openPdfMock = openPdf as jest.Mock;
const paramsMock = useLocalSearchParams as jest.Mock;
const pushMock = router.push as jest.Mock;
let openURL: jest.SpyInstance;

const NO_APP = "No app on this phone can open this link.";

function detail(over: Partial<RecruiterApplicationDetail> = {}): RecruiterApplicationDetail {
  return {
    applicationId: "app-1",
    jobId: "job-1",
    jobTitle: "Barista",
    status: "PENDING",
    submittedAt: "2026-03-01T03:00:00Z",
    coverNote: "I like coffee",
    submittedProfile: {
      fullName: "Nguyen An",
      contactEmail: "an@example.com",
      phone: "0901234567",
      education: "University",
      skills: "Latte art",
      experience: "One year",
      availability: "Weekends",
    },
    portfolioLinks: [],
    cv: { displayName: "My CV", originalFilename: "cv.pdf", sizeBytes: 2048 },
    history: [],
    ...over,
  };
}

function row(n: number, over: Partial<ApplicantSummary> = {}): ApplicantSummary {
  return {
    applicationId: `app-${n}`,
    applicantName: `Applicant ${n}`,
    submittedAt: "2026-03-01T03:00:00Z",
    status: "PENDING",
    ...over,
  };
}

const rows = (count: number) => Array.from({ length: count }, (_, i) => row(i + 1));

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

/** GET answers with `loaded`; POST runs `post`. */
function serve(loaded: RecruiterApplicationDetail, post: () => Promise<unknown> = async () => loaded) {
  requestMock.mockImplementation((_path: string, options?: { method?: string }) =>
    options?.method === "POST" ? post() : Promise.resolve(loaded),
  );
}

const postCalls = () => requestMock.mock.calls.filter((c) => c[1]?.method === "POST");

beforeEach(() => {
  jest.clearAllMocks();
  requestMock.mockReset();
  openPdfMock.mockReset().mockResolvedValue(undefined);
  paramsMock.mockReturnValue({ id: "app-1", jobId: "job-1", jobTitle: "Barista" });
  openURL = jest.spyOn(Linking, "openURL");
  openURL.mockReset().mockResolvedValue(true);
});

describe("api", () => {
  beforeEach(() => requestMock.mockResolvedValue("body"));

  test("api listApplicants without status or page sends no size and encodes the job id", async () => {
    await expect(listApplicants("a/b?c")).resolves.toBe("body");
    expect(requestMock).toHaveBeenCalledWith("/recruiter/jobs/a%2Fb%3Fc/applications", {
      query: { status: undefined, page: undefined, size: undefined },
    });
  });

  test("api listApplicants sends the page size for page 0 and the status", async () => {
    await listApplicants("job-1", "REJECTED", 0);
    expect(requestMock).toHaveBeenCalledWith("/recruiter/jobs/job-1/applications", {
      query: { status: "REJECTED", page: 0, size: 20 },
    });
  });

  test("api getApplicant requests the encoded application", async () => {
    await expect(getApplicant("x y")).resolves.toBe("body");
    expect(requestMock).toHaveBeenCalledWith("/recruiter/applications/x%20y");
  });

  test("api decide posts the decision body", async () => {
    await decide("app-1", { decision: "ACCEPTED", message: "Welcome" });
    expect(requestMock).toHaveBeenCalledWith("/recruiter/applications/app-1/decision", {
      method: "POST",
      body: { decision: "ACCEPTED", message: "Welcome" },
    });
  });

  test("api applicantCvPath builds an encoded path", () => {
    expect(applicantCvPath("a#1")).toBe("/recruiter/applications/a%231/cv");
  });

  test("api getApplicant passes on a request error", async () => {
    const failure = new ApiError(404, "Not found.");
    requestMock.mockRejectedValue(failure);
    await expect(getApplicant("missing")).rejects.toBe(failure);
  });
});

describe("contact", () => {
  test("contact MAX_DECISION_MESSAGE is 500", () => {
    expect(MAX_DECISION_MESSAGE).toBe(500);
  });

  test("contact mailtoUrl encodes the address and subject but keeps @", () => {
    expect(mailtoUrl("a+b?x@mail.com", "Barista & Cashier")).toBe(
      "mailto:a%2Bb%3Fx@mail.com?subject=Barista%20%26%20Cashier",
    );
  });

  test("contact mailtoUrl uses a default subject only for a null title", () => {
    expect(mailtoUrl("an@example.com", null)).toBe("mailto:an@example.com?subject=PartUni%20application");
    // Possible defect: an empty title gives an empty subject instead of the default.
    expect(mailtoUrl("an@example.com", "")).toBe("mailto:an@example.com?subject=");
  });

  test("contact telUrl prefixes the phone without cleaning it", () => {
    expect(telUrl("0901234567")).toBe("tel:0901234567");
    // Possible defect: spaces and "#" are not stripped or encoded.
    expect(telUrl("+84 90 #1")).toBe("tel:+84 90 #1");
  });
});

describe("useApplicantDetails", () => {
  async function setup(loaded = detail(), post?: () => Promise<unknown>) {
    serve(loaded, post);
    const hook = await renderHook(() => useApplicantDetails());
    await waitFor(() => expect(hook.result.current.a).toEqual(loaded));
    return hook;
  }

  test("useApplicantDetails loads the application from the route id", async () => {
    const { result } = await setup();
    expect(requestMock).toHaveBeenCalledWith("/recruiter/applications/app-1");
    expect(result.current.step).toBe("details");
    expect(result.current.busy).toBeNull();
    expect(result.current.choice).toBeNull();
  });

  test("useApplicantDetails reports a load failure", async () => {
    requestMock.mockRejectedValue(new ApiError(404, "Not found."));
    const { result } = await renderHook(() => useApplicantDetails());
    await waitFor(() => expect(result.current.app.error).toBe("Not found."));
    expect(result.current.a).toBeNull();
  });

  test("useApplicantDetails send trims the message and shows the accepted result", async () => {
    const updated = detail({ status: "ACCEPTED" });
    const { result } = await setup(detail(), async () => updated);
    await act(async () => result.current.setMessage("  Welcome  "));
    await act(async () => result.current.send("ACCEPTED"));
    expect(postCalls()[0][1].body).toEqual({ decision: "ACCEPTED", message: "Welcome" });
    expect(result.current.a).toEqual(updated);
    expect(result.current.success).toBe("Application accepted.");
    expect(result.current.message).toBe("");
    expect(result.current.step).toBe("details");
    expect(result.current.busy).toBeNull();
  });

  test("useApplicantDetails send omits a blank message when rejecting", async () => {
    const { result } = await setup(detail(), async () => detail({ status: "REJECTED" }));
    await act(async () => result.current.setMessage("   "));
    await act(async () => result.current.send("REJECTED"));
    expect(postCalls()[0][1].body).toEqual({ decision: "REJECTED" });
    expect(result.current.success).toBe("Application rejected.");
  });

  test("useApplicantDetails send ignores a second call while the first is pending", async () => {
    const pending = deferred<RecruiterApplicationDetail>();
    const { result } = await setup(detail(), () => pending.promise);
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.send("ACCEPTED");
      void result.current.send("REJECTED");
    });
    expect(postCalls()).toHaveLength(1);
    expect(result.current.busy).toBe("ACCEPTED");
    await act(async () => {
      pending.resolve(detail({ status: "ACCEPTED" }));
      await first;
    });
    expect(result.current.busy).toBeNull();
  });

  test("useApplicantDetails send returns to choose with the field error on 400", async () => {
    const { result } = await setup(detail(), async () => {
      throw new ApiError(400, "Invalid data.", { message: "Too long" });
    });
    await act(async () => result.current.setMessage("Hello"));
    await act(async () => result.current.send("ACCEPTED"));
    expect(result.current.step).toBe("choose");
    expect(result.current.error).toBe("Invalid data.");
    expect(result.current.messageError).toBe("Too long");
    expect(result.current.message).toBe("Hello");
  });

  test("useApplicantDetails send has no message error for a 400 without that field", async () => {
    const { result } = await setup(detail(), async () => {
      throw new ApiError(400, "Invalid data.");
    });
    await act(async () => result.current.send("ACCEPTED"));
    expect(result.current.messageError).toBeNull();
    expect(result.current.step).toBe("choose");
  });

  test("useApplicantDetails send reloads the application on 409", async () => {
    const { result } = await setup(detail(), async () => {
      throw new ApiError(409, "Already decided.");
    });
    const fresh = detail({ status: "REJECTED" });
    serve(fresh, async () => {
      throw new ApiError(409, "Already decided.");
    });
    await act(async () => result.current.send("ACCEPTED"));
    await waitFor(() => expect(result.current.a).toEqual(fresh));
    expect(result.current.error).toBe("Already decided.");
    expect(result.current.step).toBe("details");
  });

  test("useApplicantDetails send shows other errors on the details step", async () => {
    const { result } = await setup(detail(), async () => {
      throw new Error("Boom");
    });
    await act(async () => result.current.setStep("confirm"));
    await act(async () => result.current.send("REJECTED"));
    expect(result.current.error).toBe("Boom");
    expect(result.current.step).toBe("details");
    expect(result.current.success).toBeNull();
    expect(result.current.busy).toBeNull();
  });

  test("useApplicantDetails openCv opens the PDF path with the file name", async () => {
    const { result } = await setup();
    await act(async () => result.current.openCv("app-1", "My CV"));
    expect(openPdfMock).toHaveBeenCalledWith("/recruiter/applications/app-1/cv", "My CV");
    expect(result.current.error).toBeNull();
    expect(result.current.busy).toBeNull();
  });

  test("useApplicantDetails openCv shows a failure and allows a retry", async () => {
    openPdfMock.mockRejectedValueOnce(new ApiError(404, "The CV could not be found."));
    const { result } = await setup();
    await act(async () => result.current.openCv("app-1", "My CV"));
    expect(result.current.error).toBe("The CV could not be found.");
    await act(async () => result.current.openCv("app-1", "My CV"));
    expect(openPdfMock).toHaveBeenCalledTimes(2);
    expect(result.current.error).toBeNull();
  });

  test("useApplicantDetails openCv ignores a double tap", async () => {
    const pending = deferred<void>();
    openPdfMock.mockReturnValue(pending.promise);
    const { result } = await setup();
    let first!: Promise<void>;
    await act(async () => {
      first = result.current.openCv("app-1", "My CV");
      void result.current.openCv("app-1", "My CV");
    });
    expect(openPdfMock).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBe("cv");
    await act(async () => {
      pending.resolve();
      await first;
    });
    expect(result.current.busy).toBeNull();
  });

  test("useApplicantDetails openLink opens a web link regardless of scheme case", async () => {
    const { result } = await setup();
    await act(async () => result.current.openLink("HTTPS://example.com", true));
    expect(openURL).toHaveBeenCalledWith("HTTPS://example.com");
    expect(result.current.linkError).toBeNull();
  });

  test("useApplicantDetails openLink blocks a non-web link when web only", async () => {
    const { result } = await setup();
    await act(async () => result.current.openLink("tel:123", true));
    expect(openURL).not.toHaveBeenCalled();
    expect(result.current.linkError).toBe(NO_APP);
  });

  test("useApplicantDetails openLink reports a link that cannot be opened", async () => {
    openURL.mockRejectedValue(new Error("no handler"));
    const { result } = await setup();
    await act(async () => result.current.openLink("tel:123"));
    expect(result.current.linkError).toBe(NO_APP);
  });
});

describe("useApplicantsList", () => {
  async function setup() {
    const hook = await renderHook(() => useApplicantsList());
    await waitFor(() => expect(hook.result.current.list.loading).toBe(false));
    return hook;
  }

  test("useApplicantsList loads the first page of all statuses", async () => {
    requestMock.mockResolvedValue([row(1)]);
    const { result } = await setup();
    expect(result.current.filter).toBe("ALL");
    expect(result.current.jobTitle).toBe("Barista");
    expect(result.current.list.data).toEqual([row(1)]);
    expect(result.current.list.hasMore).toBe(false);
    expect(requestMock).toHaveBeenCalledWith("/recruiter/jobs/job-1/applications", {
      query: { status: undefined, page: 0, size: 20 },
    });
  });

  test("useApplicantsList choose reloads with the chosen status", async () => {
    requestMock.mockResolvedValue([]);
    const { result } = await setup();
    await act(async () => result.current.choose("ACCEPTED"));
    await waitFor(() => expect(result.current.list.loading).toBe(false));
    expect(result.current.filter).toBe("ACCEPTED");
    expect(requestMock).toHaveBeenLastCalledWith("/recruiter/jobs/job-1/applications", {
      query: { status: "ACCEPTED", page: 0, size: 20 },
    });
  });

  test("useApplicantsList loadMore appends the next page without duplicates", async () => {
    requestMock.mockResolvedValueOnce(rows(20)).mockResolvedValueOnce([row(20), row(21)]);
    const { result } = await setup();
    expect(result.current.list.hasMore).toBe(true);
    await act(async () => result.current.list.loadMore());
    expect(result.current.list.data).toHaveLength(21);
    expect(result.current.list.hasMore).toBe(false);
    expect(requestMock.mock.calls[1][1].query.page).toBe(1);
  });

  test("useApplicantsList marks a 403 as forbidden and clears it after a good reload", async () => {
    requestMock.mockRejectedValueOnce(new ApiError(403, "Not your job."));
    const { result } = await setup();
    expect(result.current.forbidden).toBe(true);
    expect(result.current.list.error).toBe("Not your job.");
    requestMock.mockResolvedValue([]);
    await act(async () => result.current.list.reload());
    await waitFor(() => expect(result.current.list.loading).toBe(false));
    expect(result.current.forbidden).toBe(false);
    expect(result.current.list.error).toBeNull();
  });

  test("useApplicantsList does not mark other errors as forbidden", async () => {
    requestMock.mockRejectedValue(new ApiError(404, "Not found."));
    const { result } = await setup();
    expect(result.current.forbidden).toBe(false);
    expect(result.current.list.error).toBe("Not found.");
  });

  test("useApplicantsList requests the text undefined when the job id is missing", async () => {
    // Possible defect: a missing route parameter is sent as "undefined".
    paramsMock.mockReturnValue({});
    requestMock.mockResolvedValue([]);
    await setup();
    expect(requestMock.mock.calls[0][0]).toBe("/recruiter/jobs/undefined/applications");
  });
});

describe("ApplicantDetailsScreen", () => {
  async function open(loaded = detail(), post?: () => Promise<unknown>) {
    serve(loaded, post);
    await render(<ApplicantDetailsScreen />);
    await screen.findByText("Candidate application");
  }

  async function toConfirm(option: "accept" | "reject") {
    await fireEvent.press(screen.getByTestId("applicant.updateStatusButton"));
    await fireEvent.press(screen.getByTestId(`applicant.${option}Button`));
    await fireEvent.press(screen.getByTestId("applicant.continueButton"));
  }

  test("ApplicantDetailsScreen shows a spinner during the first load", async () => {
    requestMock.mockReturnValue(new Promise(() => {}));
    await render(<ApplicantDetailsScreen />);
    expect(screen.getByText("Loading…")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen shows a load error and retries", async () => {
    requestMock.mockRejectedValueOnce(new ApiError(404, "Not found.")).mockResolvedValue(detail());
    await render(<ApplicantDetailsScreen />);
    expect(await screen.findByText("Not found.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applicant.retryButton"));
    expect(await screen.findByText("Candidate application")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen shows a fallback message for an empty response", async () => {
    requestMock.mockResolvedValue(null);
    await render(<ApplicantDetailsScreen />);
    expect(await screen.findByText("The application could not be loaded.")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen shows the submitted information", async () => {
    await open(detail({ history: [{ status: "PENDING", changedAt: "2026-03-01T03:00:00Z", message: null }] }));
    expect(screen.getAllByText("Nguyen An")).toHaveLength(2);
    expect(screen.getByText("Barista")).toBeOnTheScreen();
    expect(screen.getByText("I like coffee")).toBeOnTheScreen();
    expect(screen.getByText("My CV (2 KB)")).toBeOnTheScreen();
    expect(screen.getAllByText("Pending")).toHaveLength(2);
    expect(screen.getByTestId("applicant.history")).toBeOnTheScreen();
    expect(screen.getByTestId("applicant.updateStatusButton")).toBeEnabled();
  });

  test("ApplicantDetailsScreen uses fallbacks and hides actions for a decided application without contacts", async () => {
    const base = detail();
    await open(
      detail({
        status: "ACCEPTED",
        jobTitle: null as unknown as string,
        coverNote: "",
        submittedProfile: { ...base.submittedProfile, contactEmail: "", phone: null },
      }),
    );
    expect(screen.getByText("Job")).toBeOnTheScreen();
    expect(screen.getByText("(none)")).toBeOnTheScreen();
    expect(screen.getByTestId("applicant.noContact")).toBeOnTheScreen();
    expect(screen.queryByTestId("applicant.emailButton")).toBeNull();
    expect(screen.queryByTestId("applicant.callButton")).toBeNull();
    expect(screen.queryByTestId("applicant.updateStatusButton")).toBeNull();
  });

  test("ApplicantDetailsScreen email and call buttons open their links", async () => {
    await open();
    await fireEvent.press(screen.getByTestId("applicant.emailButton"));
    expect(openURL).toHaveBeenLastCalledWith("mailto:an@example.com?subject=Barista");
    await fireEvent.press(screen.getByTestId("applicant.callButton"));
    expect(openURL).toHaveBeenLastCalledWith("tel:0901234567");
  });

  test("ApplicantDetailsScreen opens web portfolio links and refuses others", async () => {
    await open(
      detail({
        portfolioLinks: [
          { label: "GitHub", url: "https://github.com/an" },
          { label: "", url: "ftp://files" },
        ],
      }),
    );
    expect(screen.getByText("GitHub")).toBeOnTheScreen();
    expect(screen.getByText("Link")).toBeOnTheScreen();
    await fireEvent.press(screen.getByText("https://github.com/an"));
    expect(openURL).toHaveBeenCalledWith("https://github.com/an");
    await fireEvent.press(screen.getByText("ftp://files"));
    expect(openURL).toHaveBeenCalledTimes(1);
    expect(screen.getByText(NO_APP)).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen opens the CV and shows a failure", async () => {
    openPdfMock.mockRejectedValue(new ApiError(403, "You are not allowed to open this CV."));
    await open();
    await fireEvent.press(screen.getByTestId("applicant.openCvButton"));
    expect(openPdfMock).toHaveBeenCalledWith("/recruiter/applications/app-1/cv", "My CV");
    expect(await screen.findByText("You are not allowed to open this CV.")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen choose step requires a choice and can be cancelled", async () => {
    await open();
    await fireEvent.press(screen.getByTestId("applicant.updateStatusButton"));
    expect(screen.getByText("Nguyen An · Current: Pending")).toBeOnTheScreen();
    expect(screen.getByTestId("applicant.continueButton")).toBeDisabled();
    expect(screen.getByText("0/500")).toBeOnTheScreen();
    expect(screen.getByTestId("applicant.message").props.maxLength).toBe(500);
    await fireEvent.press(screen.getByTestId("applicant.rejectButton"));
    expect(screen.getByTestId("applicant.rejectButton")).toBeSelected();
    expect(screen.getByTestId("applicant.continueButton")).toBeEnabled();
    await fireEvent.press(screen.getByTestId("applicant.cancelButton"));
    expect(screen.getByText("Candidate application")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen confirm step summarises a rejection and can go back", async () => {
    await open();
    await toConfirm("reject");
    expect(screen.getByText("Pending → Rejected")).toBeOnTheScreen();
    expect(screen.getByText("No message to the candidate.")).toBeOnTheScreen();
    // The heading and the confirm button use the same words.
    expect(screen.getAllByText("Confirm rejection")).toHaveLength(2);
    expect(screen.getByTestId("applicant.confirmButton")).toHaveTextContent("Confirm rejection");
    await fireEvent.press(screen.getByTestId("applicant.backButton"));
    expect(screen.getByText("Choose next status")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen confirms an acceptance with a message", async () => {
    await open(detail(), async () => detail({ status: "ACCEPTED" }));
    await fireEvent.press(screen.getByTestId("applicant.updateStatusButton"));
    await fireEvent.press(screen.getByTestId("applicant.acceptButton"));
    await fireEvent.changeText(screen.getByTestId("applicant.message"), " See you ");
    await fireEvent.press(screen.getByTestId("applicant.continueButton"));
    expect(screen.getByText("Message: See you")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applicant.confirmButton"));
    expect(await screen.findByText("Application accepted.")).toBeOnTheScreen();
    expect(postCalls()[0][1].body).toEqual({ decision: "ACCEPTED", message: "See you" });
    expect(screen.queryByTestId("applicant.updateStatusButton")).toBeNull();
  });

  test("ApplicantDetailsScreen disables the confirm step while sending", async () => {
    const pending = deferred<RecruiterApplicationDetail>();
    await open(detail(), () => pending.promise);
    await toConfirm("accept");
    const pressed = fireEvent.press(screen.getByTestId("applicant.confirmButton"));
    await waitFor(() => expect(screen.getByTestId("applicant.confirmButton")).toBeDisabled());
    expect(screen.getByTestId("applicant.backButton")).toBeDisabled();
    await act(async () => pending.resolve(detail({ status: "ACCEPTED" })));
    await pressed;
    expect(await screen.findByText("Application accepted.")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen shows the field error on the choose step", async () => {
    await open(detail(), async () => {
      throw new ApiError(400, "Invalid data.", { message: "Too long" });
    });
    await toConfirm("accept");
    await fireEvent.press(screen.getByTestId("applicant.confirmButton"));
    expect(await screen.findByText("Too long")).toBeOnTheScreen();
    expect(screen.getByText("Invalid data.")).toBeOnTheScreen();
  });

  test("ApplicantDetailsScreen keeps old data with Retry when the reload after a 409 fails", async () => {
    await open(detail(), async () => {
      throw new ApiError(409, "Already decided.");
    });
    await toConfirm("accept");
    requestMock.mockImplementation((_path: string, options?: { method?: string }) =>
      Promise.reject(
        options?.method === "POST" ? new ApiError(409, "Already decided.") : new ApiError(500, "Server error."),
      ),
    );
    await fireEvent.press(screen.getByTestId("applicant.confirmButton"));
    expect(await screen.findByText("Server error.")).toBeOnTheScreen();
    expect(screen.getByText("Already decided.")).toBeOnTheScreen();
    expect(screen.getByTestId("applicant.retryButton")).toBeOnTheScreen();
    expect(screen.getByText("Candidate application")).toBeOnTheScreen();
  });
});

describe("ApplicantsListScreen", () => {
  test("ApplicantsListScreen shows loading text and the job title", async () => {
    requestMock.mockReturnValue(new Promise(() => {}));
    await render(<ApplicantsListScreen />);
    expect(screen.getByText("Loading applicants…")).toBeOnTheScreen();
    expect(screen.getByText("Barista")).toBeOnTheScreen();
    expect((Stack.Screen as unknown as jest.Mock).mock.calls[0][0]).toEqual({ options: { title: "" } });
  });

  test("ApplicantsListScreen lists applicants and opens one", async () => {
    requestMock.mockResolvedValue([row(1), row(2, { status: "WITHDRAWN" as ApplicantSummary["status"] })]);
    await render(<ApplicantsListScreen />);
    expect(await screen.findByText("Applicant 1")).toBeOnTheScreen();
    expect(screen.getAllByText("Applied 01/03/2026 10:00 (UTC+7)")).toHaveLength(2);
    expect(screen.getByText("WITHDRAWN")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applicants.item.app-1"));
    expect(pushMock).toHaveBeenCalledWith({ pathname: "/(recruiter)/applicants/[id]", params: { id: "app-1" } });
  });

  test("ApplicantsListScreen shows a different empty text after filtering", async () => {
    requestMock.mockResolvedValue([]);
    await render(<ApplicantsListScreen />);
    expect(await screen.findByText("No one has applied to this job yet.")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applicants.statusFilter.REJECTED"));
    expect(await screen.findByText("No applications with this status.")).toBeOnTheScreen();
    expect(requestMock.mock.calls[1][1].query.status).toBe("REJECTED");
  });

  test("ApplicantsListScreen retries after an error", async () => {
    requestMock.mockRejectedValueOnce(new ApiError(500, "Server error.")).mockResolvedValue([row(1)]);
    await render(<ApplicantsListScreen />);
    expect(await screen.findByText("Server error.")).toBeOnTheScreen();
    expect(screen.queryByTestId("applicants.empty")).toBeNull();
    await fireEvent.press(screen.getByTestId("applicants.retryButton"));
    expect(await screen.findByText("Applicant 1")).toBeOnTheScreen();
  });

  test("ApplicantsListScreen hides Retry for a forbidden job", async () => {
    requestMock.mockRejectedValue(new ApiError(403, "Not your job."));
    await render(<ApplicantsListScreen />);
    expect(await screen.findByText("Not your job.")).toBeOnTheScreen();
    expect(screen.queryByTestId("applicants.retryButton")).toBeNull();
  });

  test("ApplicantsListScreen keeps the rows when Load more fails, then loads the rest", async () => {
    requestMock
      .mockResolvedValueOnce(rows(20))
      .mockRejectedValueOnce(new ApiError(0, "Offline."))
      .mockResolvedValueOnce([row(21)]);
    await render(<ApplicantsListScreen />);
    await fireEvent.press(await screen.findByTestId("applicants.loadMoreButton"));
    expect(await screen.findByText("Offline.")).toBeOnTheScreen();
    expect(screen.getByText("Applicant 20")).toBeOnTheScreen();
    await fireEvent.press(screen.getByTestId("applicants.loadMoreButton"));
    expect(await screen.findByText("Applicant 21")).toBeOnTheScreen();
    expect(screen.queryByTestId("applicants.loadMoreButton")).toBeNull();
  });
});

describe("types", () => {
  test("types module exports no runtime values", () => {
    expect(Object.keys(require("@/features/applicants/types"))).toEqual([]);
  });

  test("types DecisionRequest allows the message to be omitted", () => {
    const body: DecisionRequest = { decision: "REJECTED" };
    expect(body).toEqual({ decision: "REJECTED" });
    expect(body.message).toBeUndefined();
  });
});
