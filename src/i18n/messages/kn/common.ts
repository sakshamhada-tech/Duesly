import type { Shape } from "../types";
import type en from "../en/common";

const common: Shape<typeof en> = {
  language: "ಭಾಷೆ",
  chooseLanguage: "ಭಾಷೆ ಆಯ್ಕೆಮಾಡಿ",
  appearance: "ನೋಟ",
  theme: { system: "ಸಿಸ್ಟಮ್", light: "ಲೈಟ್", dark: "ಡಾರ್ಕ್", darkTheme: "ಡಾರ್ಕ್ ಥೀಮ್" },
  backTo: "{page} ಗೆ ಹಿಂತಿರುಗಿ",
  loading: "ಲೋಡ್ ಆಗುತ್ತಿದೆ",
  terms: "ನಿಯಮಗಳು",
  privacy: "ಗೌಪ್ಯತೆ",
  privacyPolicy: "ಗೌಪ್ಯತಾ ನೀತಿ",
  refunds: "ಮರುಪಾವತಿ",
};
export default common;
