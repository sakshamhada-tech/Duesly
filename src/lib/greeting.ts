export type Greeting = "morning" | "afternoon" | "evening";

/** Part of the day for an hour (0–23); the text is `home.greeting.<part>`. */
export function greetingFor(hour: number): Greeting {
  if (hour >= 5 && hour <= 11) return "morning";
  if (hour >= 12 && hour <= 16) return "afternoon";
  return "evening";
}
