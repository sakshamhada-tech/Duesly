import type { SettingsState } from "./actions";

export function SaveStatus({ state }: { state: SettingsState }) {
  if (state.error)
    return (
      <p role="alert" className="text-sm text-destructive">
        {state.error}
      </p>
    );
  if (state.saved) return <p role="status" className="text-sm text-status-active-fg">Saved</p>;
  return null;
}
