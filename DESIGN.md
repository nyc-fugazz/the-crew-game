# FugazzFuckFaces: The Game - Design

A 3D browser action-comedy starring James and seven friends. Phone first.
Live: https://nyc-fugazz.github.io/the-crew-game/

## Pillars
1. Funny first. Every mechanic is the delivery system for a joke.
2. One thumb can start it, two thumbs can master it.
3. Instant retry. No joke survives a loading screen.
4. Stylized realism: physically based materials, real shadows, weighty motion.

## Tech
- Three.js + Vite, deployed by GitHub Actions to GitHub Pages.
- 60fps target on a recent iPhone, 30fps floor. Resolution, shadows and crowd size scale down automatically.
- Portrait and landscape both supported. Touch, keyboard and mouse.
- Synthesized music and effects, so music intensity can follow the combo. Sound starts on first tap.
- `src/roster.js` drives characters: name, color, portrait, model, voice lines, approval flag.
- Models and portraits are encrypted in `public/vault`; the password on the first screen unlocks them.

## Shared core
Third-person character, health, checkpoints, timing ring, pickups, pause, easy/normal,
intro card, debrief, scoring, unlocks, outfits, saves (localStorage).

## Scoring
Completion + speed + combos/perfects + collectibles + no-damage bonus, giving 1-3 stars.
Easy mode multiplies points by 0.6. Finishing a level on either mode unlocks the next.

## The running gag
A suspicious cheese hides in every level, watching. Each one found weakens the final boss.

## Levels
| # | Star | Title | Core verb | Length |
|---|---|---|---|---|
| 1 | Wex | Get Der | Tap on the ring | ~3 min |
| 2 | Fratt | Neither Snow Nor Rain | Deliver, dodge, shove | 3-5 min |
| 3 | Ian | Order in the Court | Dodge, swat, forward swim | 3-5 min |
| 4 | Mick | Sink or Swim | Frantic raft repair | ~3 min |
| 5 | Marco | Ghost Kitchen | Chop, block, use hazards | 3-5 min |
| 6 | Minoli | Red Scare | Lane-based car chase | 3-4 min |
| 7 | Romo | The Tab | Forgiving stealth | 3-5 min |
| 8 | James and everyone | Hold the Cheese | Arena waves, switch between all eight | 5 min |

### 1. Get Der
Packed night at a made-up Barcelona beach club. Objects race at Wex; tap when the ring meets the target.
Acts: warm-up, fake-outs, rush, boss. Perfect hits freeze the frame: "GET DER!"

### 4. Sink or Swim
Six blue plastic drums, one plank, one river. Things break loose; run over and fix them before they float away.
Rapids, logs and a smug rowing crew make it worse. Squeezing a lemon into his eyes makes Mick scream, and patch at double speed.
Finale: keep it together to the waterfall and land in one piece.

### 7. The Tab
Getting caught adds an absurd line item instead of ending the run; the timer is the bill reaching $50K.
The dancers are adult showgirls in sequins, feathers and capes, and the smartest people in the building,
secretly running the escape. Distractions are a bachelorette party and a man pitching his podcast.
Adult language and innuendo; no sexualized character design.

### 2. Neither Snow Nor Rain
One long brownstone block in a blizzard, seen from behind. Follow the glowing doorstep, deliver before the truck leaves.
Acts: dogs and ice; porch pirates who grab the parcel and run; Blamazon drivers throwing boxes at marked spots; then a
package bigger than Fratt, used as a battering ram on the hub boss. First dog befriended follows him for the rest of the level.

## Order in the Court (Ian)
Los Angeles, Department of Moisture. His own client opens with a pitcher over Ian's head.
1. Opening Statement: stand in the moving light to argue, stay off the red circles.
2. Hostile Witnesses: jury and prosecutor join in. OBJECTION! swats pitchers back at the thrower.
3. Contempt of Water: sprinklers, rising flood, and the client on the bench with a fire hose. Return three jugs. Slow-motion replay on the third.
4. Motion to Swim: down the flooded hallway, around cabinets and vending machines, under the tape, away from the shark.
Ending: out through the front of the courthouse onto a surfboard, where the jury is already waiting. Not guilty. Not dry.
Cheese: behind the witness stand.

## Ghost Kitchen (Marco)
A delivery-only kitchen. The customers come in through the delivery door.
1. Soft Opening: CHOP finds the nearest zombie, every third chop is a wide one. PAN blocks a bite.
2. Dinner Rush: couriers run in. Fryer, stove and pass bell become weapons.
3. Lights Out: one lamp, and line cooks who take six chops or one fryer.
4. Surprise Inspection: the health inspector and his clipboard. Knives do nothing. Get him to charge into the fryer three times. Slow-motion replay on the third.
5. Takeout: down the alley with the whole dining room behind, chopping through crates.
Ending: Minoli pulls up. Marco jumps in.
Cheese: beside the walk-in fridge.

## Red Scare (Minoli)
A blue convertible, from Times Square to Wall Street, with Marco in the passenger seat.
1. Times Scare: dodge taxis and vans, BOOST into the black cars.
2. The FDR: the helicopter drops red canisters. WIPERS clear the pamphlets.
3. Shortcut: Chinatown, straight through every open bodega. Fruit stands are legal to hit.
4. Red October-ish: three ramps, three boosts, one helicopter. Slow-motion replay on the last.
Ending: the opening bell.
Cheese: on the right shoulder of the FDR, about halfway.

## The Tab (Romo)
A club called The Overdraft, front to back, with the bill on a giant screen in every room.
1. Champagne Room: vision cones, hiding spots, find the phone and keys.
2. The Main Floor: distract bouncers with a bachelorette party or a man pitching his podcast. Coat, credit card, dignity.
3. The Itemizettes: Romo joins the kickline. Stay in line, kick on the beat. Slow-motion replay of the shoe.
4. Split the Check: slip the bill onto three other tables while the manager patrols.
Ending: the showgirls have robbed the place. The bill goes to James.
Cheese: by the far end of the bar on the main floor.

## Level 8: Hold the Cheese
James refuses one slice. A giant cheese takes it personally.
1. The Tasting: cubes and pushy sample waiters. Wex kicks the door in.
2. Fondue Me Once: a pot that spits. Fratt, Ian and Mick arrive.
3. The Intervention: rolling wheels, string-cheese whips, oozing brie, waiters. Marco, Minoli and Romo arrive.
4. The Big Cheese: dodge the roll, the spit and the jump, then hit him while he is dizzy.
5. Roll Call: a close-up and one timed hit for each of the eight.
Ending: the tab is forgiven, a crumb lands in James's mouth, and everyone poses for the group photo.

## Privacy
Public repo. No original photos, metadata, real addresses or private details.
All eight people approved their characters. Source pictures never enter the repo; processed ones are published encrypted.
The page asks search engines not to index it.
