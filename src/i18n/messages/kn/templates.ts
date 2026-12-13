import type { Shape } from "../types";
import type en from "../en/templates";

const templates: Shape<typeof en> = {
  title: "ಸಂದೇಶ ಟೆಂಪ್ಲೇಟ್‌ಗಳು",
  intro: "ಇವು “ಇಂದು ನೆನಪಿಸಿ” ಪುಟದಲ್ಲಿ ತುಂಬಲಾಗುವ WhatsApp ಸಂದೇಶಗಳು. ಇವುಗಳನ್ನು ಬಳಸಿ: {name}, {business}, {plan}, {end_date}, {amount}, {upi} ಮತ್ತು {classes_left}.",
  fields: { expiring: "ಶೀಘ್ರದಲ್ಲಿ ಮುಗಿಯುವ ಸಂದೇಶ", overdue: "ಬಾಕಿ ಸಂದೇಶ", lowClasses: "ಕಡಿಮೆ ಕ್ಲಾಸ್ ಸಂದೇಶ" },
  preview: "ಮಾದರಿ ಸದಸ್ಯರೊಂದಿಗೆ ಮುನ್ನೋಟ",
  sampleName: "ಪ್ರಿಯಾ",
  samplePlan: "ಮಾಸಿಕ",
  reset: "ಡೀಫಾಲ್ಟ್‌ಗೆ ಮರುಹೊಂದಿಸಿ",
  save: "ಟೆಂಪ್ಲೇಟ್‌ಗಳನ್ನು ಉಳಿಸಿ",
  names: { expiring: "ಶೀಘ್ರದಲ್ಲಿ ಮುಗಿಯುವ", overdue: "ಬಾಕಿ", lowClasses: "ಕಡಿಮೆ ಕ್ಲಾಸ್" },
  empty: "{label} ಟೆಂಪ್ಲೇಟ್ ಖಾಲಿ ಇರಬಾರದು",
  tooLong: "{label} ಟೆಂಪ್ಲೇಟ್ ತುಂಬಾ ಉದ್ದವಾಗಿದೆ",
};
export default templates;
