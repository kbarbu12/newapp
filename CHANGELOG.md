# Changelog

Prod (`main`) deploys, newest first. Each entry lists the shipped PR(s) and a
short summary of what changed. See `DEPLOY.md` for the staging → prod flow.
The site's News tab is separate: add visitor-facing changes, in plain language,
to `redesign/src/news.ts`.

## 2026-12-29

- **More missable-quest warnings** — `v2.11.0` minor (#507).
  - 61 more quests now warn you before they're lost for good, 80 in total.
    Most are in The Witcher 3. Reason of State's cut-off is corrected.
- **Easier to use on a phone** — `v2.11.0` minor (#504).
  - Bigger text and buttons, and search sits near the top of the Library.
- **Better quest pages** — `v2.11.0` minor (#503).
  - The steps show sooner, with links to the next quest and related quests.
- **Fresh Home and News** — `v2.11.0` minor (#506).
  - Quest of the Week changes every week, and News is written for visitors.
- **Report a mistake, simpler welcome** — `v2.11.0` minor (#505).
  - Every quest has a link to report a mistake (needs a GitHub account). The
    welcome popup no longer offers reminders that didn't work.
- **Checklist updated** — `v2.11.0` (#508).

- **Every quest has its own link** — `v2.10.0` minor (#499).
  - Share or bookmark any quest, and press Back to close it and return to
    where you were.
  - Quest links also open offline once the site is saved for offline use.
- **Smarter search** — `v2.10.0` minor (#498).
  - Search now understands short names like "bg3", "totk" and "ac odyssey",
    words in any order, missing accents or apostrophes, and small typos.
  - The best match comes first.
- **Back up and restore your progress** — `v2.10.0` minor (#500).
  - Save your progress to a file in Settings, then restore it on any device.
    Restoring adds to what's already there and never removes anything.
- **Much faster loading** — `v2.10.0` minor (#497).
  - Opening the Library on a phone now downloads about 1.8 MB instead of
    11 MB.

## 2026-10-28

- **Video-candidates review (round 7)** — `v2.9.29` patch (#481–#495).
  - Rechecked the 73 title-check rows earlier rounds left unconfirmed:
    44 confirmed, 26 swapped to a video named after the quest, 2 left
    unverified with their walkthroughs (#179, #779).
  - AC Odyssey's #2141 and #1999 renamed to their in-game titles ("Of
    Minotaurs and Men", "Battle of Thermopylae (Prologue)").
  - Removed Hogwarts Legacy's made-up "Trafficking Talents" (#717).
  - Closed the stale "Upgrade quest videos" TODO; no owner review needed.

## 2026-10-27

- **Videos for the last 4 quests; video check closed** — `v2.9.28` patch
  (#477, #478, #479).
  - Metaphor's More's Task Chapters Two, Four and Five now point to guides
    for their archetype requirements, with fuller steps (Chapter Four lists
    its Commander rank 20 and Bardon rank 3 prerequisites).
  - Skyrim's Reparations now uses a walkthrough named after it.
  - Every quest now has a video named after it or a guide for exactly what
    it asks; no title-check row is left as is.
  - TODO.md and PROGRESS.md updated.

## 2026-10-26 (4)

- **Expand 27 short AC Odyssey entries with verified steps** — `v2.9.27`
  patch (#474, #475).
  - The Phase 3 leftovers: 27 entries with only 2–3 steps now have full
    walkthroughs checked against two or more guides each.
  - Pride of Place and Centaur Field have their real riddle solutions;
    Tough Love is corrected (the gentle choice saves Neleus, not Mikkos);
    Shroud of the Bear points to Chios bears.
  - TODO.md and PROGRESS.md updated.

## 2026-10-26 (3)

- **Branch cleanup recorded in TODO** — `v2.9.26` patch (#470, #471, #472).
  - TODO lists the branch check (all 265 old branches safe to delete), then
    marks the cleanup done: only `main` and `staging` remain, `staging` is
    protected, and PR branches now auto-delete after merge.
  - Docs only; no app or quest data changes.

## 2026-10-26 (2)

- **Confirm the last unconfirmed extras** — `v2.9.25` patch (#466, #467,
  #468).
  - AC Odyssey's Needle in a Haystack ostrakon is now confirmed by three
    sources: the haystack at the Farm of Elais on the east coast of Kynthos
    Hills.
  - 3 Witcher 3 unmarked encounters added (IDs 2955–2957): A Warm Welcome,
    The Price of Passage and Call of the Wild, each with steps and a
    video. Witcher 3 is now 300 / 290.
  - TODO.md and PROGRESS.md updated.

## 2026-10-26

- **Recheck the 52 left-as-is videos (round 5)** — `v2.9.24` patch
  (#457–#463, #464).
  - Every video round 3 left as is was searched again: 18 already matched
    under the quest title, 30 were swapped or fixed, 4 have no video
    anywhere and keep their step-by-step instructions.
  - Witcher 3 (8 match, 2 swapped), AC Valhalla (2, 2), Metaphor (4
    swapped), Jedi: Survivor (7 match, 20 fixed; 7 story missions renamed
    to the game's objective names), P5R Akechi (all-ranks playlist),
    Deadfire Tip of the Spear (swapped), Jedi: Fallen Order chests (match).
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (7)

- **Fix the entries flagged by the round-3 title check** — `v2.9.23` patch
  (#445–#454, #455).
  - God of War Ragnarök: made-up "Atreus's Search" and "Mimir's Knowledge"
    became The Curator – All Artefacts and All Lore Locations; The
    Applecore is now its area 100% guide.
  - Sekiro: the duplicate Corrupted Monk became the missing Snake Eyes
    Shirahagi; Shume Masaji Oniwa's name fixed.
  - Black Myth: Wukong: four entries that mixed two bosses now name one
    real boss each (Elder Jinchi, Non-Void, Captain Lotus-Vision, Violet
    Spider).
  - Zelda: Necluda Sky Crystal steps rewritten; Usazum typo fixed.
  - FF7 Remake: main story now uses the game's 18 chapter names, with the
    missing Chapter 6 added; Rat Problem and The Angel of the Slums fixed.
  - Jedi: Fallen Order: story entries use the game's chapters and Databank
    names; the made-up Weathered Monument entry became the Zeffo Second
    Sister rematch.
  - P5R: Will Seeds and Jose split into two entries (new #2954).
  - Deadfire: DLC entries tagged and given walkthrough videos.
  - Duplicates removed and merged: BG3 #115, FF7 Rebirth #74 and #125.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (6)

- **Video title check, round 3: the last 12 games** — `v2.9.22` patch
  (#431–#442, #443).
  - Every remaining quest video was checked with a YouTube search per quest
    title: Jedi: Fallen Order, Baldur's Gate 3, Cyberpunk 2077, FF7 Rebirth,
    Persona 5 Royal, Demon's Souls, Hogwarts Legacy, Horizon Forbidden West,
    Ghost of Yōtei, Pillars of Eternity II: Deadfire, Skyrim and Pillars of
    Eternity. 50 videos were swapped for guides titled after the quest.
  - Round 3 is complete: all 2,815 quest videos have been checked.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (5)

- **Video title check, round 3: Final Fantasy VII Remake** — `v2.9.21`
  patch (#428, #429).
  - The 30 FF7 Remake videos not checked in earlier rounds were checked
    with a YouTube search per quest title (or its chapter name): 14 match,
    15 swapped for chapter, boss or side-quest guides, 1 left as is.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (4)

- **Video title check, round 3: Elden Ring** — `v2.9.20` patch (#425,
  #426).
  - The 32 Elden Ring videos not checked in earlier rounds were checked
    with a YouTube search per quest title: 18 match, 14 swapped for
    full-questline or boss guides titled after the quest.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (3)

- **Video title check, round 3: Zelda: Tears of the Kingdom** — `v2.9.19`
  patch (#422, #423).
  - The 36 Zelda videos not checked in earlier rounds were checked with a
    YouTube search per quest title: 30 match, 5 swapped for guides titled
    after the quest, 1 left as is.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25 (2)

- **Video title check, round 3: Black Myth: Wukong** — `v2.9.18` patch
  (#419, #420).
  - The 37 Wukong videos not checked in earlier rounds were checked with a
    YouTube search per quest: 19 match, 17 swapped for videos titled with
    the boss or quest (one pointed at the wrong Shigandang fight), 1 left
    as is.
  - TODO.md and PROGRESS.md updated.

## 2026-10-25

- **Video title check, round 3: Sekiro** — `v2.9.17` patch (#416, #417).
  - The 39 Sekiro videos not checked in earlier rounds were checked with a
    YouTube search per quest title: 34 match, 4 swapped for videos titled
    with the boss's name, 1 left as is.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (9)

- **Video title check, round 3: Ghost of Tsushima** — `v2.9.16` patch
  (#413, #414).
  - The 40 Ghost of Tsushima videos not checked in earlier rounds were
    checked with a YouTube search per quest title: 27 match, 13 swapped for
    videos titled with the quest's name.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (8)

- **No quest or PR numbers in News** — `v2.9.15` patch (#409, #410, #411).
  - News cards no longer show quest or PR numbers: older updates were
    reworded to name the quests instead, and any number left in a future
    update is cut automatically.
  - The Oct 23 "Every quest has its own video" update now covers only the
    video changes, and the Oct 20 QA pass update no longer lists build
    tooling results.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (7)

- **Cleaner News tab** — `v2.9.14` patch (#405, #406, #408).
  - Internal maintenance notes (video title checks, release tooling) no
    longer show up as News, and News text no longer includes repo file
    paths or PR numbers.
  - News shows only finished work: notes about open items, flagged entries
    and follow-ups are left out.
  - The Oct 23 AC Valhalla fact-check note no longer gives A Dog's Rescue
    as an example; that change was reverted (Dandy is a fox).
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (6)

- **Video title check, round 3: Metaphor: ReFantazio** — `v2.9.13` patch
  (#402, #403).
  - The 37 Metaphor videos not checked in earlier rounds were checked with
    a YouTube search per quest title: 15 match, 15 swapped for videos titled
    with the quest's name (mostly main quests), 7 left as is (Prepare for
    the Final Battle and six More's Task chapters).
  - TODO's per-game table recounted from `title-check.json`: 382 videos
    left. TODO.md and PROGRESS.md updated.

## 2026-10-24 (5)

- **Video title check, round 3: God of War Ragnarök** — `v2.9.12` patch
  (#399, #400).
  - 68 quest videos checked with a YouTube search per quest title: 63
    match, 3 swapped for clearly titled videos (Forging Destiny, In the
    Dead of Night, Fit for a King), 2 left as is.
  - Flagged for the owner: Atreus's Search, Mimir's Knowledge and The
    Applecore aren't in-game quest names.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (4)

- **Fix A Dog's Rescue: Dandy is a fox** — `v2.9.11` patch (#396, #397).
  - AC Valhalla's A Dog's Rescue was wrongly changed to "a dog, not a fox"
    in #379. The guides agree the "dog" is a fox named Dandelion Puff, who
    joins Ravensthorpe after her owner dies. Summary, reward and walkthrough
    updated.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (3)

- **Video title check, round 3: Witcher 3, AC Valhalla, Jedi: Survivor** —
  `v2.9.10` patch (#390, #391, #392, #393, #394).
  - 475 quest videos checked with a YouTube search per quest title; 135
    swapped for clearly titled alternatives (Witcher 3 86, Valhalla 22,
    Jedi: Survivor 27), 41 left as is for the owner to review.
  - Results logged in `docs/video-candidates/title-check.json` and the
    round-3 table in `docs/video-candidates/README.md`.
  - TODO.md and PROGRESS.md updated.

## 2026-10-24 (2)

- **Fact-check leftovers, 4 Hogwarts quests and 7 Witcher 3 encounters** —
  `v2.9.9` patch (#385, #386, #387, #388).
  - The last 5 AC Odyssey ostraka with generic steps now have their
    solutions, and 3 Valhalla Jorvik events list every method the guides
    give.
  - Hogwarts Legacy: Natty's Finding Focus, Harlow's Last Stand and Acting on
    Instinct, plus Poppy's A Dragon Debrief (133 quests). Grief and Vengeance
    was corrected.
  - Witcher 3: Yustianna Disturbed, Drunken Rabble, Strumpet in Distress,
    Suspicious Shakedown, A Dog's Life, Looters and Caravan Attack (297
    quests).
  - TODO.md and PROGRESS.md updated.

## 2026-10-24

- **TODO and progress notes updated** — `v2.9.8` patch (#382). Docs only:
  TODO.md's "What's left" now sums up the finished fact-check (703 entries
  checked, 43 clear errors and 87 smaller problems fixed) and lists the open
  items; PROGRESS.md records the `v2.8.0` → `v2.9.7` releases.

## 2026-10-23 (8)

- **AC Valhalla fact-check: 26 entries fixed** — `v2.9.7` patch (#379). All
  109 AC Valhalla World Events the sample hadn't covered were checked against
  the guides. 7 had a clear error (for example King of Shitsby is at
  Cruwland and ends in a fight; Tiny Black Market's password and hoard map
  were made up) and 14 had a smaller one. 5
  entries got more detail. This completes the full fact-check pass.

## 2026-10-23 (7)

- **Witcher 3 fact-check: 31 entries fixed** — `v2.9.6` patch (#376). All
  245 Witcher 3 entries the sample hadn't covered were checked against the
  guides. 8 had a clear error (for example the Bear School map seller, the
  Missing Son reward, the High Stakes tip, the Ofieri saddle's stat and the
  Aerondight virtue proofs) and 21 had a smaller one. 2 entries got more
  reward detail.

## 2026-10-23 (6)

- **Smaller-games fact-check: 16 entries fixed** — `v2.9.5` patch (#373).
  All 69 remaining Cyberpunk, TotK, Jedi: Survivor, Hogwarts Legacy, Ghost
  of Tsushima, Deadfire and Pillars of Eternity entries were checked against
  the guides. There were 7 clear errors, 6 of them in Jedi: Survivor rumors:
  Pili is on Jedha, Zee's shop is on the Mantis, and the Raider Watchtower is
  at Riverbed Watch. There were also 6 smaller fixes, and 3 entries got more
  detail.

## 2026-10-23 (5)

- **AC Odyssey fact-check: 48 entries fixed** — `v2.9.4` patch (#370). All
  179 AC Odyssey entries the sample hadn't covered were checked against the
  guides. 8 had a clear error (for example Epiktetos's death, the Silver
  Griffin's clue, the Unified Front fleet, and the Tomb of Brizo and Alkaios
  Tomb locations) and 29 had a smaller one. 10 ostraka riddles that only had
  generic steps now have their solutions.

## 2026-10-23 (4)

- **Fact-check fixes for 30 quest entries** — `v2.9.3` patch (#366). A
  sample of 101 entries from `v2.7.0` and the Witcher 3 work was checked
  against the guides. 13 had a clear error (wrong location, price, timing or
  mechanic) and 17 had an unsupported or imprecise detail. All 30 are
  corrected across AC Odyssey, AC Valhalla, Witcher 3, Cyberpunk, TotK, Jedi:
  Survivor and Wukong. `TODO.md` records the error rate per game.

## 2026-10-23 (3)

- **Every quest has its own video** — `v2.9.2` patch (#363). The last five
  quests that shared a video now each have their own: Jedi: Survivor's Kle-0,
  Fenn Finau and Masi Finau (one combined bounty fight, so three different
  uploads of it) and Metaphor's Efflorescent Youth and Dental Distress.
  Docs: `TODO.md` updated with what's left (#361, #362).

## 2026-10-23 (2)

- **Release workflow no longer double-tags a deploy** — `v2.9.1` patch
  (#358). GitHub delivered the v2.8.0 push to `main` twice and the workflow
  tagged the same commit again as `v2.9.0`; it now skips any commit that
  already has a version tag. `v2.9.0` is a duplicate of `v2.8.0` (same
  commit, no extra changes); deleting it is on the owner list in `TODO.md`.
  No app or quest-data changes.

## 2026-10-23

- **Witcher 3 complete: 290 quests, every original entry corrected** — `v2.8.0`
  minor. 190 new Witcher 3 quests and 79 corrected originals (Witcher 3 goes
  from 100 to 290 entries):
  - **New quests:** main quests (#332), contracts (#335), White Orchard,
    Velen, Novigrad, Skellige and Kaer Morhen side quests (#336–#338), Hearts
    of Stone (#339) and Blood and Wine (#340), held-back quests once the guides
    agreed (#341), then Blood and Wine vintner's contracts, Wine Wars and side
    quests (#351), the virtues, Gwent and fist fights (#352), horse races,
    arena and Novigrad encounters (#353), Grandmaster gear hunts (#354) and
    the last unmarked encounters and Hearts of Stone treasure hunts (#355).
  - **Original entries corrected to match the guides:** several described the
    wrong quest, had templated steps, or the wrong main/side type (#342–#345,
    #348–#350). Videos that couldn't be confirmed were replaced.
  - Docs: session log and what's left (#345, #350, #354, #355); TODO list
    updates from a parallel session (#346, #347).

## 2026-10-21

- **Quest data: coverage gaps, real tips and Valhalla World Events** — `v2.7.0`
  minor. 155 new quests and 279 rewritten entries:
  - **New quests:** 129 AC Valhalla World Events across every region (#330);
    Hogwarts Legacy +9 (#307), Witcher 3 +6 (#308), Cyberpunk lifepaths +3
    (#309), Ghost of Tsushima main story +7 (#311), Black Myth: Wukong's
    Bishui Golden-Eyed Beast (#313); FF7 Rebirth target set to 73 (#314).
  - **Templated tips and summaries rewritten:** AC Odyssey cultists, main
    story, tombs, Lost Tales, romances, beasts and riddles (#316, #318–#323);
    Cyberpunk (#324), Jedi: Survivor rumors (#325), TotK (#326), Pillars of
    Eternity (#327) and Deadfire (#328). Next-session reminder added and
    retired (#317, #329).

## 2026-10-20

- **Turn on the Home and News tabs** — `v2.6.0` minor (#310). The site now
  opens on Home (featured quest, stats, shortcuts) and News lists the latest
  updates from this changelog. Old shared Library links (`?game=`, `?q=`,
  filters) still open the Library with their filters.

- **QA pass: app fixes, quest-data fixes and a faster first load** — `v2.5.0`
  minor. A full QA of the redesign and quest data
  (`docs/qa-session-2026-10-20.md`, PR #274) and the fixes from it:
  - **Library:** infinite scroll no longer stops after a search is cleared
    (#275); bad shared links no longer empty the Library (#276); the Default
    difficulty setting works (#278); Optional added to the Type filter (#285);
    progress stays in sync across open tabs (#277).
  - **Quest window and navigation:** cards open with the keyboard (#279) and
    the window stays open when its card leaves the list (#281), full-screen on
    phones (#291); the tab and game page live in the URL so Back/Forward and
    reload work (#287); no repeated place tiles (#288).
  - **Video, chat, polish:** playlist-only videos play (#282); chat recognises
    God of War and keeps difficulty/length filters (#283) and fits 320px
    phones (#284); accessible labels on Settings (#280), "1 quest" (#289),
    phone search row (#290), wishlist hint (#292), local-day streaks (#293),
    Escape closes Filters (#294).
  - **Points:** a game can be marked finished only with at least 50% of its
    quests done (#286).
  - **Build and assets:** real app icons (#295); covers ship with each build
    (#296); bundle split into chunks (#297) and walkthroughs/tips/rewards
    loaded lazily, cutting first-load JS from 672 kB to 349 kB gzipped (#304);
    13 unused dependencies removed (#298) and Vite 6.4.4 (#303).
  - **Not yet live:** Home and News fixes, and News now built from this
    changelog (#299, #302).
  - **Quest data:** 31 TotK shrine quests now type `side`, so they show under
    the Side filter on the classic site (#300); Valhalla's Order of the
    Ancients hunt is a side quest (#301).

## 2026-10-18 (3)

- **Check AC Odyssey videos and swap 48 weak ones** (PR #270) — `v2.4.15`
  patch. 294 of 344 AC Odyssey videos matched their quest title; 48 were
  swapped for videos that name the quest, and one quest was renamed to its
  in-game title, Till Death Do Us Part.
- **Check Hogwarts Legacy videos and swap 24 weak ones** (PR #271). 94 of
  120 matched; 24 swapped; one quest renamed to its in-game title, Foal of
  the Dead.

## 2026-10-18 (2)

- **Replace the last 4 YouTube search links with real videos** (PR #268) —
  `v2.4.14` patch. Four quests in Metaphor (one with corrected relic steps),
  Deadfire and BG3 now embed real videos. Every quest now has a real video:
  2,461 quests, 2,459 videos, 2 playlists, 0 search links.

## 2026-10-18

- **Add 3 missing Skyrim main quests** (PR #265) — `v2.4.13` patch. The
  Horn of Jurgen Windcaller, A Cornered Rat and the optional Paarthurnax, in
  story order with steps and videos; Alduin's Wall steps fixed.
- **Rebuild Deadfire main quests to match the game** (PR #266). The main
  line now follows the real seven quests: Stranded, To Hunt a God, The Veins
  of Eora (new), A Distant Light, He Waits in Fire, The Coming Storm and
  The City Lost to Time (moved from Side Quest to Main Quest). Made-up titles
  replaced and a duplicate removed. Quest count 2,458 → 2,461.

## 2026-10-17 (7)

- **Rewrite Ghost of Yotei side content from walkthroughs** (PRs #258–#263,
  one per region) — `v2.4.12` patch. 91 of the 103 side entries (side
  tales, sensei tales, bounties, post-game) had invented NPCs, places and
  steps; each now follows the real tale or bounty (start, objectives,
  reward, tip). Real sensei restored (Takahashi, Ina, Yoshida, Enomoto); 9
  entries moved to their correct region and A Brokered Trust / The Tooth
  Breaker re-filed as bounties. The 7 Mythic Tales and 5 other entries were
  already accurate.

## 2026-10-17 (6)

- **Rebuild Ghost of Yotei main story from the real Main Tales** (PR #255)
  — `v2.4.11` patch. The ten Atsu's Journey entries had invented content;
  each now follows the real tale (the Snake, the Old Inn, Hanbei and the
  dual katana, Lord Saito's training fortress, the ronin's lead, the Oni,
  the Kitsune, the Saito brothers, Call of the Hunt, the Final Hunt of the
  Onryō). Call of the Hunt replaces the made-up "The Saito Brothers
  (Part 2)".

## 2026-10-17 (5)

- **Resolve the last YouTube search links** (PRs #241–#249) — `v2.4.10`
  patch. 15 of the 19 remaining search links get real videos, and the
  entries behind them are fixed: Skyrim Reparations is now the Thieves Guild
  expulsion quest, Horizon War Totems the God of War Easter egg, BG3's
  Netherstone quest split into Get Gortash's Netherstone and Get Orin's
  Netherstone, a BG3 quest renamed Acquire the Gauntlets for Helsik, two
  Metaphor entries corrected, Witcher 3 Wine Wars: Consorting rewritten.
  Made-up entries Pillars of Eternity The Dozen's Dispute and one Sekiro
  entry removed.
- **Duplicate and mislabelled quests** (PRs #250–#253). Two Witcher 3
  duplicates merged into their originals; Skyrim Alduin's Bane, Season
  Unending and The Fallen renamed to match their content, one Skyrim
  walkthrough fixed and a duplicate removed; two Deadfire duplicates removed
  and one entry renamed The Coming Storm; a Cyberpunk duplicate merged into
  Nocturne Op55N1. Quest count 2,465 → 2,458.

## 2026-10-17 (4)

- **Merge Witcher 3 duplicate Nameless quests into #601** (PR #238) —
  `v2.4.9` patch. #601 "Nameless" is now the Hindarsfjall main quest with
  a 5-step walkthrough and video; duplicate #371 "The Nameless" removed.
- **Fix Black Myth: Wukong boss entries and remove a duplicate** (PR #239).
  Entries now cover Whiteclad Noble, Baw-Li-Guhh-Lang (new), the Venom
  Daoist (replacing the made-up "Duo of Corruption") and Keeper of the
  Flaming Mountains & Yin-Yang Fish; a duplicate of The Five Element Carts
  was removed and that quest is now filed under Chapter 5. Quest count
  2,466 → 2,465.

## 2026-10-17 (3)

- **Data fixes from the video check** (PRs #220–#223) — `v2.4.8` patch.
  Two Skyrim quests renamed to Volskygge and Ansilvund, and the Stormcloak
  fort battles now note they need Season Unending to hand over the hold;
  a Horizon entry rewritten as The Wound in the Sand; a BG3 entry is now
  Impress the Murder Tribunal and Help the Cursed Monk is rewritten; BG3
  and Deadfire duplicates removed. Quest count 2,468 → 2,466.
- **57 more hand-picked YouTube videos across 13 games** (PRs #221,
  #224–#236). Only 23 quests are left on a YouTube search link.

## 2026-10-17 (2)

- **Apply verified YouTube videos to 17 games** (PRs #202–#218) — `v2.4.7`
  patch. 1,364 quests switch from a YouTube search link to a real embedded
  video: Valhalla 134, BG3 84, Cyberpunk 120, Demon's Souls 7, Elden Ring
  38, FF7 Rebirth 53, Ghost of Tsushima 35, Ghost of Yōtei 103, Horizon
  FW 52, Metaphor 36, P5R 47, Pillars I 106, Deadfire 110, Sekiro 23,
  Skyrim 130, TotK 214, Witcher 3 72. Only candidates that passed the
  title check or were swapped to a checked alternative (#201) were applied;
  76 unverified or doubtful ones stay as search links. Walkthrough steps
  are kept alongside every video.

## 2026-10-17

- **Add video title-check results for all 1,440 video candidates** (PR #195)
  — `v2.4.6` patch. Docs only: `docs/video-candidates/title-check.json`
  records whether each candidate video came up in a YouTube search for its
  quest title (1,308 / 1,440 match), with alternatives and data notes.
- **Fix 4 Witcher 3 quest titles to their in-game names** (PR #196) — #367
  The Final Trial, #609 Evil's Soft First Touches, #611 A Midnight Clear,
  #634 Scavenger Hunt: Grandmaster Manticore Gear.
- **Fix Horizon Forbidden West title: Blood Choke -> The Blood Choke**
  (PR #197).
- **Fix 2 Baldur's Gate 3 quest titles to their in-game names** (PR #198) —
  #978 Avenge Glut's Circle, #1010 Visit the Emperor's Old Hideout.
- **Fix 3 Skyrim quest titles to their in-game names** (PR #199) — #1489
  Rescue from Fort Kastav (text rewritten to the prisoner rescue), #1523
  Mehrunes Dagon: Pieces of the Past (moved to Daedric Quests), #1533
  Silenced Tongues.

## 2026-10-16

- **Fix Valhalla quest title: The Son of Jorvik -> This Son of Jorvik**
  (PR #192) — `v2.4.5` patch. The quest now uses its in-game title.
- **Remove duplicate Witcher 3 quest: The Merry Widow (Contract) (#353)**
  (PR #193). Kept #628 "Contract: The Merry Widow". Quest count
  2,469 → 2,468.

## 2026-10-15 (4)

- **Fail the quest audit on filler step text and label-only tips** (PR #190)
  — `v2.4.4` patch. Tooling only: `scripts/audit.js` now errors on template
  step phrases and label-only aiTips, so CI and the deploy gate block them.
  No app or data change.

## 2026-10-15 (3)

- **Fix the last 17 AC Odyssey riddles and restore 2 removed by mistake**
  (PR #188) — `v2.4.3` patch. Every riddle now has a real region and
  content (no template riddles left); new Malis region; "Beneath Theseus'
  Dreams" and "'Til Death Do Us Part" restored (#180 removed them in error).
  Quest count 2,467 → 2,469.
- **Remove empty Paradise Islands filter and move To the Edge of the World
  to Petrified Islands** (PR #187). Empty "Forest Islands" and "Peloponnese"
  filter options also removed (#188).

## 2026-10-15 (2)

- **Log 2026-10-15 quest data cleanup and v2.4.1 deploy in PROGRESS.md**
  (PR #185) — `v2.4.2` patch. Docs only: brings the session log up to date.
  No app or data change.

## 2026-10-15

- **Quest data cleanup across six games** — `v2.4.1` patch (PRs #170–#183).
  - **AC Odyssey** (#171, #172, #177, #183): 49 cultists, romances and Lost
    Tales got real regions; 18 riddles got correct regions and, for 10, the
    tablet and answer spots; 10 story quests warn about the choices that
    matter (Nikolaos, the Lagos chain, the family ending); island regions now
    match the game (Lesbos/Chios → Petrified Islands, Lemnos/Thasos → new
    Hephaistos Islands, Keos → Pirate Islands).
  - **Deadfire** (#173, #174): 28 bounties and 18 faction quests got their
    own tips; 12 bounties are ship fights and now say so; 10 faction quests
    got real steps.
  - **Cyberpunk** (#175): 17 gigs got their own tips; Big Pete's reward
    claim fixed.
  - **Jedi: Survivor** (#176, #182): 8 rumors fixed (rewards, givers);
    4 missing rumors added (#2588–#2591).
  - **Ghost of Tsushima** (#178, #179): 39 companion and mythic tales
    rewritten from guides (filler steps replaced); A Gathering Storm is Act 3.
  - **Pillars of Eternity** (#181): 14 bounties got their own tips and 7 got
    real target locations.
  - **Removed 12 unconfirmed quests** (#180): 7 Jedi: Survivor rumors, 4 AC
    Odyssey riddles, Ghost of Tsushima's "The Coward's Deception".
  - Quest count 2,475 → 2,467.
- Session log update (PR #170), docs only.

## 2026-10-14

- **Walkthrough steps everywhere** — `v2.4.0` minor (PRs #126–#168).
  - **Show walkthrough steps alongside the video** (PR #127): quests with a
    video now also show their step list.
  - **Steps for every video quest** (PRs #128–#145, except #130, #135 and
    #143): Hogwarts Legacy, God of War Ragnarök, Jedi: Survivor and Fallen
    Order, Wukong, FF7 Rebirth, Cyberpunk, Metaphor, Witcher 3, Horizon,
    Demon's Souls, Ghost of Tsushima, Ghost of Yōtei, P5R and Pillars, with
    data fixes along the way.
  - **AC Odyssey expansion** (PRs #146–#154): ~200 quests' 1–3-step lists
    expanded from guides (story, side quests, Cult of Kosmos targets, Lost
    Tales, romances, beasts, tombs, riddles).
  - **Template steps replaced** (PRs #155–#162): Cyberpunk gigs (wrong
    districts/fixers fixed), Deadfire and Pillars bounties (real target
    locations), TotK, P5R Mementos, Skyrim contracts/forts, Yōtei, Valhalla.
  - **Leftovers made plain and safe** (PRs #163–#168): entries no guide
    confirmed lost their invented details and got plain steps.
  - **Last placeholder text replaced** (PR #126): 6 AC Odyssey quests and 1
    Deadfire quest.
  - **Removed fake/duplicate quests** (PRs #130, #135, #143): Hogwarts
    #509 and #868, an FF7 Rebirth quest, a Witcher 3 contract duplicate and
    a Yōtei duplicate. Quest count 2,480 → 2,475.

## 2026-10-13 (3)

- **Log 2026-10-13 quest removals and v2.3.16 deploy in PROGRESS.md**
  (PR #125) — `v2.3.17` patch. Docs only: brings the session log up to date
  (PR #122/#123/#124, prod QA results, open items). No app or data change.

## 2026-10-13 (2)

- **Replace generic AI tips and rewards on 105 AC Odyssey side quests**
  (PR #122) — `v2.3.16` patch. Each gets a quest-specific tip and a specific
  reward (named items where guides list them, e.g. Secretive Gauntlets, Bow
  of the Muses, Atlantean Blade).
- **Remove 4 duplicate/fake quests** (PR #123). Three AC Odyssey
  duplicates of Xenia's treasure hunts and Skyrim "Rescue from Fort Amol"
  (not a real quest). Quest count 2,484 → 2,480.

## 2026-10-13

- **Replace placeholder text on 62 Pillars of Eternity quests** (PR #119) —
  `v2.3.15` patch. Real summary, tip, walkthrough and reward for each,
  verified against guides. Regions fixed (Elms' Reach quests, At the Mercy of
  the Tribes and True to Form → Twin Elms; Siege of Crägholdt → White March;
  The Grey Sleeper → Longwatch Falls). Unworn Eorn → Unwanted. Removed a
  duplicate and "The Final Confrontation" (not a quest). Quest count
  2,486 → 2,484.
- **Replace placeholder text on 34 Deadfire quests** (PR #120). Same
  treatment; Helping Hands moved from Main Quest to Side Quest. Her Last
  Request left unchanged (no guide details).

## 2026-10-12

- **Remove 29 fabricated/duplicate quests and fix 3 Skyrim entries** (PR #117) —
  `v2.3.14` patch. Quest count 2,515 → 2,486. Removed 2 duplicates (#613, #1515)
  and 27 invented or placeholder entries: Ghost of Yōtei (5), Horizon Forbidden
  West (2), Sekiro (1), Skyrim (2), Pillars of Eternity (5, incl. two Deadfire
  quests filed under PoE1) and Deadfire (12, incl. 5 invented companion quests).
  Fixed #1469 Master of the Mind → The Staff of Magnus, #1491 Rescue from Fort
  Neugrad → Stormcloaks, #1492 Liberation of Skyrim → Battle for Windhelm.
  Also adds `docs/video-candidates/` (1,441 proposed YouTube links awaiting
  review; not used by the app).
- Also ships the 2026-10-10 (2) session log in `PROGRESS.md` (PR #116).

## 2026-10-10 (2)

- **AC Odyssey main-quest regions, all chapters** (PR #110) — `v2.3.13` patch.
  20 more main quests moved to their real regions: Equal Employment
  Opportunity Program → Phokis; Eppie quests → Boeotia; Megaris campaign →
  Megaris; Memories Awoken → Phokis; Olympic Games quests → Elis; Lagos
  quests → Arkadia; The Conqueror → Boeotia; The Battle of Pylos → Messenia
  (new Region filter option); We Will Rise → Northern Greece.
- **AC Odyssey side-quest placeholder text replaced** (PR #111, PR #112, PR #113,
  PR #114). 95 of the 101 side quests that shared the generic "A regional side
  quest in …" text now have real summaries and walkthroughs from guides. Title
  fixes: Dagger to the Heart, Handle with Care, Death Comes for Us All, Have You
  Seen My Mikkos?. 7 Lesbos/Chios quests moved from Northern Sporades to
  Petrified Islands. 6 entries with no guide source left unchanged (#2143,
  #2149, #2151, #2168, #2170, #2180).
- Also ships the 2026-10-10 session log in `PROGRESS.md` (PR #109).

## 2026-10-10

- **Fix AC Odyssey Chapter 5 main-quest regions** (PR #107) — `v2.3.12` patch.
  13 Chapter 5 main quests were filed under Cyclades Islands. Moved To Find
  a Girl → Monger Down to **Korinthia**, First Do No Harm → Ashes to Ashes to
  **Argolis**, and Abandoned by the Gods → Athens' Last Hope to **Attika**.
  Rewrote Ashes to Ashes' summary and walkthrough (altar → forest shrine →
  save the baby or chase Chrysis). Also ships the 2026-10-06 session log in
  `PROGRESS.md` (PR #106).

## 2026-10-06

- **Fix AC Odyssey duplicate Ostraka entries** (PR #104) — `v2.3.11` patch.
  Removed 4 Side Quest entries (#2081 Record Sunshine, #2082 Happy Hour,
  #2083 Pressed for Time, #2084 A Specific General) that duplicated existing
  Ainigmata Ostraka riddles and only had placeholder text and search-URL
  videos. Corrected those 4 Ostraka entries' regions: Happy Hour and Record
  Sunshine → Megaris (was Attika); Pressed for Time and A Specific General →
  Phokis (was Northern Greece). AC Odyssey now 349 quests (was 353), with 0
  search-URL videos.

## 2026-08-25

- **Metaphor: ReFantazio + Persona 5 Royal video-link fixes** (PR #101, PR #102)
  — `v2.3.9` patch. Owner video-checked both games' "Watch guide" links.
  Metaphor: ReFantazio: replaced 18 dead/incorrect video links (quest count
  unchanged at 76). Persona 5 Royal: replaced 10 dead/incorrect video links
  (quest count unchanged at 66). Final Fantasy VII Rebirth was also checked
  in this pass — every link confirmed correct, no changes needed.

## 2026-08-24

- **Ghost of Tsushima + Hogwarts Legacy video-link fixes** (PR #97, PR #98) —
  `v2.3.7` patch. Owner video-checked both games' "Watch guide" links.
  Ghost of Tsushima: replaced 21 dead/incorrect video links, and split 3
  quests that each bundled two unrelated collectibles under one video into
  6 standalone entries with their own dedicated video (Haiku & Hot Springs;
  Pillars of Honor & Duels; Mongol Artifacts & Records) — now 74 quests, up
  from 71. Hogwarts Legacy: replaced 2 dead video links and removed 2
  quests the owner confirmed don't exist in the game (The Unnatural
  Animagus, E is for Erised) — now 122 quests, down from 124.

## 2026-08-12 (3)

- **Star Wars Jedi: Survivor video-link fixes** (PR #95) — `v2.3.5` patch. Owner
  spot-check of the Survivor "Watch guide" links replaced 41 entries: incorrect,
  unavailable, or too-long videos, plus converting the remaining
  `results?search_query=` search-URL fallbacks (rumor quests, exploration/recruit
  tasks) to specific `watch?v=` guides — Survivor now has 0 search-URL videos.
  Kle-0, Fenn Finau and Masi Finau (same arena) share one video; `audit.js`
  gained a `SHARED_VIDEOS` allowlist so intentional same-location shares pass
  the reused-video check.

## 2026-08-12 (2)

- **God of War Ragnarök video-link fixes** (PR #94) — `v2.3.4` patch. Owner
  spot-check of the Ragnarök "Watch guide" links flagged 2 entries whose YouTube
  video was incorrect: #46 Defend Your Valor and #443 Sigrún's Curse. Replaced
  both with owner-supplied correct guides. The other 66 Ragnarök entries were
  confirmed correct.

## 2026-08-12

- **Elden Ring video-link fixes** (PR #93) — `v2.3.3` patch. Owner spot-check of
  the Elden Ring "Watch guide" links (part of the per-game video-verification
  effort) flagged 5 entries whose YouTube video was unavailable or incorrect.
  Replaced the links for #239 Malenia, #241 Dragonlord Placidusax (was a
  location guide, not a boss fight), #1011 Become Elden Lord, #1012 Roderika's
  Questline, and #1013 Thops' Questline with owner-supplied correct guides. The
  other 65 Elden Ring entries were confirmed correct.

## 2026-08-08

- **Black Myth: Wukong — real YouTube video links** (PR #90) — `v2.3.2` patch.
  First game in the "search URL → specific `watch?v=` link" effort. Converted
  the game's search-URL boss/quest videos to specific YouTube guides (sourced via
  YouTube-filtered search, then owner-reviewed). Wukong now 35 real `watch?v=`
  videos + 4 search-URL fallbacks (each with a full step-by-step walkthrough);
  the fallbacks are paired-boss / ambiguous entries where no single video fits.

## 2026-08-07

- **Skyrim quest-data compliance fix** (PR #85) — `v2.3.1` patch. Phase 3
  verification of The Elder Scrolls V: Skyrim closed a compliance gap where 54
  entries had only a search-URL video and a 1-step stub walkthrough. Expanded 50
  entries to accurate multi-step walkthroughs (Thieves Guild radiant jobs, Dark
  Brotherhood contracts, College of Winterhold ritual spells, both Civil War
  fort campaigns, dungeon quests), renamed a mislabeled entry to "The Blessings
  of Nature (Kynareth)", and removed 3 redundant cross-reference stub entries
  whose real versions already exist. Skyrim now 145 quests. Also verified
  **AC Valhalla** (142) and **Cyberpunk 2077** (148) as complete and accurate —
  no changes needed — completing Phase 3.
- **Promote Phase 2 games to production** (PRs #81, #82) — `v2.3.0` minor
  release. Ships the Game-Verification Phase 2 batch:
  - **Horizon Forbidden West** (PR #81) — the base game was already
    comprehensively covered, but the Burning Shores DLC had only two entries
    and both used fabricated quest names. Replaced them with the DLC's real 9
    quests (6 main: To the Burning Shores, Heaven and Earth, The Stars in Their
    Eyes, For His Amusement, His Final Act, Epilogue; 3 side: A Friend in the
    Dark, The Splinter Within, In His Wake). HFW now 76 quests.
  - **Metaphor: ReFantazio** (PR #82) — quest coverage verified complete (76,
    100% of target); fixed the region taxonomy by adding a **Brilehaven** filter
    option and re-tagging its 6 Port Brilehaven side quests (Dental Distress,
    Efflorescent Youth, Soldier's Solace, The Chalice vs. The Brew, Superior
    Scrimshaw, Deeds and Diversions) from their mis-assigned regions.
  - Also verified **Ghost of Yotei** as complete and accurate (119 quests; every
    category count matches authoritative sources) — no data changes needed.
- **Promote Phase 1 games to production** (PRs #76, #77, #78) — `v2.2.0`
  minor release. Ships the Game-Verification Phase 1 batch:
  - **Pillars of Eternity 1 & 2** (PR #76) — added 185 quests from the
    supplied canonical lists (POE1 115 total, POE2 127 total), each with an
    accurate summary, aiTip, step-by-step walkthrough, reward, and video;
    switched both games' sub-filter to **Quest Type** (Main/Side/Companion/
    Faction/Task/Bounty, plus Expansion for Deadfire) via a new `category`
    field on every POE entry.
  - **Persona 5 Royal** (PR #77) — completed the Mementos Requests to the
    canonical **32**: removed 6 non-canonical/placeholder entries, kept the 4
    canonical existing ones, and added 28 more (P5R now 66 quests).
  - **Black Myth: Wukong** (PR #78) — added the two genuinely-missing Chapter 4
    Purple Cloud Mountain secret bosses, **the Duskveil** (rewards the Weaver's
    Needle) and **Daoist Mi** (rewards the Violet Hail Transformation); Wukong
    now 39 quests.
  - Also verified **SW Jedi: Fallen Order** and **SW Jedi: Survivor** as already
    complete and fully compliant — no data changes needed.
- **Promote redesign + Quest Assistant + 3 verified games to production**
  (PR #50) — `v2.0.0` major launch. Ships the full redesign (quest-type badges,
  chapters/acts, game page, 4-tab Library, gamification, chatbot deep-links,
  first-visit welcome), the Quest Assistant (Tiers 1–4 intents with
  stemming/synonym retrieval and missable/progression handling), and verified
  quest data with full walkthroughs for Final Fantasy VII Remake, Elden Ring,
  and Baldur's Gate 3.
- **Add semver tagging + GitHub Releases for prod deploys** (PRs #49, #51, #52)
  — every push to `main` now auto-tags a semver version and cuts a GitHub
  Release via `release.yml` (bump level from a `[major]`/`[minor]`/patch token in
  the merge subject). Rewrites `REVERT.md` around tag-based rollback and adds a
  Versioning & rollback section to `DEPLOY.md`. This deploy tagged `v2.0.0`
  (baseline `v1.0.0` on the prior prod state).

## 2026-07-18

- **Add quest-type Category filter to Assassin's Creed Valhalla (England Arc)**
  (PRs #43, #44) — reclassified all 142 Valhalla entries' `category` from
  granular story-arc names into five quest-type buckets (Main Story · England
  Arc · Mythology · Vinland Saga · Order of the Ancients) and preserved each
  original arc name in a new `arc` field (passed through `gen-data.mjs`). Adds a
  **Category** sub-filter alongside the existing **Region** filter in the
  Valhalla `subFilterConfig`.
- **Add Assassin's Creed Odyssey (353 entries) with Category & Region filters**
  (PR #42) — new game with the complete base-game catalog: 72 main-story quests,
  118 side quests, 10 Lost Tales of Greece, 43 Cult of Kosmos, 8 Legendary
  Beasts, 4 Mythical Creatures, 16 Romances, 22 Tombs, 60 Ainigmata Ostraka,
  each enriched with summary, aiTip, difficulty, length, reward and a
  step-by-step walkthrough. 349/353 entries carry a real, dedicated
  `youtube.com/watch?v=` walkthrough video (the 4 without share names with
  Ainigmata Ostraka riddles and keep authored walkthroughs). Expands the
  redesign with game-driven **Category** and **Region** sub-filters (new
  `category` field passed through `gen-data.mjs`; regions normalized to a
  canonical set), and registers the game in `gameImages` + `subFilterConfig`
  with cover art.

## 2026-07-17

- **Exempt CHANGELOG/TODO edits from the one-PR-per-change rule** (PR #41) —
  pure `CHANGELOG.md`/`TODO.md` edits now ride along with the change they
  describe instead of requiring a dedicated PR.
- **Add TODO list for deferred owner work** (PR #40) — added `TODO.md` tracking
  the deferred live-site prod QA (rule 3, blocked by the environment network
  policy) and the merged branches awaiting manual deletion.
- **Add QA & release rules and this changelog** (PR #39) — CLAUDE.md now requires
  a QA test after every staging push, a changelog entry after every prod deploy,
  and a QA test after every prod deploy. Added `CHANGELOG.md` (this file) and
  backfilled the day's earlier deploys.
- **Add PR template and require a titled PR per change** (PR #38) — added
  `.github/pull_request_template.md` (type-of-change, quest-data checklist,
  verification, deploy target) and a CLAUDE.md rule that every change ships as
  its own PR titled after the change.
- **Add Assassin's Creed Valhalla (142 quests)** (PR #37) — new game with 142
  fully enriched base-game main-arc quests (summary, aiTip, location, difficulty,
  length, reward, step-by-step walkthroughs), registered in `gameImages` and a
  22-region `subFilterConfig`. Includes a difficulty-value fix (`Easy` → `Low`)
  caught during QA rendering.
