# Task List

Playtest feedback, sorted by priority.

- **P0**: Broken or wrong behaviour. Fix first.
- **P1**: Rules and features that change how the game plays.
- **P2**: Usability and readability.
- **P3**: Polish and animation.

---

## P0: Bugs

- [ ] **Multiplayer: other player's pawn not rendering**
  In multiplayer matches, the other player's pawn doesn't show up. Only a flickering black circle marks its position.

- [ ] **Scene changes don't sync**
  When one player changes the scene, it must change for every other player in the match too.

- [ ] **Pawn can be dragged on the board**
  Once a pawn is on the board, players must never be able to drag it. Only Willpower movement cards move the pawn.

- [ ] **Boss changes target outside its turn**
  The boss may only adjust its target during its own turn.

- [ ] **Wrong highlight colour around the boss when its shield breaks**
  When the boss's shield breaks, the hexes around the boss are highlighted red. They should be green.

- [ ] **Boss card doesn't show current HP**
  The core number on the boss card must update to show the boss's current HP.

## P1: Rules and gameplay

- [ ] **Movement must use the full committed amount**
  A player must spend the full movement amount they committed to. Only highlight destinations that use exactly that amount. If no destination fits, the move is not allowed.

- [ ] **Death at 0 HP**
  When a player reaches 0 HP, they die. On death:
  1. The life dice breaks.
  2. The player discards their hand.
  3. The player loses all equipment.
  4. The player shuffles their deck.
  5. The Awaken card stays where it is. It is **not** shuffled into the deck.

  While dead, the player can't play until they are revived.
  Keep the life dice, and make it more visible in the UI.

- [ ] **Revival roll**
  A dead player rolls a d20 to revive:
  - On 1–10, they revive with 1 HP.
  - Each failed roll lowers the success range by 1 (1–9, then 1–8, and so on).
  - They can spend 5 crystals to reroll without lowering the range.

- [ ] **Spending tokens (for example, Astruca's)**
  Astruca receiving tokens is correct. At the start of a player's turn, if they have tokens, ask whether they want to spend them and where.

- [ ] **Spell cards**
  Spell cards get a different card frame. Spell cards have no Attack, Defense or Movement values.

## P2: Usability and readability

- [ ] **iPad experience**
  The game is very hard to use on iPad. Add board rotation and make camera controls work well with touch.

- [ ] **Camera indicator**
  Only in Bird view, Board view and Willpower view: show a frame around the screen with a **Back** button that returns to the player's seat view.

- [ ] **Player area text is never visible**
  The text under the Awaken, Miasma, Discard and Deck areas can't be seen. Make it readable.

- [ ] **Inspect artifacts and tokens**
  Clicking an artifact or token opens it in card inspect mode.

- [ ] **Highlight usable card parts**
  Replace the lavender outlined square with a rotating 3D prism next to each part of the card that can be used.

- [ ] **Bigger coin and coin target**
  Make the coin and coin target bigger on screen. Their values don't change.

- [ ] **Boss AI card in the UI**
  Show the boss AI card under the boss armor card, in the same style as the armor card.

- [ ] **Setup wizard: join a match**
  Add a "Join match" option to the setup wizard.

- [ ] **Setup wizard: remove Skip**
  Remove the "Skip" option from the wizard. No shortcut replaces it.

- [ ] **Character selection: present Awaken**
  When a player picks a character, present the Awaken card and explain the Awaken mechanic. Then move the card into their player area.

- [ ] **Check the campaign download**
  Check what the campaign download includes.

## P3: Polish and animation

- [ ] **Shield value on the board**
  Show the boss's shield value on the board.

- [ ] **Turn change animation**
  Play an animation when the turn changes.

- [ ] **Phase indicators**
  Make it clear when the resolution phase starts, and show each phase moment.

- [ ] **Focus on actions**
  During boss turns and attack resolution, hide the player areas and interface so the action is easy to follow.

- [ ] **Pawn action animations**
  Animate every pawn action (move, attack, abilities and so on). Use the combat animation style of Final Fantasy Tactics as the reference.

- [ ] **Boss AI card reveal**
  Add a moment where the boss AI card is revealed.

---

## Open questions

- **Life dice breaking:** What does "the life dice breaks" mean in game terms? Is it gone for good, or does it come back on revival?
- **Revival timing:** When does the dead player roll: once at the start of each of their turns, or at another time? Does the success range reset after they revive?
- **Boss scopes:** The original note said "make boss scopes optional". Is anything optional, or is this only about showing the boss AI card under the armor card?
