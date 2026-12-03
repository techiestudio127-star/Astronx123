/** Shared reference data: Karnataka districts + major APMC markets/mandis. */

export const KARNATAKA_DISTRICTS = [
  "Bengaluru Urban", "Bengaluru Rural", "Chikkaballapur", "Chitradurga", "Dakshina Kannada",
  "Davanagere", "Dharwad", "Gadag", "Hassan", "Haveri", "Kalaburagi", "Kodagu", "Kolar",
  "Koppal", "Mandya", "Mysuru", "Raichur", "Ramanagara", "Shivamogga", "Tumakuru",
  "Udupi", "Uttara Kannada", "Vijayapura", "Yadgir", "Ballari", "Belagavi", "Bidar",
  "Chamarajanagar", "Chikkamagaluru", "Dakshina Kannada", "Vijayanagara",
].filter((d, i, arr) => arr.indexOf(d) === i);

export interface MarketInfo {
  id: string;
  name: string;
  district: string;
  type: "APMC" | "Mandi" | "Procurement" | "FPO";
  lat: number;
  lon: number;
  address: string;
  crops: string[];
}

/** Major Karnataka APMC markets with approximate coordinates (public info). */
export const MARKETS: MarketInfo[] = [
  { id: "m01", name: "Bengaluru APMC (Yeshwanthpur)", district: "Bengaluru Urban", type: "APMC", lat: 13.0231, lon: 77.5491, address: "Yeshwanthpur, Bengaluru 560022", crops: ["Tomato", "Onion", "Potato", "Carrot", "Beans", "Banana"] },
  { id: "m02", name: "Binny Mills Mandi", district: "Bengaluru Urban", type: "Mandi", lat: 12.9767, lon: 77.5713, address: "Binny Mills, City Market, Bengaluru", crops: ["Tomato", "Onion", "Green Chilli", "Brinjal"] },
  { id: "m03", name: "Mysuru APMC", district: "Mysuru", type: "APMC", lat: 12.3052, lon: 76.6550, address: "Devaraja Market Area, Mysuru 570001", crops: ["Paddy", "Ragi", "Banana", "Vegetables", "Coconut"] },
  { id: "m04", name: "Mandya APMC", district: "Mandya", type: "APMC", lat: 12.9043, lon: 76.9181, address: "Mandya Market Yard, Mandya 571401", crops: ["Paddy", "Sugarcane", "Ragi", "Vegetables"] },
  { id: "m05", name: "Hassan APMC", district: "Hassan", type: "APMC", lat: 13.0098, lon: 76.0960, address: "Hassan Market Yard, Hassan 573201", crops: ["Paddy", "Ragi", "Potato", "Coconut", "Arecanut"] },
  { id: "m06", name: "Tumakuru APMC", district: "Tumakuru", type: "APMC", lat: 13.3409, lon: 77.1010, address: "Tumakuru Market Yard, Tumakuru 572101", crops: ["Ragi", "Groundnut", "Coconut", "Maize"] },
  { id: "m07", name: "Shivamogga APMC", district: "Shivamogga", type: "APMC", lat: 13.9299, lon: 75.5681, address: "Shivamogga Market Yard, Shivamogga 577201", crops: ["Arecanut", "Paddy", "Pepper", "Ginger"] },
  { id: "m08", name: "Bhadravati APMC", district: "Shivamogga", type: "APMC", lat: 13.8296, lon: 75.7062, address: "Bhadravati, Shivamogga District", crops: ["Paddy", "Arecanut", "Maize"] },
  { id: "m09", name: "Hubballi APMC (Amaragol)", district: "Dharwad", type: "APMC", lat: 15.3214, lon: 75.1127, address: "Amaragol, Hubballi 580025", crops: ["Onion", "Cotton", "Maize", "Chilli", "Jowar"] },
  { id: "m10", name: "Dharwad APMC", district: "Dharwad", type: "APMC", lat: 15.4589, lon: 74.9855, address: "Dharwad Market Yard, Dharwad 580001", crops: ["Jowar", "Maize", "Onion", "Milk"] },
  { id: "m11", name: "Belagavi APMC", district: "Belagavi", type: "APMC", lat: 15.8497, lon: 74.4977, address: "Belagavi Market Yard, Belagavi 590001", crops: ["Paddy", "Sugarcane", "Jowar", "Groundnut"] },
  { id: "m12", name: "Vijayapura APMC", district: "Vijayapura", type: "APMC", lat: 16.8302, lon: 75.7100, address: "Vijayapura Market Yard, Vijayapura 586101", crops: ["Grapes", "Jowar", "Bajra", "Onion", "Lemon"] },
  { id: "m13", name: "Kalaburagi APMC", district: "Kalaburagi", type: "APMC", lat: 17.3293, lon: 76.8343, address: "Kalaburagi Market Yard, Kalaburagi 585101", crops: ["Pigeon Pea (Tur)", "Jowar", "Bajra", "Soybean"] },
  { id: "m14", name: "Raichur APMC", district: "Raichur", type: "APMC", lat: 16.2120, lon: 77.3566, address: "Raichur Market Yard, Raichur 584101", crops: ["Paddy", "Cotton", "Pigeon Pea (Tur)", "Sunflower"] },
  { id: "m15", name: "Ballari APMC", district: "Ballari", type: "APMC", lat: 15.1550, lon: 76.9206, address: "Ballari Market Yard, Ballari 583101", crops: ["Cotton", "Maize", "Jowar", "Groundnut"] },
  { id: "m16", name: "Koppal APMC", district: "Koppal", type: "APMC", lat: 15.3450, lon: 76.1532, address: "Koppal Market Yard, Koppal 583231", crops: ["Jowar", "Sunflower", "Groundnut", "Onion"] },
  { id: "m17", name: "Bidar APMC", district: "Bidar", type: "APMC", lat: 17.9100, lon: 77.5200, address: "Bidar Market Yard, Bidar 585401", crops: ["Pigeon Pea (Tur)", "Jowar", "Bajra", "Gram"] },
  { id: "m18", name: "Chitradurga APMC", district: "Chitradurga", type: "APMC", lat: 14.2251, lon: 76.3980, address: "Chitradurga Market Yard, Chitradurga 577501", crops: ["Groundnut", "Jowar", "Ragi", "Coconut"] },
  { id: "m19", name: "Davanagere APMC", district: "Davanagere", type: "APMC", lat: 14.4644, lon: 75.9218, address: "Davanagere Market Yard, Davanagere 577566", crops: ["Maize", "Ragi", "Cotton", "Banana"] },
  { id: "m20", name: "Kolar APMC", district: "Kolar", type: "APMC", lat: 13.1362, lon: 78.1291, address: "Kolar Market Yard, Kolar 563101", crops: ["Mango", "Ragi", "Tomato", "Carrot"] },
  { id: "m21", name: "Chikkaballapur APMC", district: "Chikkaballapur", type: "APMC", lat: 13.4353, lon: 77.7315, address: "Chikkaballapur Market Yard", crops: ["Grapes", "Mango", "Ragi", "Vegetables"] },
  { id: "m22", name: "Ramanagara APMC", district: "Ramanagara", type: "APMC", lat: 12.7220, lon: 77.2800, address: "Ramanagara Market Yard", crops: ["Mango", "Silk", "Ragi", "Tomato"] },
  { id: "m23", name: "Udupi APMC", district: "Udupi", type: "APMC", lat: 13.3409, lon: 74.7421, address: "Udupi Market Yard, Udupi 576101", crops: ["Paddy", "Arecanut", "Coconut", "Vegetables"] },
  { id: "m24", name: "Mangaluru APMC (Central)", district: "Dakshina Kannada", type: "APMC", lat: 12.8716, lon: 74.8416, address: "Central Market, Mangaluru 575001", crops: ["Arecanut", "Coconut", "Paddy", "Vegetables"] },
  { id: "m25", name: "Kodagu (Madikeri) APMC", district: "Kodagu", type: "APMC", lat: 12.4244, lon: 75.7382, address: "Madikeri, Kodagu 571201", crops: ["Coffee", "Pepper", "Orange", "Paddy"] },
  { id: "m26", name: "Chikkamagaluru APMC", district: "Chikkamagaluru", type: "APMC", lat: 13.3189, lon: 75.7720, address: "Chikkamagaluru Market Yard", crops: ["Coffee", "Pepper", "Arecanut", "Paddy"] },
  { id: "m27", name: "Yadgir APMC", district: "Yadgir", type: "APMC", lat: 16.7700, lon: 77.1400, address: "Yadgir Market Yard", crops: ["Pigeon Pea (Tur)", "Jowar", "Bajra", "Sesame"] },
  { id: "m28", name: "Gadag APMC", district: "Gadag", type: "APMC", lat: 15.4315, lon: 75.6420, address: "Gadag Market Yard, Gadag 582101", crops: ["Jowar", "Cotton", "Groundnut", "Onion"] },
  { id: "m29", name: "Haveri APMC (Byadgi Chilli)", district: "Haveri", type: "APMC", lat: 14.8100, lon: 75.4000, address: "Byadgi, Haveri District 581106", crops: ["Chilli", "Cotton", "Jowar", "Maize"] },
  { id: "m30", name: "Uttara Kannada (Karwar) APMC", district: "Uttara Kannada", type: "APMC", lat: 14.8138, lon: 74.1211, address: "Karwar, Uttara Kannada 581301", crops: ["Coconut", "Arecanut", "Paddy", "Spices"] },
  { id: "m31", name: "Karnataka Co-op Milk Federation (KMF) Depot", district: "Bengaluru Urban", type: "Procurement", lat: 13.0663, lon: 77.5769, address: "KMF, Dr. M.H. Marigowda Road, Bengaluru", crops: ["Milk"] },
  { id: "m32", name: "Saundatti FPO Cluster", district: "Belagavi", type: "FPO", lat: 15.7500, lon: 74.9500, address: "Saundatti, Belagavi District", crops: ["Jowar", "Onion", "Chilli"] },
];

export function distanceKm(
  lat1: number, lon1: number, lat2: number, lon2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLon / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(a)));
}

/** Google Maps directions link (works without API key). */
export function directionsUrl(
  to: { lat: number; lon: number; name: string },
  from?: { lat: number; lon: number } | null
): string {
  const dest = encodeURIComponent(`${to.name} @${to.lat},${to.lon}`);
  if (from) {
    return `https://www.google.com/maps/dir/?api=1&origin=${from.lat},${from.lon}&destination=${dest}&travelmode=driving`;
  }
  return `https://www.google.com/maps/dir/?api=1&destination=${dest}&travelmode=driving`;
}
