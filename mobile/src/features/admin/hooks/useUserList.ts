import { useRef, useState } from "react";
import { listUsers } from "@/features/admin/api";
import type { AccountState } from "@/features/admin/types";
import type { Role } from "@/shared/types/api";
import { useLoad } from "@/shared/lib/useLoad";

export type RoleFilter = "ALL" | Role;
export type StateFilter = "ALL" | AccountState;

/** UC17 Accounts, newest first, with search, role and state filters. */
export function useUserList() {
  const [text, setText] = useState("");
  const [role, setRole] = useState<RoleFilter>("ALL");
  const [state, setState] = useState<StateFilter>("ALL");
  // Read by the loader below: typing alone does not search, only the button or submit does.
  const applied = useRef<{ query: string; role: RoleFilter; state: StateFilter }>({ query: "", role: "ALL", state: "ALL" });
  const users = useLoad(() => {
    const a = applied.current;
    return listUsers({
      query: a.query || undefined,
      role: a.role === "ALL" ? undefined : a.role,
      state: a.state === "ALL" ? undefined : a.state,
    });
  });
  function search() {
    applied.current = { ...applied.current, query: text.trim() };
    users.reload();
  }
  function chooseRole(value: RoleFilter) {
    setRole(value);
    applied.current = { ...applied.current, role: value };
    users.reload();
  }
  function chooseState(value: StateFilter) {
    setState(value);
    applied.current = { ...applied.current, state: value };
    users.reload();
  }

  return { text, setText, role, state, users, search, chooseRole, chooseState };
}
