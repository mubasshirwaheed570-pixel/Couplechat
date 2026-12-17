import type { ChatMessage } from "../types/chat";

interface SeedConversationBlock {
  dateKey: string;
  messages: Array<{
    sender: "user" | "aamna";
    text: string;
    hour: number;
    minute: number;
  }>;
}

/**
 * Fictional sample/demo conversation history spanning 17 November 2026 to 17 December 2026.
 * Dates follow randomized 3-6 day gaps:
 * Nov 17 -> (+4d) Nov 21 -> (+6d) Nov 27 -> (+3d) Nov 30 -> (+5d) Dec 5 -> (+4d) Dec 9 -> (+5d) Dec 14 -> (+3d) Dec 17 (Today)
 */
const SAMPLE_BLOCKS: SeedConversationBlock[] = [
  {
    dateKey: "2026-11-17",
    messages: [
      { sender: "aamna", text: "Good morning MH", hour: 8, minute: 12 },
      { sender: "user", text: "Good morning Aamna, school ja rahi ho?", hour: 8, minute: 16 },
      { sender: "aamna", text: "Haan ready ho rahi hu", hour: 8, minute: 18 },
      { sender: "aamna", text: "Aaj Maths ka test hai", hour: 8, minute: 19 },
      { sender: "user", text: "All the best! Maths toh tumhara favourite hai", hour: 8, minute: 24 },
      { sender: "aamna", text: "Hehe easy jayega phir toh", hour: 8, minute: 26 },
      { sender: "aamna", text: "Shaam ko baat karti hu", hour: 17, minute: 45 },
      { sender: "user", text: "Kaisa gaya test?", hour: 17, minute: 48 },
      { sender: "aamna", text: "Full marks pakke hain", hour: 17, minute: 50 },
    ],
  },
  {
    dateKey: "2026-11-21",
    messages: [
      { sender: "aamna", text: "Aashi ke saath KFC gayi thi", hour: 18, minute: 10 },
      { sender: "user", text: "Akele akele? Mujhe nahi le gayi", hour: 18, minute: 14 },
      { sender: "aamna", text: "Agli baar pakka MH", hour: 18, minute: 16 },
      { sender: "aamna", text: "Mojito bhi liya maine", hour: 18, minute: 17 },
      { sender: "user", text: "Aur Shirin kahan thi?", hour: 18, minute: 22 },
      { sender: "aamna", text: "Woh tuition mein thi aaj", hour: 18, minute: 25 },
      { sender: "aamna", text: "Waise aaj lights chali gayi thi", hour: 21, minute: 5 },
      { sender: "aamna", text: "Andhere se dar lag raha tha", hour: 21, minute: 6 },
      { sender: "user", text: "Main hoon na, darr mat karo", hour: 21, minute: 9 },
      { sender: "aamna", text: "Tum bahut sweet ho MH", hour: 21, minute: 11 },
    ],
  },
  {
    dateKey: "2026-11-27",
    messages: [
      { sender: "user", text: "Aamna kahan gayab ho aajkal?", hour: 16, minute: 30 },
      { sender: "aamna", text: "Mubasshir tumne kal message nahi kiya", hour: 16, minute: 42 },
      { sender: "user", text: "Sorry yaar, thoda busy tha padhai mein", hour: 16, minute: 44 },
      { sender: "aamna", text: "Do din baat na ho toh miss karti hu", hour: 16, minute: 46 },
      { sender: "user", text: "Ab roz baat karunga, gussa mat ho", hour: 16, minute: 49 },
      { sender: "aamna", text: "Pakka promise karo MH?", hour: 16, minute: 51 },
      { sender: "user", text: "Pakka promise", hour: 16, minute: 52 },
      { sender: "aamna", text: "Accha theek hai maan gayi", hour: 16, minute: 54 },
    ],
  },
  {
    dateKey: "2026-11-30",
    messages: [
      { sender: "aamna", text: "Winter aa gaya Aligarh mein", hour: 19, minute: 5 },
      { sender: "user", text: "Haan thand badh gayi hai na", hour: 19, minute: 9 },
      { sender: "aamna", text: "Winter mera favourite season hai", hour: 19, minute: 11 },
      { sender: "aamna", text: "Arijit Singh ke gaane sun rahi hu", hour: 19, minute: 12 },
      { sender: "user", text: "Unki awaaz bahut sukoon deti hai", hour: 19, minute: 16 },
      { sender: "aamna", text: "Haan bilkul shaam ke time best lagta", hour: 19, minute: 18 },
      { sender: "aamna", text: "Family ke saath baith ke chai pi", hour: 19, minute: 20 },
    ],
  },
  {
    dateKey: "2026-12-05",
    messages: [
      { sender: "user", text: "Homework ho gaya Maths ka?", hour: 17, minute: 20 },
      { sender: "aamna", text: "Bas ek question bacha hai", hour: 17, minute: 24 },
      { sender: "aamna", text: "Ammi ne jasmine flowers laaye ghar", hour: 17, minute: 26 },
      { sender: "user", text: "Musarrat aunty ko pasand hai kya?", hour: 17, minute: 31 },
      { sender: "aamna", text: "Mujhe bhi bahut pasand hai jasmine", hour: 17, minute: 33 },
      { sender: "aamna", text: "Aur aaj ek cute cat dekhi bahar", hour: 17, minute: 35 },
      { sender: "user", text: "Tumhari cat obsession khatam nahi hogi", hour: 17, minute: 38 },
      { sender: "aamna", text: "Kabhi nahi hogi hehe", hour: 17, minute: 40 },
    ],
  },
  {
    dateKey: "2026-12-09",
    messages: [
      { sender: "aamna", text: "Good night MH", hour: 22, minute: 15 },
      { sender: "user", text: "Itni jaldi so rahi ho?", hour: 22, minute: 18 },
      { sender: "aamna", text: "Kal 9th class ke exams start hain", hour: 22, minute: 20 },
      { sender: "user", text: "Tension mat lo, sab achha hoga", hour: 22, minute: 23 },
      { sender: "aamna", text: "Tumhare hone se himmat milti hai", hour: 22, minute: 25 },
      { sender: "aamna", text: "Kabhi Delhi ghumne chalenge saath", hour: 22, minute: 27 },
      { sender: "user", text: "Zaroor chalenge, pehle exam achhe se do", hour: 22, minute: 29 },
      { sender: "aamna", text: "Haan ji MH, good night", hour: 22, minute: 31 },
    ],
  },
  {
    dateKey: "2026-12-14",
    messages: [
      { sender: "aamna", text: "Mubasshir ek baat bolu?", hour: 18, minute: 40 },
      { sender: "user", text: "Haan bolo, aaj Mubasshir kyu bola?", hour: 18, minute: 42 },
      { sender: "aamna", text: "Kal tumne galat word bol diya", hour: 18, minute: 44 },
      { sender: "aamna", text: "Mujhe bilkul pasand nahi hai", hour: 18, minute: 45 },
      { sender: "user", text: "I am really sorry Aamna, galti ho gayi", hour: 18, minute: 48 },
      { sender: "aamna", text: "Dobara mat bolna aise", hour: 18, minute: 50 },
      { sender: "user", text: "Promise kabhi nahi bolunga", hour: 18, minute: 52 },
      { sender: "aamna", text: "Okay MH, maaf kiya", hour: 18, minute: 54 },
      { sender: "aamna", text: "Tumhari care pasand hai mujhe", hour: 18, minute: 55 },
    ],
  },
  {
    dateKey: "2026-12-17",
    messages: [
      { sender: "aamna", text: "Good morning MH", hour: 9, minute: 15 },
      { sender: "user", text: "Morning Aamna! Aaj ka kya plan hai?", hour: 9, minute: 21 },
      { sender: "aamna", text: "Shaam ko horror movie dekhungi", hour: 9, minute: 23 },
      { sender: "aamna", text: "Light pink hoodie pehni hai aaj", hour: 9, minute: 24 },
      { sender: "user", text: "Nice! Horror movie akele mat dekhna", hour: 9, minute: 27 },
      { sender: "aamna", text: "Tum baat karte rehna na phir", hour: 9, minute: 29 },
    ],
  },
];

export function buildSampleHistoryMessages(): ChatMessage[] {
  const result: ChatMessage[] = [];
  let seq = 1;

  for (const block of SAMPLE_BLOCKS) {
    const [year, month, day] = block.dateKey.split("-").map(Number);
    for (const msg of block.messages) {
      const dt = new Date(year, month - 1, day, msg.hour, msg.minute, 0, 0);
      result.push({
        id: `sample-${block.dateKey}-${seq++}`,
        sender: msg.sender,
        text: msg.text,
        timestampMs: dt.getTime(),
        dateKey: block.dateKey,
        status: "read",
        isSample: true,
      });
    }
  }

  return result;
}
