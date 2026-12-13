const remind = {
  pageTitle: "Remind today",
  title: "Remind today",
  empty: "Nobody needs a reminder right now. Nice work!",
  reason: {
    endsIn: { one: "Ends in {count} day", other: "Ends in {count} days" },
    endsToday: "Ends today",
    endedToday: "Ended today",
    overdue: { one: "Overdue {count} day", other: "Overdue {count} days" },
    classesLeft: { one: "{count} class left", other: "{count} classes left" },
  },
  button: {
    send: "Send",
    sent: "Sent",
    openWhatsApp: "Open WhatsApp",
    openAgain: "Open again",
    noLongerDue: "No reminder needed — already renewed or up to date",
    openChat: "Open chat",
    alreadySent: "Already sent",
    sendAgain: "Send again",
  },
  errors: {
    membershipNotFound: "We could not find that membership.",
    invalidReminder: "That reminder is not valid.",
    noPhone: "This member has no phone number.",
    noPlan: "This member has no current plan to remind about.",
  },
};
export default remind;
