// The 78 cards of a Rider–Waite–Smith-style deck: name + the scene shown on the card.

const major = [
  ['0', 'The Fool', 'A traveller approaches a cliff, carrying a small bundle and a flower, with a dog beside them.'],
  ['I', 'The Magician', 'A figure raises a wand above a table holding the four suit symbols: a wand, cup, sword and pentacle.'],
  ['II', 'The High Priestess', 'A seated figure between two pillars, holding a scroll, with a crescent moon at their feet.'],
  ['III', 'The Empress', 'A crowned figure seated in a lush landscape surrounded by wheat, trees and flowing water.'],
  ['IV', 'The Emperor', 'An armoured ruler on a stone throne decorated with ram heads, holding a sceptre and an orb.'],
  ['V', 'The Hierophant', 'A religious teacher seated between pillars, with two followers kneeling below and crossed keys at their feet.'],
  ['VI', 'The Lovers', 'Two figures stand beneath an angel, with trees behind them and a mountain in the distance.'],
  ['VII', 'The Chariot', 'An armoured figure stands in a chariot beneath a star-covered canopy, with a black and a white sphinx in front.'],
  ['VIII', 'Strength', 'A calm figure gently holds a lion’s jaws, with an infinity symbol above their head.'],
  ['IX', 'The Hermit', 'A hooded elder stands alone on a mountain, carrying a staff and a lantern containing a star.'],
  ['X', 'Wheel of Fortune', 'A large symbolic wheel surrounded by mythological creatures, with four winged figures in the corners.'],
  ['XI', 'Justice', 'A crowned figure sits between pillars, holding balanced scales in one hand and an upright sword in the other.'],
  ['XII', 'The Hanged Man', 'A peaceful figure hangs upside down by one ankle from a wooden frame, with a halo around their head.'],
  ['XIII', 'Death', 'An armoured skeleton rides a white horse, carrying a banner decorated with a white rose; the sun rises behind.'],
  ['XIV', 'Temperance', 'A winged figure pours water between two cups, standing with one foot on land and the other in water.'],
  ['XV', 'The Devil', 'A horned, winged figure sits above two people loosely chained to a pedestal.'],
  ['XVI', 'The Tower', 'Lightning strikes a tower, knocking off its crown as flames emerge and two figures fall.'],
  ['XVII', 'The Star', 'A figure kneels beside water, pouring from two vessels beneath one large star and seven smaller stars.'],
  ['XVIII', 'The Moon', 'A dog and wolf stand beneath the moon while a crayfish emerges from water; a path runs between two towers.'],
  ['XIX', 'The Sun', 'A child rides a white horse beneath a large sun, carrying a banner beside a wall of sunflowers.'],
  ['XX', 'Judgement', 'An angel blows a trumpet overhead as figures rise from open coffins with their arms raised.'],
  ['XXI', 'The World', 'A dancing figure stands inside an oval wreath, surrounded by a human face, eagle, lion and bull.'],
];

