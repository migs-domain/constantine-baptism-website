export interface TimelineItem {
  time: string;
  title: string;
  description: string;
}

export interface Godparent {
  name: string;
  role: "Ninong" | "Ninang";
  note?: string;
}

export const SITE_CONFIG = {
  projectTitle: "A Blessed Beginning",
  tagline: "Our Little One's Journey of Faith, Love & Memories",
  baby: {
    firstName: "Constantine",
    fullName: "Constantine Bordaje Pabriaga",
    portraitUrl: "/images/baby-portrait.svg",
  },
  parents: {
    names: "Miguelito & Kristel",
    personalMessage:
      "With grateful hearts, we invite you to witness and celebrate the Holy Baptism of our beloved son, Constantine. Your prayers, presence, and love mean the world to us as we welcome him into a life of faith, grace, and cherished family memories.",
  },
  bibleVerse: {
    reference: "Matthew 19:14",
    text: "Let the little children come to me, and do not hinder them, for the kingdom of heaven belongs to such as these.",
  },
  // ISO-8601 date/time in Asia/Manila (+08:00)
  eventDateIso: process.env.NEXT_PUBLIC_EVENT_DATE_ISO || "2026-06-20T10:00:00+08:00",
  saveTheDateDisplay: "Sunday, January 10, 2027",
  ceremony: {
    title: "Holy Baptism Ceremony",
    venue: "Our Lady of the Airways Parish (Archdiocese of Manila)",
    address: "Chapel Road cor. Aquino Avenue, NAIA Rd, Pasay City, Metro Manila",
    time: "<TBD>",
    mapsUrl: "https://maps.app.goo.gl/C3XEabeCDArB8QJF7",
  },
  reception: {
    title: "Celebration Reception",
    venue: "-- Subject to Final Guest Count --",
    address: "-- Subject to Final Guest Count --",
    time: "-- Subject to Final Guest Count --",
    mapsUrl: "-- Subject to Final Guest Count --",
  },
  timeline: [
    {
      time: "9:30 AM",
      title: "Arrival & Blessing Preparation",
      description: "Guests and godparents gather at the parish courtyard.",
    },
    {
      time: "10:00 AM",
      title: "Sacrament of Holy Baptism",
      description: "Liturgy, anointing, and candle lighting ceremony.",
    },
    {
      time: "11:15 AM",
      title: "Family & Godparents Portraits",
      description: "Keepsake photographs at the church sanctuary.",
    },
    {
      time: "12:00 PM",
      title: "Luncheon Reception",
      description: "Fellowship, blessing toast, and celebration lunch.",
    },
    {
      time: "1:30 PM",
      title: "Wishes, Guestbook & Keepsakes",
      description: "Sharing prayers, memories, and candid family moments.",
    },
  ] as TimelineItem[],
  godparents: [
    { name: "Jhoralf Pabriaga", role: "Ninong", note: "Pillar of Strength" },
    { name: "Jhon Paul Pabriaga", role: "Ninong", note: "Guiding Light" },
    { name: "Mark Anthony Fernandez", role: "Ninong", note: "Gentle Soul" },
    { name: "Marjerie Cundangan", role: "Ninang", note: "Blessing of Love" },
    { name: "Iza Nicole Bordaje", role: "Ninang", note: "Joyful Spirit" },
  ] as Godparent[],
  apiBaseUrl: process.env.NEXT_PUBLIC_API_BASE_URL || "",
  cognito: {
    userPoolId: process.env.NEXT_PUBLIC_COGNITO_USER_POOL_ID || "",
    clientId: process.env.NEXT_PUBLIC_COGNITO_CLIENT_ID || "",
  },
  turnstileSiteKey: process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY || "",
};
