import type { Shape } from "../types";
import type en from "../en/status";

const status: Shape<typeof en> = {
  active: "ಸಕ್ರಿಯ",
  due_soon: "ಶೀಘ್ರದಲ್ಲಿ ದೇಯ",
  overdue: "ಬಾಕಿ",
  lapsed: "ಲ್ಯಾಪ್ಸ್",
  no_plan: "ಪ್ಲಾನ್ ಇಲ್ಲ",
  renewed: "ನವೀಕರಿಸಲಾಗಿದೆ",
};
export default status;
