# Task List

Playtest feedback, sorted by priority.

- **P0**: Broken or wrong behaviour. Fix first.
- **P1**: Rules and features that change how the game plays.
- **P2**: Usability and readability.
- **P3**: Polish and animation.

---

## P0: Bugs

- [x] **Multiplayer: other player's pawn not rendering**
  In multiplayer matches, the other player's pawn doesn't show up. Only a flickering black circle marks its position.

- [x] **Scene changes don't sync**
  When one player changes the scene, it must change for every other player in the match too.

- [x] **Pawn can be dragged on the board**
  Once a pawn is on the board, players must never be able to drag it. Only Willpower movement cards move the pawn.

- [x] **Boss changes target outside its turn**
  The boss may only adjust its target during its own turn.

- [x] **Wrong highlight colour around the boss when its shield breaks**
  When the boss's shield breaks, the hexes around the boss are highlighted red. They should be green.

- [x] **Boss card doesn't show current HP**
  The core number on the boss card must update to show the boss's current HP.

## P1: Rules and gameplay

- [x] **Movement must use the full committed amount**
  A player must spend the full movement amount they committed to. Only highlight destinations that use exactly that amount. If no destination fits, the move is not allowed.

- [x] **Knocked out at 0 HP**
  When a player reaches 0 HP, they are knocked out. When knocked out:
  1. The life dice breaks. It comes back when the player revives.
  2. The player discards their hand.
  3. The player loses all equipment.
  4. The player shuffles their deck.
  5. The Awaken card stays where it is. It is **not** shuffled into the deck.

  While knocked out, the player can't play until they are revived.
  Keep the life dice, and make it more visible in the UI.

- [x] **Revival roll**
  A knocked-out player rolls a d20 at the start of each of their turns to revive:
  - On 1–10, they revive with 1 HP.
  - Each failed roll lowers the success range by 1 (1–9, then 1–8, and so on).
  - They can spend 5 crystals to reroll without lowering the range.
  - After the player revives, the range resets to 1–10.

