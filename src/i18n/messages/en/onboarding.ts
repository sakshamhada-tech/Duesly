const onboarding = {
  pageTitle: "Set up your business",
  step: "Step {step} of 4",
  types: { gym: "Gym", library: "Library", yoga: "Yoga", dance: "Dance", other: "Other" },
  about: {
    title: "Tell us about your business",
    name: "Business name",
    kind: "What kind of business is it?",
  },
  plans: {
    title: "Your plans",
    intro: "We added the usual plans for this kind of business. Change the prices to match yours.",
    price: "{plan} price",
  },
  pay: {
    title: "How do members pay you?",
    intro: "Your UPI ID goes into reminder messages so members can pay quickly. You can skip this and add it later.",
    upi: "UPI ID",
  },
  members: {
    title: "Add your members",
    intro: "Bring in your existing members from a spreadsheet, or add them later from the Members tab.",
    import: "Import from a spreadsheet",
  },
  continue: "Continue",
  settingUp: "Setting up…",
  skipForNow: "Skip for now",
  skip: "Skip",
  back: "Back",
  errors: {
    name: "Please enter your business name.",
    price: "Please enter a valid price for every plan, like 1500.",
    nameRequired: "Please enter your business name",
    checkDetails: "Please check the details and try again.",
    signIn: "Please sign in again.",
    failed: "We could not set up your business. Please try again.",
  },
};
export default onboarding;
