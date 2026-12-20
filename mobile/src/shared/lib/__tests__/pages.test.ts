import { appendPage } from "@/shared/lib/pages";

test("appendPage_skipsIdsAlreadyShown", () => {
  const a = { id: "a" };
  const b = { id: "b" };
  const c = { id: "c" };
  expect(appendPage([a, b], [{ id: "b" }, c], (x) => x.id)).toEqual([a, b, c]);
});
