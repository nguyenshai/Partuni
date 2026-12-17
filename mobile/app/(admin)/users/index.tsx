import { useRef, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { Card, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import { listUsers } from "@/api/admin";
import type { AccountState, Role, UserSummary } from "@/types/api";
import { formatDate } from "@/shared/lib/format";
import { useLoad } from "@/shared/lib/useLoad";

type RoleFilter = "ALL" | Role;
type StateFilter = "ALL" | AccountState;

const ROLE_OPTIONS: { value: RoleFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "STUDENT", label: "Student" },
  { value: "RECRUITER", label: "Recruiter" },
  { value: "ADMINISTRATOR", label: "Admin" },
];

const STATE_OPTIONS: { value: StateFilter; label: string }[] = [
  { value: "ALL", label: "All" },
  { value: "ACTIVE", label: "Active" },
  { value: "SUSPENDED", label: "Suspended" },
];

const ROLE_LABELS: Record<Role, string> = { STUDENT: "Student", RECRUITER: "Recruiter", ADMINISTRATOR: "Admin" };
const STATE_LABELS: Record<AccountState, string> = { ACTIVE: "Active", SUSPENDED: "Suspended" };

/** UC17 Accounts, newest first, with search, role and state filters. */
export default function AdminUsers() {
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

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <SignOutButton testID="adminUsers.signOutButton" /> }} />
      <Screen>
        <TextField
          testID="adminUsers.search"
          label="Search"
          value={text}
          onChangeText={setText}
          placeholder="Email or name"
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
          onSubmitEditing={search}
        />
        <Button testID="adminUsers.searchButton" title="Search" variant="secondary" onPress={search} className="mb-4" />
        <Choice testID="adminUsers.roleFilter" label="Role" options={ROLE_OPTIONS} value={role} onChange={chooseRole} />
        <Choice testID="adminUsers.stateFilter" label="State" options={STATE_OPTIONS} value={state} onChange={chooseState} />

        <ErrorBanner message={users.error} onRetry={users.reload} retryTestID="adminUsers.retryButton" />
        {users.loading ? <Text className="mt-4 text-center text-slate-500">Loading accounts…</Text> : null}

        {!users.error && !users.loading && users.data ? (
          users.data.length === 0 ? (
            <Text testID="adminUsers.empty" className="mt-4 text-center text-slate-500">
              No accounts match these filters.
            </Text>
          ) : (
            users.data.map((u) => <UserRow key={u.accountId} item={u} />)
          )
        ) : null}
      </Screen>
    </>
  );
}

function UserRow({ item }: { item: UserSummary }) {
  return (
    <Pressable
      testID={`adminUsers.item.${item.accountId}`}
      onPress={() => router.push({ pathname: "/(admin)/users/[id]", params: { id: item.accountId } } as Href)}
    >
      <Card>
        <Text className="text-base font-semibold text-slate-900">{item.email}</Text>
        <Text className="mb-1 text-sm text-slate-600">{item.displayName ?? "—"}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={ROLE_LABELS[item.role] ?? item.role} tone="blue" />
          <StateBadge label={STATE_LABELS[item.state] ?? item.state} tone={stateTone(item.state)} />
        </View>
        <Text className="text-xs text-slate-500">Created: {formatDate(item.createdAt)}</Text>
      </Card>
    </Pressable>
  );
}
