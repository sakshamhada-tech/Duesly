import type { Shape } from "../types";
import type en from "../en/demo";

const demo: Shape<typeof en> = {
  tryDemo: "ಡೆಮೊ ಪ್ರಯತ್ನಿಸಿ, ಸೈನ್ ಇನ್ ಬೇಕಿಲ್ಲ",
  starting: "ಡೆಮೊ ತೆರೆಯುತ್ತಿದೆ…",
  checking: "ಡೆಮೊ ಮೊದಲು ಒಂದು ಸಣ್ಣ ಪರಿಶೀಲನೆ…",
  banner: "ಇದು ಮಾದರಿ ಸದಸ್ಯರಿರುವ ಡೆಮೊ.",
  reset: "ಡೆಮೊ ಮರುಹೊಂದಿಸಿ",
  resetConfirm: "ಡೆಮೊವನ್ನು ಆರಂಭದಂತೆ ಮಾಡಬೇಕೆ?",
  startReal: "ನಿಜವಾಗಿ ಪ್ರಾರಂಭಿಸಿ →",
  resetWait: "ಡೆಮೊ ಈಗಷ್ಟೇ ಮರುಹೊಂದಿಸಲಾಗಿದೆ. ಕೆಲವು ಸೆಕೆಂಡುಗಳ ನಂತರ ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
  resetFailed: "ಡೆಮೊ ಮರುಹೊಂದಿಸಲಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಪ್ರಯತ್ನಿಸಿ.",
};
export default demo;
