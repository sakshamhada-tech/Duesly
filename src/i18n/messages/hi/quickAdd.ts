import type { Shape } from "../types";
import type en from "../en/quickAdd";

const quickAdd: Shape<typeof en> = {
  pageTitle: "जल्दी जोड़ें",
  link: "जल्दी जोड़ें",
  title: "सदस्य जल्दी जोड़ें",
  lead: "अपना रजिस्टर एक-एक पंक्ति में लिखें। अगले खाने पर जाने के लिए Enter दबाएँ; नई पंक्ति अपने-आप आ जाती है।",
  name: "नाम",
  phone: "फ़ोन",
  plan: "प्लान",
  lastPaid: "आखिरी भुगतान",
  noPlan: "कोई प्लान नहीं",
  nameLabel: "नाम, पंक्ति {row}",
  phoneLabel: "फ़ोन, पंक्ति {row}",
  planLabel: "प्लान, पंक्ति {row}",
  lastPaidLabel: "आखिरी भुगतान, पंक्ति {row}",
  save: { one: "{count} सदस्य सेव करें", other: "{count} सदस्य सेव करें" },
  saving: "सेव हो रहा है…",
  saved: { one: "{count} सदस्य सेव हुआ।", other: "{count} सदस्य सेव हुए।" },
  seeMembers: "सदस्य देखें",
  stillHere: "जिन पंक्तियों में समस्या है वे यहीं हैं। उन्हें ठीक करके फिर सेव करें।",
};
export default quickAdd;
