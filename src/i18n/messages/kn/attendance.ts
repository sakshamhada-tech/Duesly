import type { Shape } from "../types";
import type en from "../en/attendance";

const attendance: Shape<typeof en> = {
  pageTitle: "ಹಾಜರಾತಿ",
  title: "ಹಾಜರಾತಿ",
  date: "ದಿನಾಂಕ",
  search: "ಹುಡುಕಿ",
  searchPlaceholder: "ಹೆಸರು ಅಥವಾ ಫೋನ್",
  show: "ತೋರಿಸಿ",
  today: "ಇಂದು",
  empty: "ಈ ಹುಡುಕಾಟದಲ್ಲಿ ಹಾಜರಾತಿ ಹಾಕಲು ಯಾವುದೇ ಸದಸ್ಯರಿಲ್ಲ.",
  marked: "✓ ಹಾಕಲಾಗಿದೆ",
  markAttended: "ಹಾಜರಾತಿ ಹಾಕಿ",
  result: {
    marked: "ಹಾಜರಾತಿ ಹಾಕಲಾಗಿದೆ.",
    alreadyMarked: "ಇಂದಿನ ಹಾಜರಾತಿ ಈಗಾಗಲೇ ಹಾಕಲಾಗಿದೆ.",
    classesLeft: { one: "{count} ಕ್ಲಾಸ್ ಬಾಕಿ.", other: "{count} ಕ್ಲಾಸ್‌ಗಳು ಬಾಕಿ." },
  },
  blocked: {
    dialogLabel: "ಹಾಜರಾತಿ ಹಾಕಲು ಆಗುವುದಿಲ್ಲ",
    beforePackStart: "ಈ ದಿನಾಂಕ ನವೀಕರಿಸಿದ ಪ್ಯಾಕ್ ಶುರುವಾಗುವ ಮೊದಲಿನದು. ಇಂದಿನಿಂದ ಹಾಜರಾತಿ ಹಾಕಿ, ಅಥವಾ ಪ್ಯಾಕ್‌ನ ಆರಂಭ ದಿನಾಂಕ ಬದಲಿಸಿ.",
    packUsedUp: "ಪ್ಯಾಕ್ ಮುಗಿದಿದೆ — ಈಗ ನವೀಕರಿಸುವಿರಾ?",
    expired: "ಸದಸ್ಯತ್ವ ಮುಗಿದಿದೆ — ಈಗ ನವೀಕರಿಸುವಿರಾ?",
    noMembership: "ಸಕ್ರಿಯ ಸದಸ್ಯತ್ವ ಇಲ್ಲ — ಮೊದಲು ಪಾವತಿ ದಾಖಲಿಸಿ",
    openMember: "ಸದಸ್ಯರನ್ನು ತೆರೆಯಿರಿ",
    renewNow: "ಈಗ ನವೀಕರಿಸಿ",
    recordPayment: "ಪಾವತಿ ದಾಖಲಿಸಿ",
    close: "ಮುಚ್ಚಿ",
  },
  errors: {
    invalidDate: "ದಯವಿಟ್ಟು ಸರಿಯಾದ ದಿನಾಂಕ ಆಯ್ಕೆಮಾಡಿ",
    checkDetails: "ದಯವಿಟ್ಟು ವಿವರಗಳನ್ನು ಪರಿಶೀಲಿಸಿ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
    futureDate: "ಮುಂದಿನ ದಿನಾಂಕಕ್ಕೆ ಹಾಜರಾತಿ ಹಾಕಲು ಆಗುವುದಿಲ್ಲ.",
    recordNotFound: "ಆ ದಾಖಲೆ ಸಿಗಲಿಲ್ಲ.",
    undoSameDay: "ಹಾಜರಾತಿ ಹಾಕಿದ ದಿನವೇ ಮಾತ್ರ ಅದನ್ನು ರದ್ದುಮಾಡಬಹುದು.",
    alreadyRemoved: "ಆ ಹಾಜರಾತಿಯನ್ನು ಈಗಾಗಲೇ ತೆಗೆದುಹಾಕಲಾಗಿದೆ.",
  },
};
export default attendance;
