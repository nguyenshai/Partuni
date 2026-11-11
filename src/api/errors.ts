export type ApiErrorKind =
  | "network"
  | "timeout"
  | "validation"
  | "unauthorized"
  | "forbidden"
  | "notFound"
  | "conflict"
  | "server"
  | "unknown";

export function kindFromStatus(status: number): ApiErrorKind {
  if (status === 400 || status === 422) return "validation";
  if (status === 401) return "unauthorized";
  if (status === 403) return "forbidden";
  if (status === 404) return "notFound";
  if (status === 409) return "conflict";
  if (status >= 500) return "server";
  return "unknown";
}

function messageFor(kind: ApiErrorKind, serverMessage: string | undefined, authenticated: boolean): string {
  switch (kind) {
    case "network":
      return "Cannot reach PartUni. Check your internet connection and try again.";
    case "timeout":
      return "The request took too long. Please try again.";
    case "validation":
      return serverMessage ?? "Please check the information you entered.";
    case "unauthorized":
      return authenticated
        ? "Your session has expired. Please sign in again."
        : "Incorrect email or password.";
    case "forbidden":
      return authenticated
        ? "You do not have permission to do this."
        : "This account is suspended.";
    case "notFound":
      return "We could not find what you were looking for.";
    case "conflict":
      return serverMessage ?? "This item already exists.";
    case "server":
      return "Something went wrong on our side. Please try again later.";
    default:
      return "Something went wrong. Please try again.";
  }
}

export class ApiError extends Error {
  readonly kind: ApiErrorKind;
  readonly status: number;

  constructor(kind: ApiErrorKind, status: number, serverMessage?: string, authenticated = true) {
    super(messageFor(kind, serverMessage, authenticated));
    this.name = "ApiError";
    this.kind = kind;
    this.status = status;
    Object.setPrototypeOf(this, ApiError.prototype);
  }
}
