// What the News tab and Home's "Latest Updates" show, newest first.
// Written by hand for visitors: say what changed for a player, in plain
// language. Maintenance work stays in CHANGELOG.md.

export interface NewsItem {
  type: "new-quest" | "update" | "new-game";
  date: string; title: string; body: string;
  /** Full game name as used in GAMES — shows that game's cover. */
  game?: string;
}

export const NEWS: NewsItem[] = [
  { type:"update", date:"Dec 29, 2026", title:"61 more missable-quest warnings",
    body:"80 quests now tell you when they'll be lost for good, most of them in The Witcher 3. Use the Missable filter in the Library to see them all." },
  { type:"update", date:"Dec 29, 2026", title:"Easier to use on a phone",
    body:"Text and buttons are bigger, and search now sits near the top of the Library." },
  { type:"update", date:"Dec 29, 2026", title:"Quest pages get to the point",
    body:"The steps show sooner, and each quest links to the next one and to related quests." },
  { type:"update", date:"Dec 29, 2026", title:"A new Quest of the Week, every week",
    body:"Home now picks a different quest each week, along with a fresh set of featured quests." },
  { type:"update", date:"Dec 29, 2026", title:"Spotted a mistake? Tell us",
    body:"Every quest page now has a link to report something wrong. You'll need a free GitHub account to send it." },
  { type:"update", date:"Dec 29, 2026", title:"Every quest has its own link",
    body:"Share or bookmark any quest, and press Back to close it and return to where you were. Quest links also open offline once you've saved the site for offline use." },
  { type:"update", date:"Dec 29, 2026", title:"Smarter search",
    body:"Search now understands short names like \"bg3\" and \"totk\", words in any order, missing accents and small typos. The best match comes first." },
  { type:"update", date:"Dec 29, 2026", title:"Back up and restore your progress",
    body:"Save your progress to a file in Settings, then restore it on any device. Restoring adds to what's already there and never removes anything." },
  { type:"update", date:"Dec 29, 2026", title:"Much faster loading",
    body:"Opening the Library on a phone now downloads about 1.8 MB instead of 11 MB." },
  { type:"update", date:"Oct 28, 2026", title:"Better matching videos",
    body:"We rechecked the last unconfirmed quest videos and swapped 26 for ones made for that exact quest." },
  { type:"update", date:"Oct 26, 2026", title:"Fuller steps for 27 Odyssey quests", game:"Assassin's Creed Odyssey",
    body:"Short entries now have full walkthroughs, including the real riddle solutions for Pride of Place and Centaur Field. Tough Love is corrected too: the gentle choice saves Neleus, not Mikkos." },
  { type:"new-quest", date:"Oct 24, 2026", title:"More Witcher 3 encounters", game:"The Witcher 3: Wild Hunt",
    body:"Seven small encounters joined the library, including Drunken Rabble, A Dog's Life and Caravan Attack." },
  { type:"new-quest", date:"Oct 24, 2026", title:"More Hogwarts Legacy story quests", game:"Hogwarts Legacy",
    body:"Added Natty's Finding Focus, Harlow's Last Stand and Acting on Instinct, plus Poppy's A Dragon Debrief." },
  { type:"update", date:"Oct 23, 2026", title:"Hundreds of quests fact-checked",
    body:"We checked 703 entries against published guides and corrected wrong locations, rewards and steps, mostly in Assassin's Creed Odyssey, Assassin's Creed Valhalla and The Witcher 3." },
  { type:"new-quest", date:"Oct 23, 2026", title:"190 new Witcher 3 quests", game:"The Witcher 3: Wild Hunt",
    body:"Contracts, side quests, gear hunts, horse races and more, including Hearts of Stone and Blood and Wine. Another 79 older entries were corrected." },
  { type:"new-quest", date:"Oct 21, 2026", title:"129 Valhalla World Events", game:"Assassin's Creed Valhalla",
    body:"World Events from every region are now in the library, each with its own steps." },
  { type:"new-quest", date:"Oct 18, 2026", title:"Three missing Skyrim main quests", game:"The Elder Scrolls V: Skyrim",
    body:"Added The Horn of Jurgen Windcaller, A Cornered Rat and the optional Paarthurnax, in story order." },
  { type:"update", date:"Oct 18, 2026", title:"Deadfire's main story rebuilt", game:"Pillars of Eternity II: Deadfire",
    body:"The main quests now follow the game's real seven, from Stranded to The City Lost to Time." },
  { type:"update", date:"Oct 17, 2026", title:"Ghost of Yotei rewritten from the real tales", game:"Ghost of Yotei",
    body:"The main story and 91 side entries now follow what happens in the game, with the right people, places and rewards." },
  { type:"update", date:"Oct 14, 2026", title:"Steps next to every video",
    body:"Quests with a video now show written steps too, so you can follow along without pausing." },
  { type:"new-game", date:"Jul 18, 2026", title:"Assassin's Creed Odyssey added", game:"Assassin's Creed Odyssey",
    body:"The full base game: main story, side quests, the Cult of Kosmos, tombs, riddles and more." },
  { type:"new-game", date:"Jul 17, 2026", title:"Assassin's Creed Valhalla added", game:"Assassin's Creed Valhalla",
    body:"142 quests covering the base game's main arcs, each with steps." },
];
