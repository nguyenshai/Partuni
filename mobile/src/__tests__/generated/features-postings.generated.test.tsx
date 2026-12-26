import { act, fireEvent, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { Alert } from "react-native";
import { useAuth } from "@/features/auth/context/AuthContext";
import { closeJob, createJob, deleteJob, getMyJob, listMyJobs, publishJob, reopenJob, updateJob } from "@/features/postings/api";
import { JobActions, JobPrimaryAction } from "@/features/postings/components/JobActions";
import { JobForm } from "@/features/postings/components/JobForm";
import { useJobEditor } from "@/features/postings/hooks/useJobEditor";
import { useMyPostings } from "@/features/postings/hooks/useMyPostings";
import { buildInput, deadlineToSend, EMPTY, publishProblems, toForm, type Form } from "@/features/postings/jobForm";
import JobEditorScreen from "@/features/postings/screens/JobEditorScreen";
import MyPostingsScreen from "@/features/postings/screens/MyPostingsScreen";
import { EMPLOYMENT_TYPES, WORK_ARRANGEMENTS, type Job, type RecruiterJobSummary } from "@/features/postings/types";
import { ApiError, request } from "@/shared/api/client";

jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn() },
  Stack: { Screen: jest.fn(() => null) },
  useLocalSearchParams: jest.fn(),
  useFocusEffect: (effect: () => void | (() => void)) => require("react").useEffect(effect, [effect]),
}));
jest.mock("react-native-safe-area-context", () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock("@/features/auth/context/AuthContext", () => ({ useAuth: jest.fn() }));
jest.mock("@/shared/api/client", () => ({ ...jest.requireActual("@/shared/api/client"), request: jest.fn() }));

const mockRequest = request as unknown as jest.Mock;
const mockParams = useLocalSearchParams as unknown as jest.Mock;
const mockStackScreen = Stack.Screen as unknown as jest.Mock;
const mockUseAuth = useAuth as unknown as jest.Mock;
const push = router.push as unknown as jest.Mock;
const back = router.back as unknown as jest.Mock;
let alertSpy: jest.SpyInstance;

beforeEach(() => {
  jest.clearAllMocks();
  mockRequest.mockReset();
  mockParams.mockReturnValue({});
  alertSpy = jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

afterEach(() => {
  alertSpy.mockRestore();
});

const FUTURE = "2099-12-31T16:59:00Z";
const PAST = "2000-01-01T16:59:00Z";

const makeJob = (over: Partial<Job> = {}): Job =>
  ({
    id: "j1",
    title: "Barista",
    description: "Make coffee",
    requirements: "Friendly",
    skills: ["Coffee", "English"],
    city: "Hanoi",
    employmentType: "PART_TIME",
    workArrangement: "ON_SITE",
    schedule: "Weekends",
    deadline: FUTURE,
    salaryMin: 1000,
    salaryMax: 2000,
    payPeriod: "HOUR",
    slots: ["SAT_MORNING"],
    state: "DRAFT",
    visibility: "VISIBLE",
    acceptingApplications: false,
    ...over,
  }) as Job;

const VALID: Form = {
  ...EMPTY,
  title: "Barista",
  description: "Make coffee",
  skills: "Coffee",
  city: "Hanoi",
  employmentType: "PART_TIME",
  workArrangement: "ON_SITE",
  schedule: "Weekends",
  deadline: "2099-12-31",
};

const summary = (over: Partial<RecruiterJobSummary> = {}): RecruiterJobSummary => ({
  id: "j1",
  title: "Barista",
  state: "PUBLISHED",
  visibility: "VISIBLE",
  deadline: FUTURE,
  expired: false,
  applicationCount: 1,
  ...over,
});

function deferred<T>() {
  let resolve!: (value: T) => void;
  const promise = new Promise<T>((r) => {
    resolve = r;
  });
  return { promise, resolve };
}

describe("api", () => {
  it("api listMyJobs requests all states or one state", async () => {
    mockRequest.mockResolvedValue([]);
    await expect(listMyJobs()).resolves.toEqual([]);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs", { query: { state: undefined } });
    await listMyJobs("CLOSED");
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs", { query: { state: "CLOSED" } });
  });

  it("api getMyJob encodes the id", async () => {
    mockRequest.mockResolvedValue(makeJob());
    await expect(getMyJob("a/b c")).resolves.toEqual(makeJob());
    expect(mockRequest).toHaveBeenCalledWith("/recruiter/jobs/a%2Fb%20c");
  });

  it("api write calls use the expected method, path and body", async () => {
    mockRequest.mockResolvedValue(makeJob());
    const input = buildInput(VALID, null).input!;
    await createJob(input);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs", { method: "POST", body: input });
    await updateJob("j1", input);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1", { method: "PUT", body: input });
    await publishJob("j1");
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1/publish", { method: "POST" });
    await closeJob("j1");
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1/close", { method: "POST" });
    await reopenJob("j1", FUTURE);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1/reopen", { method: "POST", body: { deadline: FUTURE } });
  });

  it("api deleteJob resolves with nothing", async () => {
    mockRequest.mockResolvedValue("ignored");
    await expect(deleteJob("j1")).resolves.toBeUndefined();
    expect(mockRequest).toHaveBeenCalledWith("/recruiter/jobs/j1", { method: "DELETE" });
  });

  it("api errors are passed to the caller", async () => {
    const error = new ApiError(409, "Not a draft");
    mockRequest.mockRejectedValue(error);
    await expect(deleteJob("j1")).rejects.toBe(error);
    await expect(publishJob("j1")).rejects.toBe(error);
  });
});

describe("types", () => {
  it("types lists employment types and work arrangements in display order", () => {
    expect(EMPLOYMENT_TYPES).toEqual(["PART_TIME", "INTERNSHIP", "FULL_TIME"]);
    expect(WORK_ARRANGEMENTS).toEqual(["ON_SITE", "REMOTE", "HYBRID"]);
  });
});

describe("jobForm", () => {
  it("jobForm toForm maps a full job", () => {
    expect(toForm(makeJob())).toEqual({
      title: "Barista",
      description: "Make coffee",
      requirements: "Friendly",
      skills: "Coffee, English",
      city: "Hanoi",
      employmentType: "PART_TIME",
      workArrangement: "ON_SITE",
      schedule: "Weekends",
      deadline: "2099-12-31",
      salaryMin: "1000",
      salaryMax: "2000",
      payPeriod: "HOUR",
      slots: ["SAT_MORNING"],
    });
  });

  it("jobForm toForm fills defaults for missing values and keeps a zero salary", () => {
    const form = toForm(
      makeJob({ description: null, requirements: null, city: null, schedule: null, deadline: null, salaryMin: 0, salaryMax: null, payPeriod: undefined, slots: undefined }),
    );
    expect(form).toMatchObject({ description: "", requirements: "", city: "", schedule: "", deadline: "", salaryMin: "0", salaryMax: "", payPeriod: "MONTH", slots: [] });
  });

  it("jobForm deadlineToSend keeps an unchanged deadline and converts a changed one", () => {
    const job = makeJob({ deadline: "2026-12-31T17:00:00Z" });
    expect(deadlineToSend("2027-01-01", job)).toBe("2026-12-31T17:00:00Z");
    expect(deadlineToSend("2027-01-02", job)).toBe("2027-01-02T16:59:00Z");
    expect(deadlineToSend("2027-01-02", null)).toBe("2027-01-02T16:59:00Z");
    expect(deadlineToSend("", job)).toBeNull();
  });

  it("jobForm buildInput normalizes text, skills, money and slots", () => {
    const { input, errors } = buildInput(
      { ...VALID, title: "  Barista ", requirements: "   ", skills: "SQL, sql , React,", salaryMin: "1.500.000", salaryMax: "2,000,000", slots: ["SUN_EVENING", "bad", "MON_MORNING"] },
      null,
    );
    expect(errors).toEqual({});
    expect(input).toMatchObject({
      title: "Barista",
      requirements: null,
      skills: ["SQL", "React"],
      salaryMin: 1500000,
      salaryMax: 2000000,
      deadline: "2099-12-31T16:59:00Z",
      slots: ["MON_MORNING", "SUN_EVENING"],
    });
  });

  it("jobForm buildInput accepts an empty draft and equal or zero salaries", () => {
    expect(buildInput(EMPTY, null).input).toMatchObject({ title: null, skills: [], deadline: null, salaryMin: null, salaryMax: null, payPeriod: "MONTH" });
    expect(buildInput({ ...EMPTY, salaryMin: "0", salaryMax: "0" }, null).input).toMatchObject({ salaryMin: 0, salaryMax: 0 });
  });

  it("jobForm buildInput rejects bad dates, decimals and a reversed range", () => {
    expect(buildInput({ ...EMPTY, deadline: "2026-02-30", salaryMin: "1.5", salaryMax: "-1" }, null)).toEqual({
      input: null,
      errors: { deadline: "Use the format YYYY-MM-DD", salaryMin: "Enter a whole number of VND", salaryMax: "Enter a whole number of VND" },
    });
    expect(buildInput({ ...EMPTY, salaryMin: "2", salaryMax: "1" }, null).errors).toEqual({ salaryMin: "Minimum salary must not exceed maximum salary" });
  });

  it("jobForm publishProblems reports every required field of an empty form", () => {
    expect(publishProblems(EMPTY, new Date())).toEqual({
      title: "Required to publish",
      description: "Required to publish",
      skills: "Add at least one skill",
      city: "Required to publish",
      employmentType: "Required to publish",
      workArrangement: "Required to publish",
      schedule: "Required to publish",
      deadline: "Choose a future date",
    });
  });

  it("jobForm publishProblems requires the deadline to be strictly after now", () => {
    const at = Date.parse("2099-12-31T16:59:00Z");
    expect(publishProblems(VALID, new Date(at - 1))).toEqual({});
    expect(publishProblems(VALID, new Date(at))).toEqual({ deadline: "Choose a future date" });
    expect(publishProblems({ ...VALID, deadline: "tomorrow" }, new Date(0))).toEqual({ deadline: "Choose a future date" });
  });
});

const actionProps = () => ({
  busy: null as ReturnType<typeof useJobEditor>["busy"],
  errors: {} as Record<string, string>,
  reopenDeadline: "",
  setReopenDeadline: jest.fn(),
  save: jest.fn(),
  publish: jest.fn(),
  confirmClose: jest.fn(),
  reopen: jest.fn(),
  confirmDelete: jest.fn(),
});

describe("JobActions", () => {
  it.each([null, "DRAFT"] as const)("JobActions primary action publishes when state is %s", async (state) => {
    const props = actionProps();
    await render(<JobPrimaryAction state={state} busy={null} save={props.save} publish={props.publish} />);
    await fireEvent.press(screen.getByTestId("jobEditor.publishButton"));
    expect(props.publish).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("jobEditor.saveButton")).toBeNull();
  });

  it.each(["PUBLISHED", "CLOSED"] as const)("JobActions primary action saves when state is %s", async (state) => {
    const props = actionProps();
    await render(<JobPrimaryAction state={state} busy={null} save={props.save} publish={props.publish} />);
    await fireEvent.press(screen.getByTestId("jobEditor.saveButton"));
    expect(props.save).toHaveBeenCalledTimes(1);
    expect(props.publish).not.toHaveBeenCalled();
  });

  it("JobActions primary action is disabled while busy", async () => {
    const props = actionProps();
    await render(<JobPrimaryAction state="DRAFT" busy="save" save={props.save} publish={props.publish} />);
    expect(screen.getByTestId("jobEditor.publishButton")).toBeDisabled();
    await fireEvent.press(screen.getByTestId("jobEditor.publishButton"));
    expect(props.publish).not.toHaveBeenCalled();
  });

  it("JobActions offers only save draft for a new job", async () => {
    const props = actionProps();
    await render(<JobActions {...props} state={null} />);
    await fireEvent.press(screen.getByTestId("jobEditor.saveDraftButton"));
    expect(props.save).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("jobEditor.deleteButton")).toBeNull();
    expect(screen.queryByTestId("jobEditor.closeButton")).toBeNull();
    expect(screen.queryByTestId("jobEditor.reopenButton")).toBeNull();
  });

  it("JobActions offers delete for a draft", async () => {
    const props = actionProps();
    await render(<JobActions {...props} state="DRAFT" />);
    await fireEvent.press(screen.getByTestId("jobEditor.deleteButton"));
    expect(props.confirmDelete).toHaveBeenCalledTimes(1);
  });

  it("JobActions offers close for a published job", async () => {
    const props = actionProps();
    await render(<JobActions {...props} state="PUBLISHED" />);
    await fireEvent.press(screen.getByTestId("jobEditor.closeButton"));
    expect(props.confirmClose).toHaveBeenCalledTimes(1);
    expect(screen.queryByTestId("jobEditor.saveDraftButton")).toBeNull();
  });

  it("JobActions reopens a closed job and shows the deadline error", async () => {
    const props = actionProps();
    await render(<JobActions {...props} errors={{ reopenDeadline: "Bad date" }} state="CLOSED" />);
    expect(screen.getByText("Bad date")).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId("jobEditor.reopenDeadline"), "2099-01-01");
    await fireEvent.press(screen.getByTestId("jobEditor.reopenButton"));
    expect(props.setReopenDeadline).toHaveBeenCalledWith("2099-01-01");
    expect(props.reopen).toHaveBeenCalledTimes(1);
  });

  it("JobActions locks the reopen controls while busy", async () => {
    await render(<JobActions {...actionProps()} busy="reopen" state="CLOSED" />);
    expect(screen.getByTestId("jobEditor.reopenButton")).toBeDisabled();
    expect(screen.getByTestId("jobEditor.reopenDeadline").props.editable).toBe(false);
  });
});

