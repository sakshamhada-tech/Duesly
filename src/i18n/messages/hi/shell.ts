import type { Shape } from "../types";
import type en from "../en/shell";

const shell: Shape<typeof en> = {
  home: "होम",
  members: "सदस्य",
  attendance: "हाज़िरी",
  settings: "सेटिंग्स",
  mainNav: "मुख्य",
  add: "जोड़ें",
  closeAddMenu: "जोड़ने का मेनू बंद करें",
  closeMenu: "मेनू बंद करें",
  addMember: "सदस्य जोड़ें",
  importMembers: "सदस्य आयात करें",
  recordPayment: "भुगतान दर्ज करें",
};
export default shell;
