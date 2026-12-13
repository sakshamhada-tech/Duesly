import type { Shape } from "../types";
import type en from "../en/status";

const status: Shape<typeof en> = {
  active: "सक्रिय",
  due_soon: "जल्द देय",
  overdue: "बकाया",
  lapsed: "लैप्स",
  no_plan: "कोई प्लान नहीं",
  renewed: "रिन्यू हुआ",
};
export default status;