- [x] **Spending tokens (for example, Astruca's)**
  Astruca receiving tokens is correct. At the start of a player's turn, if they have tokens, ask whether they want to spend them and where.

- [x] **Spell cards**
  Spell cards get a different card frame. Spell cards have no Attack, Defense or Movement values.

- [x] **Rename "death" to "knocked out"**
  Everywhere in the game, the cards and the rules, replace "die", "dead" and "death" with "knocked out" (for example "Knocked out", "is knocked out"). Characters who can't come back are "out for good".

- [x] **Boss ignores knocked-out characters**
  The boss never picks a knocked-out character as its target. They become targets again once they revive.

- [x] **Knocked out twice: out for good**
  The second time a character is knocked out, they are out for good. They don't roll to revive and can't play for the rest of the match.

- [x] **Game over at two characters down**
  The game is lost as soon as two characters are down at the same time. Down means knocked out or out for good, in any mix.

- [x] **Cursed when out of Miasma**
  A player with no Miasma left becomes Cursed:
  - They lose 1 HP at the start of each of their turns.
  - The curse ends as soon as they gain Miasma again.
  - Show clearly on their character and player area that they are Cursed.

## P2: Usability and readability

- [x] **iPad and touch screens**
  The game is very hard to use on iPad. Add board rotation and make camera controls work well with touch.
  On touch screens, dragging a finger should grab the board and move it with the finger. Today the drag points the camera at where to look instead. Navigation should feel natural, like moving a map.
  Done: one-finger drag now grabs the view in the seat view and pans the table in the free camera; pinch zooms and two-finger twist turns. In the seat view a two-finger twist turns the board one hex side (the board view keeps its turn buttons, larger on touch screens). A tap on the peeking hand or the bottom edge raises the view to the hand. Taps allow more finger wobble. The page no longer zooms, scrolls or shows long-press menus. Still to test on a real iPad.

- [x] **Camera indicator**
  Only in Bird view, Board view and Willpower view: show a frame around the screen with a **Back** button that returns to the player's seat view.

- [x] **Player area text is never visible**
  The text under the Awaken, Miasma, Discard and Deck areas can't be seen. Make it readable.

- [x] **Inspect artifacts and tokens**
  Clicking an artifact or token opens it in card inspect mode.

- [x] **Highlight usable card parts**
  Replace the lavender outlined square with a rotating 3D prism next to each part of the card that can be used.

- [x] **Bigger coin and coin target**
  Make the coin and coin target bigger on screen. Their values don't change.

- [x] **Boss cards in the UI**
  Show the boss AI card under the boss armor card, in the same style as the armor card.
  A **Boss** button shows and hides the boss armor and boss attack cards.

- [x] **Board colour**
  Make the board dark grey.

- [x] **Boss AI card position during boss attacks**
  When the boss attacks, the boss AI card floats on the right side of the screen instead of at the top.

- [x] **Lower the hand only after committing Willpower**
  The hand only slides down once the player has placed at least one card under Willpower.

- [x] **Setup wizard: join a match**
  Add a "Join match" option to the setup wizard.

- [x] **Setup wizard: remove Skip**
  Remove the "Skip" option from the wizard. No shortcut replaces it.

- [x] **Character selection: present Awaken**
  When a player picks a character, present the Awaken card and explain the Awaken mechanic. Then move the card into their player area.

- [x] **Check the campaign download**
  Check what the campaign download includes.

## P3: Polish and animation

- [x] **Shield value on the board**
  Show the boss's shield value on the board.
  Done: each hex next to the boss shows that side's armor value, painted on the stone and readable from outside the board (6 and 9 are underlined). Broken sides show the green mark instead.

- [x] **Turn change animation**
  Play an animation when the turn changes.
  Done: a moment with the new turn number, who plays, who sits out and the draw.

- [x] **Phase indicators**
  Make it clear when the resolution phase starts, and show each phase of the round.
  Done: a phase bar at the top centre (Turn N · Prepare · Players act · Boss acts · Next turn), and a "Resolution" moment with the order of play when everyone is ready.

- [x] **Pawn action animations**
  Animate every pawn action (move, attack, abilities and so on). Use the combat animation style of Final Fantasy Tactics as the reference. These animations play inside the cinematic moments below.
  Done: hop with squash and stretch when walking, wind-up and lunge to attack, white flash and knockback when hit, float and spin when casting, topple backwards when knocked out, and stand back up with a hop when they come back.

## Cinematic moments

Cinematic moments show what's happening on the board as a short film: close-ups of the pieces, and other cinematic shots, like the giant chess game in the first Harry Potter film.
The boss attack already has one. Build on it to make a shared system, then add the moments below.

- [x] **Cinematic moment system**
  - During a moment, hide the whole interface: hands, player areas, buttons and panels. Only the board is on screen.
  - The camera uses close-ups and other cinematic shots of the pieces involved.
  - When the moment ends, the camera and interface go back to where they were.
  - Reuse the existing boss attack moment as the base.
  - In multiplayer, every player sees the same moment at the same time.
  - Players can't skip moments.

- [x] **Boss moments**
  - Boss attacks (already exists: move it onto the shared system)
  - Boss moves
  - Boss uses a spell
  - Boss AI card reveal

- [x] **Player moments**
  - Player moves
  - Player attacks
  - Player uses a spell
  - Player takes damage
  - Player rolls the d20 to come back from being knocked out
  - Player is knocked out
  - Player is out for good

- [x] **End of match moments**
  - Game over
  - Victory screen

## Moment editor (design tool)

A tool inside the game to adjust cinematic moments shot by shot. Host only (offline or hosting); a design tool, not part of the final game.

- [x] **Moments as data**
  The game calls a cue point at fixed places of each action (for example `playerAttack · impact`). The shots attached to it play in order. The shipped moments are the defaults; `moments.json` next to `index.html` overrides them moment by moment.
- [x] **Moments tool**
  Toolbar tool with the list of moments, each moment's shots, and a shot inspector:
  - Logic: cue point, conditions (for example "the attack hits"), hold time.
  - Camera: close-up, two-shot, over the shoulder, wide or custom; subjects; direction; distance, height, aim and lens. "Use current view" turns the camera's position into a custom shot.
  - Movement: cut or glide in, orbit, dolly, crane, zoom, shake, follow or lock.
  - Text: caption, big title and floating text, with variables such as `{player}`, `{target}` (the boss's, object's or player's name), `{boss}`, `{object}`, `{damage}`.
  - Preview a shot or a whole moment on the board.
  - Autosave into the project folder's `moments.json` (Chrome or Edge); other browsers download the file.
  Done: the Moments button in the toolbar (the film camera icon; hidden from online guests). The code is in `tools/moments.js`, loaded only when the tool opens. `moments.json` starts as a copy of the shipped moments. Edits apply at once and are kept in the browser as a draft until saved. Still to try: saving straight into the project folder on your Mac.
- [ ] **Later:** scrub through a moment on a timeline; move the camera when a piece blocks the view.

## Later

- [ ] **Review turn order**
  Decide how the players' order works. Today the lowest Movement on the Awaken card plays first and ties go in seat order, so Armatomata (1) always plays before Astruca (2).

- [ ] **Skipping cinematic moments**
  Consider letting players skip or speed up a moment.