describe("JobForm", () => {
  async function renderForm(form: Form = EMPTY, disabled = false, errors: Record<string, string> = {}) {
    const change = jest.fn();
    const set = jest.fn((key: keyof Form) => (value: string) => change(key, value));
    const setForm = jest.fn();
    await render(<JobForm form={form} set={set} setForm={setForm} errors={errors} disabled={disabled} />);
    return { change, setForm };
  }

  it("JobForm sends each text field under its own key", async () => {
    const { change } = await renderForm();
    for (const key of ["title", "description", "requirements", "skills", "city", "schedule", "deadline", "salaryMin", "salaryMax"]) {
      await fireEvent.changeText(screen.getByTestId(`jobEditor.${key}`), `v-${key}`);
      expect(change).toHaveBeenLastCalledWith(key, `v-${key}`);
    }
  });

  it("JobForm updates choices and slots through setForm", async () => {
    const { setForm } = await renderForm();
    const cases: [string, Partial<Form>][] = [
      ["jobEditor.employmentType.FULL_TIME", { employmentType: "FULL_TIME" }],
      ["jobEditor.workArrangement.REMOTE", { workArrangement: "REMOTE" }],
      ["jobEditor.payPeriod.HOUR", { payPeriod: "HOUR" }],
      ["jobEditor.slots.SAT_MORNING", { slots: ["SAT_MORNING"] }],
    ];
    for (const [testID, expected] of cases) {
      await fireEvent.press(screen.getByTestId(testID));
      const update = setForm.mock.calls[setForm.mock.calls.length - 1][0];
      expect(update(EMPTY)).toEqual({ ...EMPTY, ...expected });
    }
  });

  it("JobForm shows values, salary unit, length limits and errors", async () => {
    await renderForm({ ...VALID, payPeriod: "HOUR" }, false, { title: "Title problem", employmentType: "Type problem" });
    expect(screen.getByTestId("jobEditor.title").props.value).toBe("Barista");
    expect(screen.getByTestId("jobEditor.title").props.maxLength).toBe(200);
    expect(screen.getByTestId("jobEditor.city").props.maxLength).toBe(100);
    expect(screen.getByTestId("jobEditor.schedule").props.maxLength).toBe(500);
    expect(screen.getByText("Salary min (VND/hour)")).toBeTruthy();
    expect(screen.getByText("Salary max (VND/hour)")).toBeTruthy();
    expect(screen.getByText("Title problem")).toBeTruthy();
    expect(screen.getByText("Type problem")).toBeTruthy();
  });

  it("JobForm blocks input when disabled", async () => {
    const { setForm } = await renderForm(EMPTY, true);
    expect(screen.getByTestId("jobEditor.title").props.editable).toBe(false);
    await fireEvent.press(screen.getByTestId("jobEditor.employmentType.FULL_TIME"));
    await fireEvent.press(screen.getByTestId("jobEditor.slots.SAT_MORNING"));
    expect(setForm).not.toHaveBeenCalled();
  });
});

