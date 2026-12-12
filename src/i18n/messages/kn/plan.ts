import type { Shape } from "../types";
import type en from "../en/plan";

const plan: Shape<typeof en> = {
  unit: {
    day: { one: "{count} ದಿನ", other: "{count} ದಿನಗಳು" },
    week: { one: "{count} ವಾರ", other: "{count} ವಾರಗಳು" },
    month: { one: "{count} ತಿಂಗಳು", other: "{count} ತಿಂಗಳುಗಳು" },
    year: { one: "{count} ವರ್ಷ", other: "{count} ವರ್ಷಗಳು" },
  },
  classPack: "{classes} ಕ್ಲಾಸ್‌ಗಳು, {duration} ಮಾನ್ಯ",
  endsOn: "{date} ರಂದು ಮುಕ್ತಾಯ",
  classesLeft: { one: "{count} ಕ್ಲಾಸ್ ಬಾಕಿ", other: "{count} ಕ್ಲಾಸ್‌ಗಳು ಬಾಕಿ" },
  noPlan: "ಪ್ಲಾನ್ ಇಲ್ಲ",
  erasedMember: "ಅಳಿಸಲಾದ ಸದಸ್ಯ",
};
export default plan;
