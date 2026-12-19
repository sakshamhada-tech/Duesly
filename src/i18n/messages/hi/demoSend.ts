import type { Shape } from "../types";
import type en from "../en/demoSend";

const demoSend: Shape<typeof en> = {
  title: "WhatsApp पर रिमाइंडर आते हुए देखें",
  lead: "अपना नंबर लिखें, या जिम मालिक का। फिर इस डेमो का हर Send बटन उसी चैट को रिमाइंडर के साथ खोलेगा।",
  label: "आपका WhatsApp नंबर",
  save: "यह नंबर इस्तेमाल करें",
  saving: "सेव हो रहा है…",
  saved: "डेमो रिमाइंडर अब आपकी चैट खोलेंगे: {phone}",
  change: "नंबर बदलें",
  failed: "नंबर सेव नहीं हो पाया। कृपया फिर कोशिश करें।",
};
export default demoSend;
