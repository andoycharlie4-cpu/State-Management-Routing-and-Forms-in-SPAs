// Product information used throughout the store.
export const PRODUCTS = [
  { id: 1, name: "Kape (3-in-1 sachet)", price: 8, category: "Inumin", emoji: "☕", description: "Mainit na kape pang-umaga." },
  { id: 2, name: "Pandesal (10 pcs)", price: 30, category: "Pagkain", emoji: "🥖", description: "Bagong lutong tinapay." },
  { id: 3, name: "Itlog (1 tray)", price: 240, category: "Pagkain", emoji: "🥚", description: "30 piraso, medium size." },
  { id: 4, name: "Instant Pancit Canton", price: 16, category: "Pagkain", emoji: "🍜", description: "Madaling lutuin, maraming flavor." },
  { id: 5, name: "Sardinas (155g)", price: 24, category: "Pagkain", emoji: "🐟", description: "Ulam kapag walang oras magluto." },
  { id: 6, name: "Softdrinks (1L)", price: 45, category: "Inumin", emoji: "🥤", description: "Malamig at nakakapresko." },
  { id: 7, name: "Bigas (1 kilo)", price: 55, category: "Pagkain", emoji: "🍚", description: "Well-milled na bigas." },
  { id: 8, name: "Asin (500g)", price: 12, category: "Pagkain", emoji: "🧂", description: "Pampalasa sa lahat ng ulam." },
  { id: 9, name: "Sabon panlaba", price: 20, category: "Gamit", emoji: "🧼", description: "Pang-alis ng mantsa." },
  { id: 10, name: "Shampoo (sachet)", price: 7, category: "Gamit", emoji: "🧴", description: "Pang-isahang gamit, mabango." },
  { id: 11, name: "Mineral water (500ml)", price: 15, category: "Inumin", emoji: "💧", description: "Purified drinking water." },
  { id: 12, name: "Kandila (pack of 3)", price: 25, category: "Gamit", emoji: "🕯️", description: "Pang-emergency kapag brownout." }
];

export const PAGE_SIZE = 6;
export const money = amount => "₱" + Number(amount).toFixed(2);
export const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
