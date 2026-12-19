import type { Shape } from "../types";
import type en from "../en/signin";

const signin: Shape<typeof en> = {
  pageTitle: "साइन इन",
  metaDescription: "सदस्यताओं का हिसाब रखें और एक टैप में WhatsApp पर नवीनीकरण रिमाइंडर भेजें।",
  badge: "₹199/महीना, पहला महीना मुफ़्त · जिम, लाइब्रेरी, स्टूडियो और भी बहुत कुछ के लिए",
  headlineBefore: "अब कोई",
  headlineAccent: "नवीनीकरण",
  headlineAfter: "नहीं छूटेगा।",
  lead: "अपने जिम, लाइब्रेरी या स्टूडियो की सदस्यताओं का हिसाब रखें और एक टैप में WhatsApp रिमाइंडर भेजें।",
  agreeBefore: "आगे बढ़कर आप हमारी",
  agreeAnd: "और",
  phoneFooter: "₹199/महीना, पहला महीना मुफ़्त · आपका डेटा निजी रहता है",
  stats: { overdue: "बकाया", dueSoon: "जल्द देय", collected: "प्राप्त" },
  benefits: {
    glance: "एक नज़र में देखें किसका बकाया है या किसकी सदस्यता जल्द ख़त्म हो रही है",
    whatsapp: "एक टैप में WhatsApp पर रिमाइंडर भेजें",
    record: "भुगतान, क्लास पैक और हाज़िरी दर्ज करें",
  },
  cards: {
    dueTitle: "देखें किसका देय है",
    dueBody: "बकाया और जल्द ख़त्म होने वाली सदस्यताएँ, एक नज़र में।",
    remindTitle: "WhatsApp पर याद दिलाएँ",
    remindBody: "तैयार संदेश, आपके अपने नंबर से।",
    collectedTitle: "जानें कितना आया",
    collectedBody: "भुगतान, क्लास पैक और हाज़िरी।",
    thisMonth: "इस महीने",
    statusDueSoon: "जल्द देय",
    statusOverdue: "बकाया",
    statusActive: "सक्रिय",
    sampleMessage: "नमस्ते राहुल 👋 Iron Temple Gym में आपका मासिक प्लान 15 दिसंबर को ख़त्म हो रहा है। कभी भी नवीनीकरण करें: UPI से ₹1,500।",
  },
  google: { continue: "Google से जारी रखें", opening: "Google खुल रहा है…", failed: "Google से संपर्क नहीं हो सका। कृपया फिर से कोशिश करें।" },
  errors: {
    provider: "Google साइन-इन रद्द हुआ या अस्वीकार किया गया। कृपया फिर से कोशिश करें।",
    verifierMissing:
      "साइन इन उसी ब्राउज़र में पूरा होना चाहिए जिसमें शुरू हुआ था। कृपया इसी पेज से फिर शुरू करें, और देखें कि कुकीज़ की अनुमति हो।",
    demo: "डेमो शुरू नहीं हो पाया। कृपया एक मिनट बाद फिर कोशिश करें।",
    demoBusy: "डेमो अभी व्यस्त है। कृपया थोड़ी देर बाद कोशिश करें।",
    demoExpired: "वह डेमो खत्म हो गया। कभी भी नया डेमो शुरू करें।",
    default: "साइन इन नहीं हो पाया। कृपया फिर से कोशिश करें।",
    code: "त्रुटि कोड: {code}",
  },
  dev: { only: "केवल डेवलपमेंट के लिए", email: "ईमेल", password: "पासवर्ड", submit: "डेव साइन इन" },
};
export default signin;
