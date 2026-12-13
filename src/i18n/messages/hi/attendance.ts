import type { Shape } from "../types";
import type en from "../en/attendance";

const attendance: Shape<typeof en> = {
  pageTitle: "हाज़िरी",
  title: "हाज़िरी",
  date: "तारीख़",
  search: "खोजें",
  searchPlaceholder: "नाम या फ़ोन",
  show: "दिखाएँ",
  today: "आज",
  empty: "इस खोज में हाज़िरी लगाने के लिए कोई सदस्य नहीं है।",
  marked: "✓ लग गई",
  markAttended: "हाज़िरी लगाएँ",
  result: {
    marked: "हाज़िरी लग गई।",
    alreadyMarked: "आज की हाज़िरी पहले ही लग चुकी है।",
    classesLeft: { one: "{count} क्लास बाकी।", other: "{count} क्लास बाकी।" },
  },
  blocked: {
    dialogLabel: "हाज़िरी नहीं लग सकती",
    beforePackStart: "यह तारीख़ नए पैक के शुरू होने से पहले की है। आज से हाज़िरी लगाएँ, या पैक की शुरुआत की तारीख़ बदलें।",
    packUsedUp: "पैक ख़त्म हो गया — अभी नवीनीकरण करें?",
    expired: "सदस्यता ख़त्म हो गई — अभी नवीनीकरण करें?",
    noMembership: "कोई सक्रिय सदस्यता नहीं — पहले भुगतान दर्ज करें",
    openMember: "सदस्य खोलें",
    renewNow: "अभी नवीनीकरण करें",
    recordPayment: "भुगतान दर्ज करें",
    close: "बंद करें",
  },
  errors: {
    invalidDate: "कृपया सही तारीख़ चुनें",
    checkDetails: "कृपया जानकारी जाँचें और फिर से कोशिश करें।",
    futureDate: "आप आने वाली तारीख़ की हाज़िरी नहीं लगा सकते।",
    recordNotFound: "हमें वह रिकॉर्ड नहीं मिला।",
    undoSameDay: "हाज़िरी उसी दिन हटाई जा सकती है जिस दिन लगाई गई थी।",
    alreadyRemoved: "वह हाज़िरी पहले ही हटाई जा चुकी है।",
  },
};
export default attendance;