const ranks = ['Ace', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Page', 'Knight', 'Queen', 'King'];

const suits = {
  Wands: {
    note: 'Wands are wooden staffs with small leaves or buds.',
    scenes: [
      'A hand emerges from a cloud holding a budding wand above a landscape.',
      'A figure looks out from a terrace, holding a globe, with two wands beside them.',
      'A figure stands among three wands, watching ships on the distant sea.',
      'Four upright wands support a floral garland, with celebrating figures and a home behind.',
      'Five figures hold five crossing wands in a lively contest.',
      'A rider wearing a laurel crown carries a wreath-topped wand among a crowd holding five others.',
      'A figure on higher ground holds one wand against six rising from below.',
      'Eight wands fly diagonally through an open sky above the countryside.',
      'A watchful figure with a bandaged head holds one wand before a row of eight others.',
      'A figure struggles to carry a bundle of ten wands towards a town.',
      'A young traveller stands in a dry landscape, studying a wand held upright.',
      'An armoured rider holds a wand while riding a rearing horse.',
      'A queen sits on a lion-decorated throne, holding a wand and sunflower, with a black cat below.',
      'A king holds a wand on a throne decorated with lions and salamanders.',
    ],
  },
  Cups: {
    note: 'Cups are golden chalices.',
    scenes: [
      'A hand holds an overflowing cup above a pond, with streams of water and a dove overhead.',
      'Two figures exchange cups beneath a winged lion’s head and a staff entwined with snakes.',
      'Three figures raise their cups together in celebration, surrounded by fruit and flowers.',
      'A seated figure faces three cups while a hand from a cloud offers a fourth.',
      'A cloaked figure looks at three spilled cups, with two upright cups behind them.',
      'A child offers another child a flower-filled cup in a courtyard containing six cups.',
      'Seven cups float in clouds, each containing a different vision, such as jewels, a castle or a creature.',
      'A traveller walks away from eight stacked cups towards mountains beneath the moon.',
      'A seated figure with folded arms sits before a curved display of nine cups.',
      'A family celebrates beneath a rainbow containing ten cups, with a home in the distance.',
      'A young figure holds a cup with a small fish emerging from it.',
      'A knight on a walking horse holds out a cup while approaching a stream.',
      'A queen sits beside the sea, studying an elaborate covered cup.',
      'A king holds a cup and sceptre while seated on a throne surrounded by moving water.',
    ],
  },
  Swords: {
    note: 'Swords are straight steel blades under open, cloudy skies.',
    scenes: [
      'A hand emerges from a cloud holding an upright sword topped with a crown and hanging branches.',
      'A blindfolded figure sits beside water, holding two crossed swords beneath a crescent moon.',
      'Three swords pierce a heart beneath rain clouds.',
      'A figure rests on a stone tomb, with three swords hanging above and one displayed below.',
      'A figure gathers three swords while two lie nearby and two other people walk away.',
      'A boat carries passengers towards a distant shore, with six swords standing at its front.',
      'A figure carries five swords away from a camp, leaving two standing behind.',
      'A bound and blindfolded figure stands among eight swords on wet ground.',
      'A figure sits upright in bed with their face in their hands; nine swords hang on the wall.',
      'A fallen figure lies with ten swords in their back, while light appears on the horizon.',
      'A young figure holds a raised sword while wind moves their clothing and the surrounding trees.',
      'A knight charges forward on horseback with a raised sword beneath windswept clouds.',
      'A queen sits on a throne, holding an upright sword and extending an open hand.',
      'A king faces forward on a throne, holding an upright sword against a cloudy sky.',
    ],
  },
  Pentacles: {
    note: 'Pentacles are round golden coins containing five-pointed stars.',
    scenes: [
      'A hand emerges from a cloud holding a pentacle above a garden and an arched gateway.',
      'A figure juggles two pentacles joined by an infinity-shaped ribbon, with ships on waves behind.',
      'A craftsperson works with two collaborators beneath a stone arch displaying three pentacles.',
      'A seated figure holds one pentacle, balances one above their head and places a foot on each of two others.',
      'Two travellers move through snow beneath a lit window containing five pentacles.',
      'A figure holds scales and distributes coins to two kneeling people, with six pentacles above.',
      'A gardener leans on a tool, looking at a plant bearing pentacles, with another near their feet.',
      'A craftsperson engraves a pentacle at a workbench, surrounded by other finished and unfinished pentacles.',
      'A well-dressed figure stands in a vineyard containing nine pentacles, with a bird perched on their hand.',
      'Several generations of a family gather with dogs beneath an arch, surrounded by ten pentacles.',
      'A young figure stands in a field, carefully studying a pentacle held in both hands.',
      'A knight sits on a stationary horse, holding a pentacle beside cultivated fields.',
      'A queen cradles a pentacle on a garden throne, surrounded by plants and a small rabbit.',
      'A king holds a pentacle and sceptre on a bull-decorated throne surrounded by vines.',
    ],
  },
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-');

export const CARDS = [
  ...major.map(([numeral, name, scene]) => ({ id: slug(name), name, numeral, arcana: 'major', suit: null, scene, note: '' })),
  ...Object.entries(suits).flatMap(([suit, { note, scenes }]) =>
    scenes.map((scene, i) => {
      const name = `${ranks[i]} of ${suit}`;
      return { id: slug(name), name, numeral: '', arcana: 'minor', suit, scene, note };
    })
  ),
];

export const promptFor = (c) =>
  `Tarot card illustration of ${c.name}: ${c.scene} ${c.note} Classic Rider–Waite style, rich flat colours, no text or lettering.`.replace(/\s+/g, ' ');
