import type { Shape } from "../types";
import type en from "../en/home";

const home: Shape<typeof en> = {
  pageTitle: "होम",
  greeting: { morning: "सुप्रभात", afternoon: "नमस्ते", evening: "शुभ संध्या" },
  remindToday: "आज याद दिलाएँ",
  sendReminders: "रिमाइंडर भेजें →",
  tiles: { overdue: "बकाया", dueSoon: "जल्द देय", active: "सक्रिय", lapsed: "लैप्स" },
  collectedThisMonth: "इस महीने प्राप्त",
  payments: { one: "{count} भुगतान", other: "{count} भुगतान" },
};
export default home;
