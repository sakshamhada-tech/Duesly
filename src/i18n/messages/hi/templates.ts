import type { Shape } from "../types";
import type en from "../en/templates";

const templates: Shape<typeof en> = {
  title: "मैसेज टेम्पलेट",
  intro: "ये वो WhatsApp मैसेज हैं जिनसे “आज याद दिलाएँ” पेज भरा जाता है। इनका इस्तेमाल करें: {name}, {business}, {plan}, {end_date}, {amount}, {upi} और {classes_left}।",
  fields: { expiring: "जल्द ख़त्म होने का मैसेज", overdue: "बकाया मैसेज", lowClasses: "कम क्लास का मैसेज" },
  preview: "एक नमूना सदस्य के साथ झलक",
  sampleName: "प्रिया",
  samplePlan: "मासिक",
  reset: "डिफ़ॉल्ट पर लौटाएँ",
  save: "टेम्पलेट सेव करें",
  names: { expiring: "जल्द ख़त्म होने वाला", overdue: "बकाया", lowClasses: "कम क्लास वाला" },
  empty: "{label} टेम्पलेट खाली नहीं हो सकता",
  tooLong: "{label} टेम्पलेट बहुत लंबा है",
};
export default templates;
