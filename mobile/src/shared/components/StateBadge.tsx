import { Text, View } from "react-native";

type Tone = "blue" | "green" | "gray" | "red" | "amber";

const tones: Record<Tone, string> = {
  blue: "bg-primary-container text-primary",
  green: "bg-success-container text-success",
  gray: "bg-panel text-ink",
  red: "bg-error-container text-error",
  amber: "bg-amber-100 text-amber-800",
};

/** Small coloured label: job state, "Expired", "Hidden", application status. */
export function StateBadge({ label, tone = "blue" }: { label: string; tone?: Tone }) {
  const [bg, fg] = tones[tone].split(" ");
  return (
    <View className={`mr-2 mb-1 self-start rounded-full px-2.5 py-0.5 ${bg}`}>
      <Text className={`text-xs font-semibold ${fg}`}>{label}</Text>
    </View>
  );
}

export function stateTone(state: string): Tone {
  switch (state) {
    case "PUBLISHED":
    case "OPEN":
    case "ACTIVE":
      return "green";
    case "DRAFT":
    case "EXPIRED":
    case "UNAVAILABLE":
      return "gray";
    case "CLOSED":
    case "SUSPENDED":
      return "red";
    case "PENDING":
      return "amber";
    case "ACCEPTED":
      return "green";
    case "REJECTED":
      return "red";
    default:
      return "blue";
  }
}
