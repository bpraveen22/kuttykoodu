import { catalogImage } from './categoryContent.js';
import { productContent } from './productContent.js';

export const stages=[['pregnancy','Pregnancy','A little love on the way'],['hospital-ready','Hospital Ready','Packed for your first hello'],['newborn','Newborn','The sweetest beginnings'],['0-3-months','0–3 Months','Softness for every snuggle'],['3-6-months','3–6 Months','Discovering a little more'],['6-12-months','6–12 Months','Big little discoveries'],['1-2-years','1–2 Years','Ready for first steps'],['2-3-years','2–3 Years','Curiosity takes the lead'],['3-5-years','3–5 Years','Growing, playing, learning']];

export const categories=[
  ['maternity','Maternity Wear'],
  ['newborn','Newborn'],
  ['baby','Baby Clothing'],
  ['kids','Kids Clothing'],
  ['feeding','Feeding'],
  ['bath-care','Bath & Care'],
  ['toys','Toys & Learning'],
  ['travel','Travel'],
  ['nursery','Nursery'],
  ['gift-sets','Gift Sets'],
  ['hospital','Hospital Essentials'],
  ['weaning','Weaning & Feeding']
];

// Stable product IDs with local illustrative catalog images.
const rows = [
  // 1: Newborn Swaddle
  ['Cotton Cloud Swaddle Set', 'newborn', 699, 999, ['hospital-ready','newborn','0-3-months'], catalogImage(1), true],
  // 2: Maternity Dress
  ['Everyday Nursing Dress', 'maternity', 1499, 1999, ['pregnancy','hospital-ready'], catalogImage(2), true],
  // 3: Toys Play Kit
  ['Little Explorer Play Kit', 'toys', 899, 1199, ['3-6-months','6-12-months'], catalogImage(3), true],
  // 4: Feeding Set
  ['First Sips Feeding Set', 'feeding', 649, 899, ['6-12-months','1-2-years'], catalogImage(4), true],
  // 5: Baby Sleepsuit
  ['Organic Cotton Sleepsuit', 'baby', 599, 799, ['newborn','0-3-months','3-6-months'], catalogImage(5), true],
  // 6: Bath Towel
  ['Soft Touch Baby Towel', 'bath-care', 549, 749, ['newborn','0-3-months','3-6-months'], catalogImage(6), true],
  // 7: Travel Diaper Bag
  ['Comfort Carry Diaper Bag', 'travel', 1899, 2499, ['hospital-ready','newborn','0-3-months','1-2-years'], catalogImage(7), true],
  // 8: Wooden Blocks
  ['Woodland Learning Blocks', 'toys', 799, 1099, ['1-2-years','2-3-years','3-5-years'], catalogImage(8), true],
  // 9: Baby Wipes
  ['Gentle Baby Wipes · 3 Pack', 'bath-care', 299, 399, ['newborn','0-3-months','3-6-months','6-12-months','1-2-years'], catalogImage(9), false],
  // 10: Nursery Blanket
  ['Daydream Nursery Blanket', 'nursery', 999, 1399, ['newborn','0-3-months','3-6-months'], catalogImage(10), true],
  // 11: Maternity Leggings
  ['Bump Comfort Leggings', 'maternity', 899, 1199, ['pregnancy'], catalogImage(11), true],
  // 12: Gift Hamper
  ['Newborn Welcome Gift', 'gift-sets', 1799, 2299, ['hospital-ready','newborn'], catalogImage(12), true],
  // 13: Kids Co-ord
  ['Little Steps Cotton Co-ord', 'kids', 849, 1099, ['1-2-years','2-3-years','3-5-years'], catalogImage(13), true],
  // 14: Weaning Bowl
  ['Silicone Weaning Bowl & Spoon', 'weaning', 499, 699, ['6-12-months','1-2-years'], catalogImage(14), true],
  // 15: Nursing Pillow
  ['Cuddle Nursing Pillow', 'feeding', 1299, 1799, ['pregnancy','newborn','0-3-months'], catalogImage(15), true],
  // 16: Gentle Wash
  ['Baby Gentle Wash', 'bath-care', 349, 449, ['newborn','0-3-months','3-6-months','6-12-months'], catalogImage(16), false],
  // 17: Stroller
  ['Fold & Go Stroller', 'travel', 6999, 8999, ['6-12-months','1-2-years','2-3-years'], catalogImage(17), true],
  // 18: Night Light
  ['Bedtime Glow Night Light', 'nursery', 1199, 1499, ['newborn','0-3-months','1-2-years'], catalogImage(18), true],
  // 19: Mittens & Cap
  ['Newborn Cotton Mittens & Cap', 'newborn', 349, 499, ['hospital-ready','newborn','0-3-months'], catalogImage(19), true],
  // 20: Support Pillow
  ['Pregnancy Support Pillow', 'maternity', 1899, 2499, ['pregnancy'], catalogImage(20), true],
  // 21: Bath Tub
  ['Gentle First Bath Tub', 'bath-care', 1499, 1899, ['newborn','0-3-months','3-6-months','6-12-months'], catalogImage(21), true],
  // 22: Diapers
  ['Soft Fit Diapers · 40 Pack', 'newborn', 599, 749, ['newborn','0-3-months','3-6-months','6-12-months'], catalogImage(22), false],
  // 23: Pocket Puzzle
  ['Pocket Puzzle Animals', 'toys', 599, 799, ['2-3-years','3-5-years'], catalogImage(23), true],
  // 24: Hospital Bag Kit
  ['Hospital Bag Essentials Kit', 'hospital', 2499, 2999, ['pregnancy','hospital-ready'], catalogImage(24), true],

  // Baby Clothing
  ['Pure Cotton Bodysuits · 3 Pack', 'baby', 699, 999, ['newborn','0-3-months','3-6-months'], catalogImage(25), true],
  ['Cozy Knit Footed Romper', 'baby', 799, 1099, ['0-3-months','3-6-months','6-12-months'], catalogImage(26), true],
  ['Pastel Bloom Baby Cardigan', 'baby', 849, 1199, ['3-6-months','6-12-months','1-2-years'], catalogImage(27), true],
  ['Tiny Toes Ribbed Leggings Set', 'baby', 549, 749, ['newborn','0-3-months','3-6-months'], catalogImage(28), true],

  // Kids Clothing
  ['Sunny Days Dungaree Set', 'kids', 999, 1399, ['1-2-years','2-3-years','3-5-years'], catalogImage(29), true],
  ['Soft Fleece Cotton Hoodie', 'kids', 1099, 1499, ['2-3-years','3-5-years'], catalogImage(30), true],
  ['Floral Twirl Summer Dress', 'kids', 899, 1199, ['1-2-years','2-3-years','3-5-years'], catalogImage(31), true],
  ['Playtime Active Jogger Set', 'kids', 799, 1049, ['2-3-years','3-5-years'], catalogImage(32), true],

  // Maternity
  ['Bamboo Nursing & Sleep Bra · 2 Pack', 'maternity', 999, 1299, ['pregnancy','hospital-ready'], catalogImage(33), true],
  ['Postpartum Comfort Wrap Robe', 'maternity', 1699, 2199, ['pregnancy','hospital-ready'], catalogImage(34), true],

  // Feeding
  ['Anti-Colic Feeding Bottles · 2 Pack', 'feeding', 749, 999, ['newborn','0-3-months','3-6-months'], catalogImage(35), true],
  ['Soft Catch Silicone Bibs · 2 Pack', 'feeding', 399, 549, ['3-6-months','6-12-months','1-2-years'], catalogImage(36), true],
  ['Gentle Bottle Steriliser & Dryer', 'feeding', 2499, 3299, ['newborn','0-3-months','3-6-months'], catalogImage(37), true],

  // Weaning
  ['First Solids Feeder & Teether', 'weaning', 399, 549, ['3-6-months','6-12-months'], catalogImage(38), true],
  ['Suction Grip Divided Plate Set', 'weaning', 699, 899, ['6-12-months','1-2-years','2-3-years'], catalogImage(39), true],
  ['Easy-Sip 360 Trainer Cup', 'weaning', 449, 599, ['6-12-months','1-2-years'], catalogImage(40), true],

  // Travel
  ['Ergonomic Baby Carrier Wrap', 'travel', 2199, 2899, ['newborn','0-3-months','3-6-months','6-12-months'], catalogImage(41), true],
  ['Portable Travel Changing Mat', 'travel', 599, 799, ['hospital-ready','newborn','0-3-months','6-12-months'], catalogImage(42), true],
  ['Insulated Bottle & Snack Tote', 'travel', 799, 1099, ['0-3-months','6-12-months','1-2-years'], catalogImage(43), true],

  // Nursery
  ['Organic Cotton Fitted Crib Sheets', 'nursery', 799, 1099, ['newborn','0-3-months','3-6-months','1-2-years'], catalogImage(44), true],
  ['Calming Musical Cloud Mobile', 'nursery', 1399, 1799, ['newborn','0-3-months','3-6-months'], catalogImage(45), true],
  ['Soft Storage Rope Caddy Basket', 'nursery', 649, 899, ['pregnancy','hospital-ready','newborn','0-3-months'], catalogImage(46), true],

  // Toys & Learning
  ['Soft Sensory Crinkle Cloth Book', 'toys', 449, 599, ['0-3-months','3-6-months','6-12-months'], catalogImage(47), true],
  ['Pastel Wooden Rainbow Stacker', 'toys', 699, 949, ['1-2-years','2-3-years','3-5-years'], catalogImage(48), true],
  ['Musical Rattle & Teether Trio', 'toys', 499, 699, ['0-3-months','3-6-months'], catalogImage(49), true],

  // Gift Sets
  ['Sweet Welcome Baby Shower Gift Hamper', 'gift-sets', 2299, 2999, ['pregnancy','hospital-ready','newborn'], catalogImage(50), true],
  ['First Milestones Keepsake Gift Box', 'gift-sets', 1999, 2599, ['newborn','0-3-months'], catalogImage(51), true],
  ['Snuggle & Soothe Bedtime Box', 'gift-sets', 1649, 2199, ['newborn','0-3-months','3-6-months'], catalogImage(52), true],

  // Hospital
  ['Mom & Baby First 48 Hours Kit', 'hospital', 3199, 3999, ['pregnancy','hospital-ready'], catalogImage(53), true],
  ['Hospital Bag Toiletry & Care Pouch', 'hospital', 799, 1099, ['pregnancy','hospital-ready'], catalogImage(54), true],

  // Bath & Care
  ['Organic Coconut Baby Massage Oil', 'bath-care', 399, 499, ['newborn','0-3-months','3-6-months','6-12-months'], catalogImage(55), false],
  ['Hooded Bear Ears Bath Towel', 'bath-care', 649, 849, ['newborn','0-3-months','3-6-months','1-2-years'], catalogImage(56), true],

  // Maternity Wear Dresses & Comfortable Pregnancy Apparel
  ['Tiered Floral Cotton Maternity Maxi Dress', 'maternity', 1699, 2299, ['pregnancy','hospital-ready'], catalogImage('maternity-1'), true],
  ['Pure Linen Breezy Maternity Kaftan Dress', 'maternity', 1899, 2499, ['pregnancy','hospital-ready'], catalogImage('maternity-2'), true],
  ['Block Print Feeding Anarkali Kurti Dress', 'maternity', 1599, 2199, ['pregnancy','hospital-ready'], catalogImage('maternity-3'), true],
  ['Button-Down Nursing Loungewear Dress', 'maternity', 1299, 1799, ['pregnancy','hospital-ready'], catalogImage('maternity-4'), true],
  ['Soft Ribbed Knit Maternity Midi Dress', 'maternity', 1499, 1999, ['pregnancy'], catalogImage('maternity-5'), true],
  ['Pastel Lavender Tiered Flutter-Sleeve Dress', 'maternity', 1549, 2099, ['pregnancy','hospital-ready'], catalogImage('maternity-6'), true],
  ['Terracotta Double Gauze Feeding Dress', 'maternity', 1749, 2399, ['pregnancy','hospital-ready'], catalogImage('maternity-7'), true],
  ['Smocked Empire Waist Maternity Sundress', 'maternity', 1399, 1899, ['pregnancy'], catalogImage(57), true]
];

