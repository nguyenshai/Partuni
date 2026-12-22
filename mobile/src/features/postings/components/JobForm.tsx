import { Text, View } from "react-native";
import { Choice } from "@/shared/components/Choice";
import { SlotPicker } from "@/shared/components/SlotPicker";
import { TextField } from "@/shared/components/TextField";
import { EMPLOYMENT_TYPES, WORK_ARRANGEMENTS } from "@/features/postings/types";
import { type EmploymentType, type PayPeriod, type WorkArrangement } from "@/shared/types/api";
import { ARRANGEMENT_LABELS, EMPLOYMENT_LABELS, PAY_PERIODS, PAY_PERIOD_LABELS, salaryUnit } from "@/shared/lib/format";
import type { useJobEditor } from "@/features/postings/hooks/useJobEditor";

type Props = Pick<ReturnType<typeof useJobEditor>, "form" | "set" | "setForm" | "errors"> & { disabled: boolean };

/** The fields of a job posting. */
export function JobForm({ form, set, setForm, errors, disabled }: Props) {
  return (
    <>
    <TextField testID="jobEditor.title" label="Title *" value={form.title} onChangeText={set("title")} error={errors.title} maxLength={200} editable={!disabled} />
    <TextField
      testID="jobEditor.description"
      label="Description *"
      value={form.description}
      onChangeText={set("description")}
      multiline
      error={errors.description}
      editable={!disabled}
    />
    <TextField
      testID="jobEditor.requirements"
      label="Requirements"
      value={form.requirements}
      onChangeText={set("requirements")}
      multiline
      error={errors.requirements}
      editable={!disabled}
    />
    <TextField
      testID="jobEditor.skills"
      label="Required skills *"
      value={form.skills}
      onChangeText={set("skills")}
      hint="Comma-separated, e.g. Excel, English, Communication"
      error={errors.skills}
      editable={!disabled}
    />
    <TextField testID="jobEditor.city" label="City or province *" value={form.city} onChangeText={set("city")} error={errors.city} maxLength={100} editable={!disabled} />
    <Choice<EmploymentType>
      testID="jobEditor.employmentType"
      label="Employment type *"
      value={form.employmentType}
      onChange={(v) => setForm((f) => ({ ...f, employmentType: v }))}
      options={EMPLOYMENT_TYPES.map((v) => ({ value: v, label: EMPLOYMENT_LABELS[v] }))}
      error={errors.employmentType}
      disabled={disabled}
    />
    <Choice<WorkArrangement>
      testID="jobEditor.workArrangement"
      label="Work arrangement *"
      value={form.workArrangement}
      onChange={(v) => setForm((f) => ({ ...f, workArrangement: v }))}
      options={WORK_ARRANGEMENTS.map((v) => ({ value: v, label: ARRANGEMENT_LABELS[v] }))}
      error={errors.workArrangement}
      disabled={disabled}
    />
    <TextField
      testID="jobEditor.schedule"
      label="Schedule *"
      value={form.schedule}
      onChangeText={set("schedule")}
      placeholder="e.g. Weekends, 8:00–12:00"
      error={errors.schedule}
      maxLength={500}
      editable={!disabled}
    />
    <SlotPicker
      testID="jobEditor.slots"
      label="Working days and times"
      value={form.slots}
      onChange={(v) => setForm((f) => ({ ...f, slots: v }))}
      hint="Optional. Students can filter jobs by these. Keep the schedule text above too."
      disabled={disabled}
    />
    <TextField
      testID="jobEditor.deadline"
      label="Deadline *"
      value={form.deadline}
      onChangeText={set("deadline")}
      placeholder="YYYY-MM-DD"
      hint="Applications close at 23:59 Vietnam time (UTC+7) on this day."
      error={errors.deadline}
      editable={!disabled}
    />
    <Choice<PayPeriod>
      testID="jobEditor.payPeriod"
      label="Salary is paid"
      value={form.payPeriod}
      onChange={(v) => setForm((f) => ({ ...f, payPeriod: v }))}
      options={PAY_PERIODS.map((v) => ({ value: v, label: PAY_PERIOD_LABELS[v] }))}
      disabled={disabled}
    />
    <View className="flex-row">
      <View className="mr-2 flex-1">
        <TextField
          testID="jobEditor.salaryMin"
          label={`Salary min (${salaryUnit(form.payPeriod)})`}
          value={form.salaryMin}
          onChangeText={set("salaryMin")}
          keyboardType="number-pad"
          error={errors.salaryMin}
          editable={!disabled}
        />
      </View>
      <View className="ml-2 flex-1">
        <TextField
          testID="jobEditor.salaryMax"
          label={`Salary max (${salaryUnit(form.payPeriod)})`}
          value={form.salaryMax}
          onChangeText={set("salaryMax")}
          keyboardType="number-pad"
          error={errors.salaryMax}
          editable={!disabled}
        />
      </View>
    </View>
    <Text className="mb-4 text-xs text-muted">* Required to publish. A draft can be saved incomplete.</Text>
    </>
  );
}
