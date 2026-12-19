import type { Shape } from "../types";
import type en from "../en/demo";

const demo: Shape<typeof en> = {
  tryDemo: "डेमो आज़माएँ, साइन इन ज़रूरी नहीं",
  starting: "डेमो खुल रहा है…",
  checking: "डेमो से पहले एक छोटी जाँच…",
  banner: "यह सैंपल सदस्यों वाला डेमो है।",
  reset: "डेमो रीसेट करें",
  resetConfirm: "डेमो को शुरुआत जैसा कर दें?",
  startReal: "असली खाता शुरू करें →",
  resetWait: "डेमो अभी-अभी रीसेट हुआ है। कुछ सेकंड बाद फिर कोशिश करें।",
  resetFailed: "डेमो रीसेट नहीं हो पाया। कृपया फिर कोशिश करें।",
};
export default demo;