export const products = rows.map((r, i) => ({
  id: String(i + 1),
  name: r[0],
  category: r[1],
  price: r[2],
  original: r[3],
  stages: r[4],
  imageKey: r[5],
  reusable: r[6],
  brand: i % 2 ? 'Little Nest' : 'KuttyKoodu',
  rating: [4.8, 4.7, 4.9, 4.6][i % 4],
  reviews: 38 + i * 13,
  available: true,
  sizes: r[1] === 'maternity' && !r[0].includes('Pillow') ? ['S', 'M', 'L', 'XL', 'XXL'] : ['baby','kids'].includes(r[1]) ? [...new Set(r[4].flatMap(stage => ({'newborn':['0-3M'],'0-3-months':['0-3M'],'3-6-months':['3-6M'],'6-12-months':['6-9M','9-12M'],'1-2-years':['1-2Y'],'2-3-years':['2-3Y'],'3-5-years':['3-4Y','4-5Y']}[stage] || [])))] : [],
  ...productContent[i],
  created: 50 - i
}));

export const bundles=[
  ['Hospital Ready Box','Everything for your first hello.',2499,['24','19','2']],
  ['First 30 Days Box','Tiny essentials. Plenty of comfort.',1799,['1','5','19']],
  ['3–6 Month Box','For a world of new discoveries.',1499,['3','5','6']],
  ['Weaning Starter Box','A happy start to little meals.',999,['4','14']],
  ['First Steps Box','Ready for a little adventure.',1599,['13','8']],
  ['Learning Box','Small hands. Big imagination.',1199,['8','23']]
];