describe("useJobEditor", () => {
  type Result = { current: ReturnType<typeof useJobEditor> };

  const fill = async (result: Result, form: Form = VALID) => {
    await act(async () => result.current.setForm(form));
  };
  const save = async (result: Result) => {
    await act(async () => {
      await result.current.save();
    });
  };
  const publish = async (result: Result) => {
    await act(async () => {
      await result.current.publish();
    });
  };
  const reopen = async (result: Result) => {
    await act(async () => {
      await result.current.reopen();
    });
  };
  const confirmLastAlert = async () => {
    const buttons = alertSpy.mock.calls[alertSpy.mock.calls.length - 1][2];
    await act(async () => {
      await buttons[1].onPress();
    });
  };
  async function loaded(over: Partial<Job> = {}) {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockResolvedValueOnce(makeJob(over));
    const view = await renderHook(() => useJobEditor());
    await waitFor(() => expect(view.result.current.job).not.toBeNull());
    return view;
  }

  it.each([{}, { id: "" }, { id: ["a", "b"] }])("useJobEditor starts a new job for params %j", async (params) => {
    mockParams.mockReturnValue(params);
    const { result } = await renderHook(() => useJobEditor());
    expect(result.current).toMatchObject({ loading: false, job: null, form: EMPTY, busy: null });
    expect(mockRequest).not.toHaveBeenCalled();
  });

  it("useJobEditor loads an existing job", async () => {
    const { result } = await loaded();
    expect(mockRequest).toHaveBeenCalledWith("/recruiter/jobs/j1");
    expect(result.current.form).toEqual(toForm(makeJob()));
    expect(result.current.loading).toBe(false);
  });

  it("useJobEditor reports a load error and retries", async () => {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockRejectedValueOnce(new ApiError(403, "Forbidden")).mockResolvedValueOnce(makeJob());
    const { result } = await renderHook(() => useJobEditor());
    await waitFor(() => expect(result.current.loadError).toBe("Forbidden"));
    await act(async () => result.current.setLoadCount((n) => n + 1));
    await waitFor(() => expect(result.current.job?.id).toBe("j1"));
    expect(result.current.loadError).toBeNull();
  });

  it("useJobEditor ignores a stale load after the id changes", async () => {
    const first = deferred<Job>();
    mockParams.mockReturnValue({ id: "a" });
    mockRequest.mockReturnValueOnce(first.promise).mockResolvedValueOnce(makeJob({ id: "b", title: "Second" }));
    const { result, rerender } = await renderHook(() => useJobEditor());
    expect(result.current.loading).toBe(true);
    mockParams.mockReturnValue({ id: "b" });
    await rerender(undefined);
    await act(async () => first.resolve(makeJob({ id: "a", title: "First" })));
    expect(result.current.form.title).toBe("Second");
  });

  it("useJobEditor set changes one field", async () => {
    const { result } = await renderHook(() => useJobEditor());
    await act(async () => result.current.set("title")("Cook"));
    expect(result.current.form).toEqual({ ...EMPTY, title: "Cook" });
  });

  it("useJobEditor save creates a draft, then updates the same job", async () => {
    mockRequest.mockResolvedValue(makeJob({ id: "new" }));
    const { result } = await renderHook(() => useJobEditor());
    await save(result);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs", expect.objectContaining({ method: "POST" }));
    expect(result.current).toMatchObject({ success: "Draft saved.", busy: null, message: null });
    await save(result);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/new", expect.objectContaining({ method: "PUT" }));
  });

  it("useJobEditor save of a published job says changes saved", async () => {
    const { result } = await loaded({ state: "PUBLISHED" });
    mockRequest.mockResolvedValueOnce(makeJob({ state: "PUBLISHED" }));
    await save(result);
    expect(result.current.success).toBe("Changes saved.");
  });

  it("useJobEditor is busy while saving", async () => {
    const pending = deferred<Job>();
    mockRequest.mockReturnValueOnce(pending.promise);
    const { result } = await renderHook(() => useJobEditor());
    let saving!: Promise<void>;
    await act(async () => {
      saving = result.current.save();
    });
    expect(result.current.busy).toBe("save");
    await act(async () => {
      pending.resolve(makeJob());
      await saving;
    });
    expect(result.current.busy).toBeNull();
  });

  it("useJobEditor save stops on format errors", async () => {
    const { result } = await renderHook(() => useJobEditor());
    await fill(result, { ...EMPTY, salaryMin: "x" });
    await save(result);
    expect(mockRequest).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ errors: { salaryMin: "Enter a whole number of VND" }, message: "Please fix the highlighted fields.", busy: null });
  });

  it("useJobEditor warns of a possible duplicate when creating gets no response", async () => {
    mockRequest.mockRejectedValue(new ApiError(0, "Timed out."));
    const { result } = await renderHook(() => useJobEditor());
    await save(result);
    expect(result.current.message).toBe("Timed out. The draft may already have been saved. Check My postings before trying again, to avoid a duplicate.");
  });

  it("useJobEditor gives no duplicate warning when updating", async () => {
    const { result } = await loaded();
    mockRequest.mockRejectedValueOnce(new ApiError(0, "Timed out."));
    await save(result);
    expect(result.current.message).toBe("Timed out.");
  });

  it("useJobEditor shows server field errors", async () => {
    mockRequest.mockRejectedValue(new ApiError(400, "Invalid data.", { company: "No company" }));
    const { result } = await renderHook(() => useJobEditor());
    await save(result);
    expect(result.current).toMatchObject({ message: "Invalid data.", errors: { company: "No company" }, success: null, busy: null });
  });

  it("useJobEditor publish checks rules before sending anything", async () => {
    const { result } = await renderHook(() => useJobEditor());
    await publish(result);
    expect(mockRequest).not.toHaveBeenCalled();
    expect(result.current.errors.title).toBe("Required to publish");
    expect(result.current.message).toBe("Fill in the highlighted fields to publish. You can still save a draft.");
    expect(result.current.busy).toBeNull();
  });

  it("useJobEditor publish stops on format errors", async () => {
    const { result } = await renderHook(() => useJobEditor());
    await fill(result, { ...VALID, salaryMax: "abc" });
    await publish(result);
    expect(mockRequest).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({ salaryMax: "Enter a whole number of VND" });
    expect(result.current.busy).toBeNull();
  });

  it("useJobEditor publish saves and then publishes", async () => {
    mockRequest.mockResolvedValueOnce(makeJob({ id: "new" })).mockResolvedValueOnce(makeJob({ id: "new", state: "PUBLISHED" }));
    const { result } = await renderHook(() => useJobEditor());
    await fill(result);
    await publish(result);
    expect(mockRequest.mock.calls.map((c) => c[0])).toEqual(["/recruiter/jobs", "/recruiter/jobs/new/publish"]);
    expect(result.current.job?.state).toBe("PUBLISHED");
    expect(result.current.success).toBe("Job published. Students can now see it.");
  });

  it("useJobEditor keeps the saved draft when publishing fails", async () => {
    mockRequest.mockResolvedValueOnce(makeJob({ id: "new" })).mockRejectedValueOnce(new ApiError(0, "Timed out."));
    const { result } = await renderHook(() => useJobEditor());
    await fill(result);
    await publish(result);
    expect(result.current.job?.id).toBe("new");
    // Likely defect: the draft is known to be saved, but fail() still sees the old null jobId and warns it "may" have been.
    expect(result.current.message).toContain("may already have been saved");
    mockRequest.mockResolvedValueOnce(makeJob({ id: "new" }));
    await save(result);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/new", expect.objectContaining({ method: "PUT" }));
  });

  it("useJobEditor close asks first and then closes", async () => {
    const { result } = await loaded({ state: "PUBLISHED" });
    await act(async () => result.current.confirmClose());
    expect(alertSpy).toHaveBeenCalledWith("Close posting", expect.any(String), expect.any(Array));
    expect(mockRequest).toHaveBeenCalledTimes(1);
    mockRequest.mockResolvedValueOnce(makeJob({ state: "CLOSED" }));
    await confirmLastAlert();
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1/close", { method: "POST" });
    expect(result.current.success).toBe("Job closed.");
  });

  it("useJobEditor close failure shows the message", async () => {
    const { result } = await loaded({ state: "PUBLISHED" });
    await act(async () => result.current.confirmClose());
    mockRequest.mockRejectedValueOnce(new ApiError(409, "Not published"));
    await confirmLastAlert();
    expect(result.current).toMatchObject({ message: "Not published", busy: null });
  });

  it("useJobEditor close, reopen and delete do nothing for an unsaved job", async () => {
    const { result } = await renderHook(() => useJobEditor());
    await act(async () => result.current.confirmClose());
    await confirmLastAlert();
    await act(async () => result.current.confirmDelete());
    await confirmLastAlert();
    await reopen(result);
    expect(mockRequest).not.toHaveBeenCalled();
    expect(back).not.toHaveBeenCalled();
    expect(result.current.errors).toEqual({});
  });

  it("useJobEditor reopen rejects a badly formed date", async () => {
    const { result } = await loaded({ state: "CLOSED" });
    await act(async () => result.current.setReopenDeadline("2099-13-01"));
    await reopen(result);
    expect(result.current.errors).toEqual({ reopenDeadline: "Enter the new deadline as YYYY-MM-DD" });
    expect(mockRequest).toHaveBeenCalledTimes(1);
  });

  it("useJobEditor reopen sends the deadline and clears the field", async () => {
    const { result } = await loaded({ state: "CLOSED" });
    await act(async () => result.current.setReopenDeadline(" 2099-01-01 "));
    mockRequest.mockResolvedValueOnce(makeJob({ state: "PUBLISHED" }));
    await reopen(result);
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1/reopen", { method: "POST", body: { deadline: "2099-01-01T16:59:00Z" } });
    expect(result.current).toMatchObject({ reopenDeadline: "", success: "Job reopened." });
  });

  it.each([
    [{ deadline: "Must be future" }, { reopenDeadline: "Must be future" }],
    // Possible defect: errors for other fields are dropped on reopen, leaving only the general message.
    [{ title: "Required" }, {}],
  ] as [Record<string, string>, Record<string, string>][])("useJobEditor reopen maps server fields %j", async (fields, expected) => {
    const { result } = await loaded({ state: "CLOSED" });
    await act(async () => result.current.setReopenDeadline("2000-01-01"));
    mockRequest.mockRejectedValueOnce(new ApiError(400, "Invalid data.", fields));
    await reopen(result);
    expect(result.current.errors).toEqual(expected);
    expect(result.current.message).toBe("Invalid data.");
    expect(result.current.reopenDeadline).toBe("2000-01-01");
  });

  it("useJobEditor delete goes back after success", async () => {
    const { result } = await loaded();
    await act(async () => result.current.confirmDelete());
    expect(alertSpy).toHaveBeenCalledWith("Delete draft", expect.any(String), expect.any(Array));
    mockRequest.mockResolvedValueOnce(undefined);
    await confirmLastAlert();
    expect(mockRequest).toHaveBeenLastCalledWith("/recruiter/jobs/j1", { method: "DELETE" });
    expect(back).toHaveBeenCalledTimes(1);
    expect(result.current.busy).toBeNull();
  });

  it("useJobEditor delete stays on failure", async () => {
    const { result } = await loaded();
    await act(async () => result.current.confirmDelete());
    mockRequest.mockRejectedValueOnce(new Error("Boom"));
    await confirmLastAlert();
    expect(back).not.toHaveBeenCalled();
    expect(result.current).toMatchObject({ message: "Boom", busy: null });
  });
});

