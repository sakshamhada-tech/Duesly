export type Greeting = "Good morning" | "Good afternoon" | "Good evening";

/** Greeting for an hour of the day (0–23). */
export function greetingFor(hour: number): Greeting {
  if (hour >= 5 && hour <= 11) return "Good morning";
  if (hour >= 12 && hour <= 16) return "Good afternoon";
  return "Good evening";
}
