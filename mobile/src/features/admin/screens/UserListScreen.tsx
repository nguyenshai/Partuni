import { Pressable, Text, View } from "react-native";
import { router, Stack, type Href } from "expo-router";
import { Button } from "@/shared/components/Button";
import { Choice } from "@/shared/components/Choice";
import { ErrorBanner } from "@/shared/components/ErrorBanner";
import { SignOutButton } from "@/features/auth/components/SignOutButton";
import { Card, PageTitle, Screen } from "@/shared/components/Screen";
import { StateBadge, stateTone } from "@/shared/components/StateBadge";
import { TextField } from "@/shared/components/TextField";
import type { AccountState, UserSummary } from "@/features/admin/types";
import type { Role } from "@/shared/types/api";
import { formatDate } from "@/shared/lib/format";
import { useUserList, type RoleFilter, type StateFilter } from "@/features/admin/hooks/useUserList";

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
function UserRow({ item }: { item: UserSummary }) {
  return (
    <Pressable
      testID={`adminUsers.item.${item.accountId}`}
      onPress={() => router.push({ pathname: "/(admin)/users/[id]", params: { id: item.accountId } } as Href)}
    >
      <Card>
        <Text className="text-base font-semibold text-ink">{item.email}</Text>
        <Text className="mb-1 text-sm text-muted">{item.displayName ?? "—"}</Text>
        <View className="flex-row flex-wrap">
          <StateBadge label={ROLE_LABELS[item.role] ?? item.role} tone="blue" />
          <StateBadge label={STATE_LABELS[item.state] ?? item.state} tone={stateTone(item.state)} />
        </View>
        <Text className="text-xs text-muted">Created: {formatDate(item.createdAt)}</Text>
      </Card>
    </Pressable>
  );
}

export default function UserListScreen() {
  const { text, setText, role, state, users, search, chooseRole, chooseState } = useUserList();

  return (
    <>
      <Stack.Screen options={{ headerRight: () => <SignOutButton testID="adminUsers.signOutButton" /> }} />
      <Screen>
        <PageTitle title="Administration" subtitle="Find accounts and manage their access." />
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
        <Button
          testID="adminUsers.jobsButton"
          title="Moderate job postings"
          variant="secondary"
          onPress={() => router.push("/(admin)/jobs" as Href)}
          className="mb-4"
        />
        <Button
          testID="adminUsers.verificationsButton"
          title="Verify companies"
          variant="secondary"
          onPress={() => router.push("/(admin)/verifications" as Href)}
          className="mb-4"
        />
        <Choice testID="adminUsers.roleFilter" label="Role" options={ROLE_OPTIONS} value={role} onChange={chooseRole} />
        <Choice testID="adminUsers.stateFilter" label="State" options={STATE_OPTIONS} value={state} onChange={chooseState} />

        <ErrorBanner message={users.error} onRetry={users.reload} retryTestID="adminUsers.retryButton" />
        {users.loading ? <Text className="mt-4 text-center text-muted">Loading accounts…</Text> : null}

        {!users.error && !users.loading && users.data ? (
          users.data.length === 0 ? (
            <Text testID="adminUsers.empty" className="mt-4 text-center text-muted">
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