export const checklists={
  'Pregnancy Essentials':['2','11','20','15'],
  'Hospital Bag':['24','7','19','1'],
  'Newborn Essentials':['1','6','19','22','9'],
  '0–3 Month Essentials':['5','1','15','16'],
  '3–6 Month Essentials':['3','5','6','9'],
  'Weaning Essentials':['14','4','3'],
  'Travel Essentials':['7','17','9']
};

export const money = n => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export function profileDate(profile) {
  if (!profile?.date || !/^\d{4}-\d{2}-\d{2}$/.test(profile.date)) return null;
  const date = new Date(profile.date + 'T00:00:00');
  return Number.isNaN(date.getTime()) || localDate(date) !== profile.date ? null : date;
}

export function localDate(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}

export function ageMonths(profile, now = new Date()) {
  const date = profileDate(profile);
  if (!date || date > now) return null;
  // Clamp month anniversaries to the last day for babies born on the 29th?31st.
  const anniversary = Math.min(date.getDate(), new Date(now.getFullYear(), now.getMonth()+1, 0).getDate());
  return (now.getFullYear()-date.getFullYear())*12 + now.getMonth()-date.getMonth() - (now.getDate()<anniversary ? 1 : 0);
}

export function getStage(profile, now = new Date()) {
  const date = profileDate(profile);
  if (!date) return null;
  if (profile.type === 'mother') return (date-now)/86400000 <= 42 ? 'hospital-ready' : 'pregnancy';
  const m = ageMonths(profile, now);
  if (m === null) return null;
  return m < 1 ? 'newborn' : m < 3 ? '0-3-months' : m < 6 ? '3-6-months' : m < 12 ? '6-12-months' : m < 24 ? '1-2-years' : m < 36 ? '2-3-years' : '3-5-years';
}

export function ageText(profile, now = new Date()) {
  const date = profileDate(profile);
  if (!date) return 'Update your journey date';
  if (profile.type === 'mother') {
    const days = Math.max(0, Math.ceil((date-now)/86400000));
    return days ? 'Your little one arrives in about '+days+' days' : 'Your due date has arrived. Update your profile when you?re ready.';
  }
  const m = ageMonths(profile, now);
  if (m === null) return 'Update your date of birth';
  return m < 1 ? 'Less than 1 month old' : m < 12 ? m+' months old' : Math.floor(m/12)+(m<24?' year':' years')+(m%12?' '+m%12+' months':'')+' old';
}