describe("useMyPostings", () => {
  it("useMyPostings loads jobs on focus and reloads", async () => {
    mockRequest.mockResolvedValueOnce([summary()]).mockResolvedValueOnce([]);
    const { result } = await renderHook(() => useMyPostings());
    await waitFor(() => expect(result.current.jobs.data).toEqual([summary()]));
    expect(result.current.jobs.loading).toBe(false);
    await act(async () => result.current.jobs.reload());
    await waitFor(() => expect(result.current.jobs.data).toEqual([]));
  });

  it("useMyPostings exposes a load error", async () => {
    mockRequest.mockRejectedValue(new ApiError(500, "Server error."));
    const { result } = await renderHook(() => useMyPostings());
    await waitFor(() => expect(result.current.jobs.error).toBe("Server error."));
    expect(result.current.jobs.data).toBeNull();
  });
});

describe("JobEditorScreen", () => {
  async function open(over: Partial<Job>) {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockResolvedValueOnce(makeJob(over));
    await render(<JobEditorScreen />);
    await screen.findByText("Edit Job Posting");
  }

  it("JobEditorScreen shows a spinner while loading", async () => {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockReturnValue(new Promise(() => {}));
    await render(<JobEditorScreen />);
    expect(screen.getByText("Loading…")).toBeTruthy();
  });

  it("JobEditorScreen shows a load error with retry", async () => {
    mockParams.mockReturnValue({ id: "j1" });
    mockRequest.mockRejectedValueOnce(new ApiError(404, "Not found.")).mockResolvedValueOnce(makeJob());
    await render(<JobEditorScreen />);
    await screen.findByText("Not found.");
    await fireEvent.press(screen.getByTestId("jobEditor.retryButton"));
    expect(await screen.findByText("Edit Job Posting")).toBeTruthy();
  });

  it("JobEditorScreen shows the create layout for a new job", async () => {
    await render(<JobEditorScreen />);
    expect(screen.getByText("Create Job Posting")).toBeTruthy();
    expect(mockStackScreen.mock.calls[0][0].options).toEqual({ title: "Create Job" });
    expect(screen.getByTestId("jobEditor.publishButton")).toBeTruthy();
    expect(screen.queryByTestId("jobEditor.applicantsButton")).toBeNull();
  });

  it("JobEditorScreen shows publish problems", async () => {
    await render(<JobEditorScreen />);
    await fireEvent.press(screen.getByTestId("jobEditor.publishButton"));
    expect(screen.getAllByText("Required to publish")).toHaveLength(6);
    expect(screen.getByText("Choose a future date")).toBeTruthy();
  });

  it("JobEditorScreen links to the company profile on a company error", async () => {
    mockRequest.mockRejectedValue(new ApiError(400, "Invalid data.", { company: "Save your company first" }));
    await render(<JobEditorScreen />);
    await fireEvent.press(screen.getByTestId("jobEditor.saveDraftButton"));
    expect(await screen.findByText("Save your company first")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("jobEditor.companyButton"));
    expect(push).toHaveBeenCalledWith("/(recruiter)/company");
  });

  it("JobEditorScreen shows a draft without applicants", async () => {
    await open({});
    expect(screen.getByText("Draft")).toBeTruthy();
    expect(screen.getByText("Deadline: 31/12/2099 23:59 (UTC+7)")).toBeTruthy();
    expect(screen.getByText("Students cannot apply right now.")).toBeTruthy();
    expect(screen.queryByText("Expired")).toBeNull();
    expect(screen.queryByText("Hidden")).toBeNull();
    expect(screen.queryByTestId("jobEditor.applicantsButton")).toBeNull();
  });

  it("JobEditorScreen shows badges and opens applicants", async () => {
    await open({ state: "PUBLISHED", deadline: PAST, visibility: "HIDDEN", acceptingApplications: true, title: null });
    expect(screen.getByText("Expired")).toBeTruthy();
    expect(screen.getByText("Hidden")).toBeTruthy();
    expect(screen.getByText("Students can apply now.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("jobEditor.applicantsButton"));
    expect(push).toHaveBeenCalledWith({ pathname: "/(recruiter)/applicants", params: { jobId: "j1", jobTitle: "" } });
  });
});

describe("MyPostingsScreen", () => {
  it("MyPostingsScreen shows loading text", async () => {
    mockRequest.mockReturnValue(new Promise(() => {}));
    await render(<MyPostingsScreen />);
    expect(screen.getByText("Loading postings…")).toBeTruthy();
  });

  it("MyPostingsScreen shows the empty state and creates a job", async () => {
    mockRequest.mockResolvedValue([]);
    await render(<MyPostingsScreen />);
    expect(await screen.findByText("You have no job postings yet.")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("recruiterJobs.createButton"));
    expect(push).toHaveBeenCalledWith("/(recruiter)/jobs/editor");
  });

  it("MyPostingsScreen shows an error and retries", async () => {
    mockRequest.mockRejectedValueOnce(new ApiError(500, "Server error.")).mockResolvedValueOnce([]);
    await render(<MyPostingsScreen />);
    await screen.findByText("Server error.");
    expect(screen.queryByText("You have no job postings yet.")).toBeNull();
    await fireEvent.press(screen.getByTestId("recruiterJobs.retryButton"));
    expect(await screen.findByText("You have no job postings yet.")).toBeTruthy();
  });

  it("MyPostingsScreen lists postings with their details", async () => {
    mockRequest.mockResolvedValue([
      summary(),
      summary({ id: "j2", title: null, state: "DRAFT", deadline: null, applicationCount: 0, expired: true, visibility: "HIDDEN", moderationReason: "Spam" }),
    ]);
    await render(<MyPostingsScreen />);
    expect(await screen.findByText("Barista")).toBeTruthy();
    expect(screen.getByText("Untitled draft")).toBeTruthy();
    expect(screen.getByText("1 application")).toBeTruthy();
    expect(screen.getByText("0 applications")).toBeTruthy();
    expect(screen.getByText("Deadline: —")).toBeTruthy();
    expect(screen.getByText("Expired")).toBeTruthy();
    expect(screen.getByText("Hidden by an administrator: Spam")).toBeTruthy();
    expect(screen.queryByTestId("recruiterJobs.reason.j1")).toBeNull();
    expect(screen.queryByTestId("recruiterJobs.applicants.j2")).toBeNull();
  });

  it("MyPostingsScreen opens the editor or the applicants", async () => {
    mockRequest.mockResolvedValue([summary()]);
    await render(<MyPostingsScreen />);
    await fireEvent.press(await screen.findByTestId("recruiterJobs.item.j1"));
    expect(push).toHaveBeenLastCalledWith({ pathname: "/(recruiter)/jobs/editor", params: { id: "j1" } });
    await fireEvent.press(screen.getByTestId("recruiterJobs.applicants.j1"));
    expect(push).toHaveBeenLastCalledWith({ pathname: "/(recruiter)/applicants", params: { jobId: "j1", jobTitle: "Barista" } });
  });

  it("MyPostingsScreen header signs out after confirmation", async () => {
    const signOut = jest.fn().mockRejectedValue(new Error("storage"));
    mockUseAuth.mockReturnValue({ signOut });
    mockRequest.mockResolvedValue([]);
    await render(<MyPostingsScreen />);
    const { headerRight } = mockStackScreen.mock.calls[0][0].options;
    await render(headerRight());
    await fireEvent.press(screen.getByTestId("recruiterJobs.signOutButton"));
    expect(signOut).not.toHaveBeenCalled();
    await act(async () => {
      alertSpy.mock.calls[0][2][1].onPress();
    });
    expect(signOut).toHaveBeenCalledTimes(1);
  });
});
