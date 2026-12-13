import type { Shape } from "../types";
import type en from "../en/remind";

const remind: Shape<typeof en> = {
  pageTitle: "आज याद दिलाएँ",
  title: "आज याद दिलाएँ",
  empty: "अभी किसी को रिमाइंडर की ज़रूरत नहीं है। बढ़िया!",
  reason: {
    endsIn: { one: "{count} दिन में ख़त्म", other: "{count} दिन में ख़त्म" },
    endsToday: "आज ख़त्म हो रहा है",
    endedToday: "आज ख़त्म हुआ",
    overdue: { one: "{count} दिन से बकाया", other: "{count} दिन से बकाया" },
    classesLeft: { one: "{count} क्लास बाकी", other: "{count} क्लास बाकी" },
  },
  button: {
    send: "भेजें",
    sent: "भेजा गया",
    openWhatsApp: "WhatsApp खोलें",
    openAgain: "फिर से खोलें",
    noLongerDue: "रिमाइंडर की ज़रूरत नहीं — नवीनीकरण हो चुका है या सब ठीक है",
    openChat: "चैट खोलें",
    alreadySent: "पहले ही भेजा जा चुका है",
    sendAgain: "फिर से भेजें",
  },
  errors: {
    membershipNotFound: "हमें वह सदस्यता नहीं मिली।",
    invalidReminder: "यह रिमाइंडर मान्य नहीं है।",
    noPhone: "इस सदस्य का फ़ोन नंबर नहीं है।",
    noPlan: "इस सदस्य का कोई मौजूदा प्लान नहीं है जिसकी याद दिलाई जाए।",
  },
};
export default remind;
