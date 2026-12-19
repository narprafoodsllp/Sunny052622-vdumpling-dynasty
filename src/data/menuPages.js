// Categories match the POS export. Keep public paths stable when labels change.
export const menuPages = [
  {
    "category": "Momo",
    "path": "/menu/momos",
    "title": "Mo:Mo",
    "description": "Explore the Mo:Mo selection, from Veg Sunaolo Baruka to Mutton Siti Mo:Mo. Check the piece count and price for each plate."
  },
  {
    "category": "Himalayan",
    "path": "/menu/himalayan-momos",
    "title": "Himalayan Mo:Mo",
    "description": "Compare aloo and chicken fillings and explore Kothey Mo:Mo alongside the other Himalayan plates."
  },
  {
    "category": "Starters",
    "path": "/menu/starters",
    "title": "Starters & sides",
    "description": "Browse starters and sides from chilli baby corn to prawn chilli. Use the filters to find a plate to share with noodles or rice."
  },
  {
    "category": "Dumpling",
    "path": "/menu/dumplings",
    "title": "Dumplings",
    "description": "Compare prawn dumplings with rice paper dumplings and choose a filling for your plate."
  },
  {
    "category": "Tibetan Delights",
    "path": "/menu/tibetan-delights",
    "title": "Tibetan delights",
    "description": "Explore Tibetan dishes including thukpa, laphing and sha-phaley, with prices for each serving."
  },
  {
    "category": "Cigar Rolls",
    "path": "/menu/cigar-rolls",
    "title": "Cigar rolls & cheese balls",
    "description": "Choose a plate of cigar rolls or cheese balls to share before your mains."
  },
  {
    "category": "Mains",
    "path": "/menu/mains",
    "title": "Noodles & fried rice",
    "description": "Compare wok-tossed, garlic and Schezwan noodles with fried rice. Filter the mains by veg, egg or non-veg."
  },
  {
    "category": "Combos",
    "path": "/menu/combos",
    "title": "Meal combos",
    "description": "Compare garlic noodle and rice combos, including butter garlic and Manchurian pairings."
  },
  {
    "category": "Soup",
    "path": "/menu/soups",
    "title": "Soups",
    "description": "Choose between Manchow with fried noodles and lighter lemon coriander soup. Check the veg and chicken options below."
  },
  {
    "category": "Frankies",
    "path": "/menu/frankies",
    "title": "Frankies",
    "description": "Compare the veg and chicken Frankies for a quick snack."
  },
  {
    "category": "Beverages",
    "path": "/menu/beverages",
    "title": "Beverages",
    "description": "Check drink prices, from mineral water to lime cordial, to go with your meal."
  }
];

export const dishPages = [
  {
    "category": "Mains",
    "path": "/menu/noodles",
    "title": "Noodles",
    "description": "Choose wok-tossed, garlic or Schezwan noodles, or try keema noodles. Compare veg, egg, chicken and mixed options below.",
    "keyword": "Noodles"
  },
  {
    "category": "Mains",
    "path": "/menu/fried-rice",
    "title": "Fried rice",
    "description": "Compare classic and Schezwan fried rice side by side, with veg, egg, chicken and mixed options for each.",
    "keyword": "Rice"
  },
  {
    "category": "Tibetan Delights",
    "path": "/menu/thukpa",
    "title": "Thukpa",
    "description": "A warm Tibetan noodle soup in a slightly tangy broth. Choose veg, egg or chicken. The chicken bowl also includes a poached egg.",
    "keyword": "Thukpa"
  },
  {
    "category": "Tibetan Delights",
    "path": "/menu/laphing",
    "title": "Laphing",
    "description": "Choose a cold wrap with chilli oil and crunchy Wai Wai or try jhol laphing dipped in a hot peanut broth.",
    "keyword": "Laphing"
  },
  {
    "category": "Starters",
    "path": "/menu/chicken-starters",
    "title": "Chicken starters",
    "description": "Compare chilli chicken with peppers and onion, creamy butter garlic chicken and hot wings. Piece counts and prices are shown for each plate.",
    "keyword": "Chicken"
  }
];
export const allMenuPages = [...menuPages, ...dishPages];
export function includesDish(page, item) {
  return page.category === item.category && (!page.keyword || item.name.includes(page.keyword));
}
