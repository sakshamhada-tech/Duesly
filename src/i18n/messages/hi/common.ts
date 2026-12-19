import type { Shape } from "../types";
import type en from "../en/common";

const common: Shape<typeof en> = {
  language: "भाषा",
  chooseLanguage: "भाषा चुनें",
  appearance: "रूप",
  theme: { system: "सिस्टम", light: "लाइट", dark: "डार्क", darkTheme: "डार्क थीम" },
  backTo: "{page} पर वापस जाएँ",
  loading: "लोड हो रहा है",
  terms: "शर्तें",
  privacy: "गोपनीयता",
  privacyPolicy: "गोपनीयता नीति",
  refunds: "रिफ़ंड",
};
export default common;
