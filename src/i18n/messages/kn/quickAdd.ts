import type { Shape } from "../types";
import type en from "../en/quickAdd";

const quickAdd: Shape<typeof en> = {
  pageTitle: "ತ್ವರಿತ ಸೇರ್ಪಡೆ",
  link: "ತ್ವರಿತ ಸೇರ್ಪಡೆ",
  title: "ಸದಸ್ಯರನ್ನು ತ್ವರಿತವಾಗಿ ಸೇರಿಸಿ",
  lead: "ನಿಮ್ಮ ರಿಜಿಸ್ಟರ್ ಅನ್ನು ಸಾಲು ಸಾಲಾಗಿ ಬರೆಯಿರಿ. ಮುಂದಿನ ಪೆಟ್ಟಿಗೆಗೆ ಹೋಗಲು Enter ಒತ್ತಿ; ಹೊಸ ಸಾಲು ತಾನಾಗಿ ಬರುತ್ತದೆ.",
  name: "ಹೆಸರು",
  phone: "ಫೋನ್",
  plan: "ಪ್ಲಾನ್",
  lastPaid: "ಕೊನೆಯ ಪಾವತಿ",
  noPlan: "ಪ್ಲಾನ್ ಇಲ್ಲ",
  nameLabel: "ಹೆಸರು, ಸಾಲು {row}",
  phoneLabel: "ಫೋನ್, ಸಾಲು {row}",
  planLabel: "ಪ್ಲಾನ್, ಸಾಲು {row}",
  lastPaidLabel: "ಕೊನೆಯ ಪಾವತಿ, ಸಾಲು {row}",
  save: { one: "{count} ಸದಸ್ಯರನ್ನು ಉಳಿಸಿ", other: "{count} ಸದಸ್ಯರನ್ನು ಉಳಿಸಿ" },
  saving: "ಉಳಿಸಲಾಗುತ್ತಿದೆ…",
  saved: { one: "{count} ಸದಸ್ಯರನ್ನು ಉಳಿಸಲಾಗಿದೆ.", other: "{count} ಸದಸ್ಯರನ್ನು ಉಳಿಸಲಾಗಿದೆ." },
  seeMembers: "ಸದಸ್ಯರನ್ನು ನೋಡಿ",
  stillHere: "ಸಮಸ್ಯೆ ಇರುವ ಸಾಲುಗಳು ಇಲ್ಲೇ ಇವೆ. ಸರಿಪಡಿಸಿ ಮತ್ತೆ ಉಳಿಸಿ.",
};
export default quickAdd;
