import { useState } from "react";
import { router, type Href } from "expo-router";
import { Text } from "react-native";
import { users } from "@/api/sprint5";
import { useLoad } from "@/lib/useLoad";
import { Loaded } from "@/components/Loaded";
import { TextField } from "@/components/TextField";
import { Choice } from "@/components/Choice";
import { Button } from "@/components/Button";
import { Card } from "@/components/Screen";
export default function Users() {
  const [query, set] = useState(""),
    [role, setRole] = useState(""),
    [status, setStatus] = useState("");
  const state = useLoad(() => users(query, role, status));
  return (
    <Loaded state={state}>
      {(rows) => (
        <>
          <TextField label="Name or email" value={query} onChangeText={set} />
          <Choice
            label="Role"
            options={["", "STUDENT", "RECRUITER", "ADMINISTRATOR"].map(
              (value) => ({ value, label: value || "All" }),
            )}
            value={role}
            onChange={setRole}
          />
          <Choice
            label="State"
            options={["", "ACTIVE", "SUSPENDED"].map((value) => ({
              value,
              label: value || "All",
            }))}
            value={status}
            onChange={setStatus}
          />
          <Button title="Search users" onPress={state.reload} />
          {!rows.length && <Text>No matching users.</Text>}
          {rows.map((u) => (
            <Card key={u.accountId}>
              <Text>{u.displayName || u.email}</Text>
              <Text>
                {u.role} · {u.state}
              </Text>
              <Button
                testID={"users.view." + u.accountId}
                title={u.email}
                onPress={() =>
                  router.push({
                    pathname: "/(admin)/account",
                    params: { id: u.accountId },
                  } as Href)
                }
              />
            </Card>
          ))}
        </>
      )}
    </Loaded>
  );
}
