import type { Shape } from "../types";
import type en from "../en/plan";

const plan: Shape<typeof en> = {
  unit: {
    day: { one: "{count} दिन", other: "{count} दिन" },
    week: { one: "{count} हफ़्ता", other: "{count} हफ़्ते" },
    month: { one: "{count} महीना", other: "{count} महीने" },
    year: { one: "{count} साल", other: "{count} साल" },
  },
  classPack: "{classes} क्लास, {duration} के लिए मान्य",
  endsOn: "{date} को ख़त्म",
  classesLeft: { one: "{count} क्लास बाकी", other: "{count} क्लास बाकी" },
  noPlan: "कोई प्लान नहीं",
  erasedMember: "मिटाया गया सदस्य",
};
export default plan;
