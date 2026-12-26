// Shared by the home tiles and category pages so their images cannot drift apart.
export const categoryContent = {
  maternity: { label: 'Maternity & you', image: 57, description: 'Nursing dresses, maternity leggings, wrap robes and support pillows for pregnancy and the early days of parenthood.', tags: ['Nursing dresses', 'Maternity leggings', 'Support pillows'] },
  newborn: { label: 'Newborn cuddles', image: 58, description: 'Discover newborn swaddles, tiny cotton mittens and caps, and everyday diaper essentials for your first weeks together.', tags: ['Swaddles', 'Mittens & caps', 'Diapers'] },
  baby: { label: 'Baby outfits', image: 25, description: 'Shop baby bodysuits, footed sleepsuits, knit rompers, cardigans and matching leggings for everyday dressing.', tags: ['Bodysuits', 'Sleepsuits', 'Cardigans'] },
  kids: { label: 'Kids fun wear', image: 29, description: 'Outfits for growing little ones: cotton co-ords, dungarees, hoodies, summer dresses and jogger sets.', tags: ['Everyday outfits', 'Dungarees', 'Dresses & joggers'] },
  feeding: { label: 'Happy meals', image: 59, description: 'Feeding bottles, nursing pillows, catch bibs and bottle-care accessories for your daily feeding routine.', tags: ['Bottles', 'Nursing pillows', 'Bibs & bottle care'] },
  'bath-care': { label: 'Bath & skin', image: 56, description: 'Explore baby bath towels, infant tubs, wash, wipes and massage oil for bath time and everyday care.', tags: ['Hooded towels', 'Baby bath tubs', 'Wash & wipes'] },
  toys: { label: 'Play & discover', image: 48, description: 'Rattles, sensory cloth books, wooden blocks, rainbow stackers and animal puzzles for little discoveries.', tags: ['Sensory play', 'Blocks & stackers', 'Animal puzzles'] },
  nursery: { label: 'Cosy nursery', image: 61, description: 'Bring your nursery together with fitted crib sheets, knitted blankets, a cloud night light, a mobile and storage baskets.', tags: ['Crib sheets', 'Lights & mobiles', 'Nursery storage'] },
  travel: { label: 'Travel & outings', image: 62, description: 'Strollers, diaper bags, baby carriers, portable changing mats and bottle totes for outings with your little one.', tags: ['Strollers', 'Diaper bags', 'Carriers & changing mats'] },
  'gift-sets': { label: 'Gift hampers', image: 63, description: 'Celebrate a new arrival with baby shower hampers, newborn welcome gifts, keepsake boxes and bedtime gift sets.', tags: ['Baby shower gifts', 'Welcome hampers', 'Keepsake boxes'] },
  hospital: { label: 'Hospital kits', image: 64, description: 'Organise your hospital bag with mom-and-baby essentials kits, first-day clothing and a separate toiletry pouch.', tags: ['Hospital bags', 'Mom & baby kits', 'Toiletry pouches'] },
  weaning: { label: 'First weaning', image: 60, description: 'Find bowl-and-spoon sets, divided plates, fruit feeders and trainer cups for your little one’s first mealtimes.', tags: ['Bowls & spoons', 'Divided plates', 'Trainer cups'] },
};

export const catalogImage = id => `/images/catalog/item-${id}.jpg`;
