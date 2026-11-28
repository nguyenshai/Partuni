/** One choice in a picker (value sent to the API, label shown to the user). */
export interface Option<T extends string> {
  value: T;
  label: string;
}