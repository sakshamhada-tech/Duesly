import type { Shape } from "../types";
import type en from "../en/home";

const home: Shape<typeof en> = {
  pageTitle: "ಮುಖಪುಟ",
  greeting: { morning: "ಶುಭೋದಯ", afternoon: "ಶುಭ ಮಧ್ಯಾಹ್ನ", evening: "ಶುಭ ಸಂಜೆ" },
  remindToday: "ಇಂದು ನೆನಪಿಸಿ",
  sendReminders: "ಜ್ಞಾಪನೆ ಕಳುಹಿಸಿ →",
  tiles: { overdue: "ಬಾಕಿ", dueSoon: "ಶೀಘ್ರದಲ್ಲಿ ದೇಯ", active: "ಸಕ್ರಿಯ", lapsed: "ಲ್ಯಾಪ್ಸ್" },
  collectedThisMonth: "ಈ ತಿಂಗಳ ಸಂಗ್ರಹ",
  payments: { one: "{count} ಪಾವತಿ", other: "{count} ಪಾವತಿಗಳು" },
};
export default home;
