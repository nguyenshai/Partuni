# Unit testing agent: shared/api

- Component: `mobile/src/shared/api/client.ts`
- Test script: `mobile/src/__tests__/generated/shared-api.generated.test.tsx`
- Run at: 2026-12-26 11:47, 2.8 minutes
- Repairs used: 1 of 2
- Cases: 59/59 passed, 1 source files
- Result: **Passed**

| Test case | Result |
| --- | --- |
| @/shared/api/client client API_URL drops trailing slashes and is empty when unset | Passed |
| @/shared/api/client client USE_MOCKS is on only for the exact string true | Passed |
| @/shared/api/client client ApiError keeps status, message and fields | Passed |
| @/shared/api/client client setToken and getToken store and clear the token | Passed |
| @/shared/api/client client notifyUnauthorized calls the handler only while one is set | Passed |
| @/shared/api/client client errorMessage turns any thrown value into text | Passed |
| @/shared/api/client client fieldErrors returns fields for an ApiError only | Passed |
| @/shared/api/client client requestWithStatus sends a GET with default headers and parses the body | Passed |
| @/shared/api/client client requestWithStatus adds the bearer token and JSON body | Passed |
| @/shared/api/client client requestWithStatus omits the token when auth is false | Passed |
| @/shared/api/client client requestWithStatus encodes the query and skips empty values but keeps zero | Passed |
| @/shared/api/client client requestWithStatus adds no question mark for an all-empty query | Passed |
| @/shared/api/client client requestWithStatus gives undefined data for body '' | Passed |
| @/shared/api/client client requestWithStatus gives undefined data for body 'not json' | Passed |
| @/shared/api/client client requestWithStatus rejects the unconfigured URL null without a request | Passed |
| @/shared/api/client client requestWithStatus rejects the unconfigured URL https://<your-server> without a request | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 400 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 401 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 403 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 404 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 409 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 418 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 499 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 500 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 502 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 503 | Passed |
| @/shared/api/client client requestWithStatus uses the default message for status 504 | Passed |
| @/shared/api/client client requestWithStatus uses the server message and fields | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body {"message":"","fields":"oops"} | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body {"message":5} | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body "text" | Passed |
| @/shared/api/client client requestWithStatus ignores the malformed error body null | Passed |
| @/shared/api/client client requestWithStatus calls the unauthorized handler on an authenticated 401 | Passed |
| @/shared/api/client client requestWithStatus keeps the session on status 401 with auth false | Passed |
| @/shared/api/client client requestWithStatus keeps the session on status 403 with auth true | Passed |
| @/shared/api/client client requestWithStatus reports a network failure as status 0 | Passed |
| @/shared/api/client client requestWithStatus times out at exactly 60 seconds | Passed |
| @/shared/api/client client requestWithStatus clears the timeout after an answer | Passed |
| @/shared/api/client client subscribeToSlowRequests reports true at 5 seconds and false when done | Passed |
| @/shared/api/client client subscribeToSlowRequests reports once for overlapping slow requests | Passed |
| @/shared/api/client client subscribeToSlowRequests stays silent for fast requests and after unsubscribing | Passed |
| @/shared/api/client client requestWithStatus uploads FormData through XMLHttpRequest | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 199 | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 300 | Passed |
| @/shared/api/client client requestWithStatus rejects an upload answered with status 413 | Passed |
| @/shared/api/client client requestWithStatus accepts upload status 299 with a null responseText | Passed |
| @/shared/api/client client requestWithStatus reports an upload network error | Passed |
| @/shared/api/client client requestWithStatus restarts the 90 second upload timeout on progress | Passed |
| @/shared/api/client client requestWithStatus does not send an upload that is already aborted | Passed |
| @/shared/api/client client request returns only the body | Passed |
| @/shared/api/client client request throws the ApiError of a failed call | Passed |
| @/shared/api/client client requestWithStatus returns the fake answer in mock mode | Passed |
| @/shared/api/client client requestWithStatus passes no token to the fake data when auth is false | Passed |
| @/shared/api/client client requestWithStatus falls back to the backend for a real token in mock mode | Passed |
| @/shared/api/client client requestWithStatus blocks a fake token from reaching the backend | Passed |
| @/shared/api/client client requestWithStatus handles a fake 401 with auth true | Passed |
| @/shared/api/client client requestWithStatus handles a fake 401 with auth false | Passed |
| @/shared/api/client client requestWithStatus handles a fake 403 with auth true | Passed |
| @/shared/api/client client requestWithStatus ignores the fake data when the switch is off | Passed |
