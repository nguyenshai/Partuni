import { Text, View } from "react-native";

type Tone = "blue" | "green" | "gray" | "red" | "amber";

const tones: Record<Tone, string> = {
  blue: "bg-blue-100 text-blue-800",
  green: "bg-green-100 text-green-800",
  gray: "bg-slate-200 text-slate-700",
  red: "bg-red-100 text-red-700",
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
