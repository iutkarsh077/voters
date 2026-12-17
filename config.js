// ============ EDIT THESE ============
// Link shown in the "share" dialog after someone votes.
// Leave empty to use this site's own address.
export const SHARE_URL = "https://voters-alpha.vercel.app/";
export const SHARE_TEXT = "who you with? 👀 vote here:";

// Photos go in public/images/, sounds in public/audio/.
export const PEOPLE = {
  L: {
    name: "Person 1",
    image: "/images/left.jpg",
    emoji: "😎", // shown until the photo exists
    sound: "/audio/left.mp3",
    links: [
      { label: "Twitter", url: "https://x.com/narendramodi" },
      { label: "Youtube", url: "https://www.youtube.com/@NarendraModi" },
    ],
  },
  R: {
    name: "Person 2",
    image: "/images/right.jpg",
    emoji: "🤯",
    sound: "/audio/right.mp3",
    links: [
      { label: "Twitter", url: "https://x.com/RahulGandhi" },
      { label: "Youtube", url: "https://www.youtube.com/@rahulgandhi" },
    ],
  },
};
