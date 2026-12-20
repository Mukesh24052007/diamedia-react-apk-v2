export const isValidEmail = (value: string): boolean => {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim());
};

export const isValidUsername = (value: string): boolean => {
  const clean = value.trim().replace(/^@/, "");
  return clean.length >= 3 && clean.length <= 30 && /^[a-zA-Z0-9_]+$/.test(clean);
};

export const isValidDob = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value.trim())) return false;
  const date = new Date(value.trim());
  if (Number.isNaN(date.getTime())) return false;
  const year = date.getUTCFullYear();
  return year >= 1900 && date <= new Date();
};

export const generateSecretKey = (type: "poetic" | "cryptic" = "poetic"): string => {
  if (type === "poetic") {
    const words = [
      "velvet",
      "lantern",
      "feather",
      "quill",
      "amber",
      "parchment",
      "meadow",
      "whisper",
      "solitude",
      "starlight",
      "radiant",
      "serene",
      "cedar",
      "mystic",
      "emerald",
      "golden",
      "solitary",
      "poetic",
    ];
    const nouns = [
      "haven",
      "chronicle",
      "sanctuary",
      "memoir",
      "journal",
      "horizon",
      "echo",
      "candle",
      "passage",
      "vellum",
      "odyssey",
      "dawn",
    ];
    const w1 = words[Math.floor(Math.random() * words.length)];
    const w2 = nouns[Math.floor(Math.random() * nouns.length)];
    const num = Math.floor(100 + Math.random() * 899);
    return `${w1}-${w2}-${num}`;
  }

  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!#$*";
  let res = "Dia-";
  for (let i = 0; i < 8; i++) {
    res += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return res;
};
