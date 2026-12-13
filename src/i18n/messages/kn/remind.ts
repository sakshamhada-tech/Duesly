import type { Shape } from "../types";
import type en from "../en/remind";

const remind: Shape<typeof en> = {
  pageTitle: "ಇಂದು ನೆನಪಿಸಿ",
  title: "ಇಂದು ನೆನಪಿಸಿ",
  empty: "ಈಗ ಯಾರಿಗೂ ಜ್ಞಾಪನೆ ಬೇಕಿಲ್ಲ. ಒಳ್ಳೆಯ ಕೆಲಸ!",
  reason: {
    endsIn: { one: "{count} ದಿನದಲ್ಲಿ ಮುಕ್ತಾಯ", other: "{count} ದಿನಗಳಲ್ಲಿ ಮುಕ್ತಾಯ" },
    endsToday: "ಇಂದು ಮುಕ್ತಾಯ",
    endedToday: "ಇಂದು ಮುಗಿಯಿತು",
    overdue: { one: "{count} ದಿನದಿಂದ ಬಾಕಿ", other: "{count} ದಿನಗಳಿಂದ ಬಾಕಿ" },
    classesLeft: { one: "{count} ಕ್ಲಾಸ್ ಬಾಕಿ", other: "{count} ಕ್ಲಾಸ್‌ಗಳು ಬಾಕಿ" },
  },
  button: {
    send: "ಕಳುಹಿಸಿ",
    sent: "ಕಳುಹಿಸಲಾಗಿದೆ",
    openWhatsApp: "WhatsApp ತೆರೆಯಿರಿ",
    openAgain: "ಮತ್ತೆ ತೆರೆಯಿರಿ",
    noLongerDue: "ಜ್ಞಾಪನೆ ಬೇಕಿಲ್ಲ — ಈಗಾಗಲೇ ನವೀಕರಿಸಲಾಗಿದೆ ಅಥವಾ ಬಾಕಿ ಇಲ್ಲ",
    openChat: "ಚಾಟ್ ತೆರೆಯಿರಿ",
    alreadySent: "ಈಗಾಗಲೇ ಕಳುಹಿಸಲಾಗಿದೆ",
    sendAgain: "ಮತ್ತೆ ಕಳುಹಿಸಿ",
  },
  errors: {
    membershipNotFound: "ಆ ಸದಸ್ಯತ್ವ ಸಿಗಲಿಲ್ಲ.",
    invalidReminder: "ಈ ಜ್ಞಾಪನೆ ಮಾನ್ಯವಲ್ಲ.",
    noPhone: "ಈ ಸದಸ್ಯರ ಫೋನ್ ನಂಬರ್ ಇಲ್ಲ.",
    noPlan: "ಈ ಸದಸ್ಯರಿಗೆ ನೆನಪಿಸಲು ಯಾವುದೇ ಪ್ರಸ್ತುತ ಪ್ಲಾನ್ ಇಲ್ಲ.",
  },
};
export default remind;
