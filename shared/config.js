// EUPHONIC2K27 — SINGLE SOURCE OF TRUTH CONFIG
// Edit fest name, UPI ID, categories, or Firebase keys here.
// Both web/ and admin/ read this file automatically.

window.EUPHONIC_CONFIG = {
  fest: {
    name: "Euphonic2k27",
    tagline: "College Fest 2027",
    footer: "Euphonic2k27 · Organised with love",
    upiId: "yourcommittee@upi",
    payeeName: "Euphonic2k27",
    currency: "₹"
  },

  firebase: {
    apiKey: "AIzaSyDoZ0vm4p17bcyU0qvrQwLrgH-DKm46M7o",
    authDomain: "euphonic2k27.firebaseapp.com",
    projectId: "euphonic2k27",
    appId: "1:876244310695:web:cf73bc968a1ccb3a461982"
  },

  // Theme tokens — swap hex codes anytime without touching HTML/JS logic
  theme: {
    web: {
      bg: "#FAF5E9",
      ink: "#132A1E",
      muted: "#4A6155",
      accent: "#009B4D",
      cta: "#FFCC00",
      ctaInk: "#1B241E",
      line: "#DDD4C0",
      surface: "#FFFDF8",
      soft: "#E3F3EA"
    },
    admin: {
      bg: "#FFFFFF",
      ink: "#24041E",
      muted: "#5C4658",
      accent: "#4F0341",
      cta: "#4F0341",
      ctaInk: "#FFFFFF",
      line: "#E6D8E3",
      surface: "#FFFFFF",
      soft: "#F6EEF4"
    }
  },

  // Categories used across search, filters, event forms, and card artwork
  categories: [
    { name: "Cultural", icon: "♫", tint: "#E3F3EA" },
    { name: "Technical", icon: "⌘", tint: "#EBF2E4" },
    { name: "Sports", icon: "♜", tint: "#FFF2CC" },
    { name: "Literary", icon: "✎", tint: "#F4EFE2" },
    { name: "Art", icon: "✿", tint: "#FDEFB2" },
    { name: "Gaming", icon: "✥", tint: "#DCEFE5" },
    { name: "Special passes", icon: "★", tint: "#FFE484" }
  ],

  // Optional link from admin header back to participant site
  publicSiteUrl: "../web/index.html"
};
