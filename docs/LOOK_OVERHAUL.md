# Money Mistakes look overhaul: the master list (11 Dec 2026)

Goal: Shorts that look as good as the reference channel (low-poly, close, colourful, busy, physical) while staying ours
(yellow-tee hero, Chewbert, the YOU 0 | GOAT N board, our own jokes and signs). Never copy his premises, catchphrase or hero.

Marks: **[have]** = already in the kit, **[part]** = exists but needs work, nothing = to build.

Build order (biggest gain first):
1. Colour, light and haze
2. Faces
3. Fill the existing rooms with props
4. Physics and movement basics (held poses, impacts, puffs)
5. Street detail and city life
6. City-wide tools
7. New buildings
8. The 30 city animations

Every step ends with a showcase still, the flicker scan and a side-by-side with reference frames.

---

## 1. Characters

1. **Face detail:** painted face textures with stubble on some, freckles, cheek blush, a lip line, darker eye sockets, thick eyebrows and a jaw line. **[part]** Faces are a flat tan ball with dot eyes.
2. **Mouth shapes:** an open mouth with a dark inside, top teeth and a tongue (yawn, shout, shock). Mouth sizes from closed to small, medium and huge. **[part]** It's currently a black hole.
3. **Eyes that act:** eyelids that droop halfway (deadpan), close fully (blink, yawn) or go wide. Pupils move to look at things, squint and glance sideways. **[part]** Dots only; deadpan was added.
4. **Proportions:** broader shoulders, a thicker neck, longer arms, and bigger hands with a separate thumb.
5. **Clothes detail:** collars, sleeve hems, a belt, pocket lines, shoe soles, laces and a few wrinkles painted on.
6. **Hair with volume:** 6–8 sculpted chunky hairstyles with a hairline (not a cap). Facial hair has volume. **[part]** 11 styles exist but they're flat.
7. **Skin shading:** a warm darker tone in creases (neck, under the chin, elbows) instead of grey shading.
8. **Background people:** a wide mix of ages, body sizes, beards, glasses and skin tones. **[have]** `person(seed)`.
9. **Uniforms (10):** SWAT, cop, nurse, doctor, chef, security guard, judge, pilot, construction worker, delivery driver.
10. **Chewbert:**
    - light fur strokes, a darker muzzle, real pupils and a beard tuft
    - slightly bigger expressive eyes and an off-white body that never blows out
    - a yawn and shout mouth
    - **[part]** has faces: neutral, smug, shocked, chew, deadpan

## 2. Lighting and colour

11. **One key light per shot:** a warm key from one side, a cool fill and a rim light outlining the character. Currently lit evenly from everywhere.
12. **Coloured light:** purple club light, blue TV glow on a face, orange lamp light. Coloured light falls on characters, not just walls.
13. **Contact shadows:** dark spots where feet touch the floor and objects sit on tables.
14. **Colour grade per scene:** warm for home, cool for office, saturated neon at night, golden for flashbacks.
15. **No blown-out whites:** less bloom; white materials are off-white (#E8E0D2), including Chewbert and the cash.
16. **Glowing things:** LED walls, neon, screens, TVs and vending machines that glow and spill coloured light. **[part]** NeonSign, LitWindows.

## 3. Camera

17. **Close by default:** waist-up or face shots for talking lines, extreme close-ups of hands and objects for actions. Wide shots only to show scale. **[part]** Done in Yawn; make it the rule.
18. **Background blur on close-ups. [have]** `blur`, unused.
19. **Foreground objects:** shoot past a shoulder, desk edge, plant or seat back.
20. **One fast move per video:** a whip or orbit with motion blur, under 1 s, on the single biggest beat only. **[have]** Engine whip limited to the twist.
21. **Hard cuts between lines** with a slow drift inside each line. **[have]** Flicker fix, 11 Dec.
22. **No rush-in or punch-in openers** (they caused the flicker). **[have]**
23. **City shots:**
    - **Overhead:** a high drone shot of the whole city for "everyone" moments.
    - **Rooftop:** the hero on the roof edge with the skyline behind.
    - **Street corner:** low angle, towers rising, people crossing the foreground.
    - **Window:** look in from outside.
    - **Zoom-out escalation:** street → block → city → country → Earth.

---

## 4. Interiors we already have, with props to add

### 4.1 Bedroom **[part]**
- **Bed area:** bed with a rumpled duvet and 2 pillows, nightstand, lamp, alarm clock showing the time, phone charging on a cable.
- **Storage:** wardrobe with a half-open door, clothes pile on a chair, laundry basket, bookshelf.
- **Gaming corner:** desk with a gaming PC and RGB glow, gaming chair, headphones on a hook.
- **Walls:** 3–4 posters, mirror, light switch, outlet with a plug, ceiling light, ceiling fan, radiator, window with the city outside.
- **Floor and clutter:** rug, shoes by the door, energy-drink cans, a skateboard, a trophy.

### 4.2 Kitchen **[part]**
- **Appliances:** fridge with magnets and drawings, oven with a lit window, stovetop with a pan, microwave clock, kettle, toaster, extractor hood.
- **Sink area:** dishes stacked in the sink, tap, dish rack, tiled backsplash, window over the sink with a plant.
- **Storage:** upper and lower cabinets with handles, knife block, spice rack, paper towel roll, pedal bin.
- **Counter clutter:** fruit bowl, cereal box, bread.
- **Table and walls:** table with 4 chairs and placemats, wall clock, calendar, cat bowl.

### 4.3 Living room **[part]**
- **Seating:** sofa with cushions, armchair, coffee table with a remote, snacks and a mug, side table.
- **TV corner:** big TV showing a picture, console with controllers, router with blinking lights.
- **Walls and light:** bookshelf, floor lamp, ceiling light, curtains, big window with the skyline, framed photos, clock, radiator.
- **Floor and clutter:** rug, houseplant, dog bed, toys, a pizza box, fan.
- **By the door:** laundry rack with clothes, shoes, coat rack.

### 4.4 Office **[part]**
- **Desks:** desk rows with lit monitors (charts, spreadsheets), chairs, keyboards, desk lamps, desk phones, cubicle walls with sticky notes.
- **Equipment:** water cooler, printer spitting paper, filing cabinets, shredder, bin of paper, coffee machine and mugs.
- **Walls:** whiteboard with a graph, glass meeting room, "TEAM BUILDING" poster, boss's door with a nameplate, wall clock.
- **Room:** ceiling panel lights, plants, carpet tiles, fire extinguisher, exit sign.

### 4.5 Corner shop **[part]**
- **Shelves:** aisle shelves stocked with bright boxes and cans, drinks fridge wall glowing, magazine rack, price tags, "SALE" signs hanging.
- **Till:** counter with register and card machine, lottery display, gum rack, "NO REFUNDS" sign.
- **Food machines:** slushie machine, hot dog roller.
- **Security:** CCTV camera, security mirror, ATM.
- **Room:** basket stack, scale, door with a bell, floor tiles, strip lights, mop and bucket.

### 4.6 Bank hall **[have, part]**
- **Front of house:** teller windows with glass and a "TELLERS" sign, queue ropes **[have]**, deposit desk with chained pens, waiting bench, big rates board.
- **Money:** vault door, ATMs in the wall, counting machines, coin counter, cash trolley, deposit bags.
- **Security:** guard, CCTV, alarm button, security door.
- **Room:** marble floor, pillars, clock, "LOANS" office, plants, flag, chandeliers.

### 4.7 Laundromat **[have, part]**
- **Machines:** front-loaders with spinning windows, dryer tower, change machine, soap machine, vending machine.
- **Seating and tables:** folding tables, plastic chair row, carts with hanging rails, TV in the corner.
- **Walls:** notice board with flyers, "NO DYEING" sign, clock, big street window, fluorescent lights.
- **Clutter:** baskets, lost socks, lost-and-found box, mop bucket, bin.

### 4.8 Museum **[have, part]**
- **Exhibits:** paintings in gold frames, sculptures on plinths, glass cases, a dinosaur skeleton, a giant gold coin exhibit ("THE FIRST DOLLAR").
- **Display fittings:** rope barriers, plaques, spotlights on each piece.
- **Security:** a guard on a stool, a laser grid.
- **Visitors:** ticket desk, gift shop counter, "EXIT THROUGH GIFT SHOP" sign, map stand, tourists.
- **Room:** grand staircase, marble floor, bench.

### 4.9 Courtroom **[have, part]**
- **Front of court:** raised judge's bench, gavel **[have]**, witness stand, jury box with 12 people, court reporter, bailiff.
- **Lawyers' tables:** papers, laptops, a water jug and glasses.
- **Walls:** flag, seal, wood panelling, clock, chambers door.
- **Evidence:** evidence table with tags, evidence screen.
- **Room:** public benches, ceiling lights.

### 4.10 Classroom **[part]** (built in #52 Yawn)
- **Desks:** desk rows, chairs, backpacks on chairs, books, pencils, sharpener.
- **Front:** chalkboard or whiteboard, teacher's desk with an apple, projector.
- **Walls:** globe, world map, alphabet posters, clock, "NO PHONES" sign, coat hooks, fire alarm, windows with blinds.
- **Room:** bookshelf, class pet in a cage, bin, lockers outside the door, ceiling lights.

### 4.11 Bus **[part]** (built in #52 Yawn)
- **Seating:** patterned seats, a standing passenger, shopping bags, a backpack on a seat, gum under the seats.
- **Fittings:** grab poles, swinging handles, STOP button and bell cord.
- **Screens and ads:** route screen, ad posters above the windows.
- **Driver's area:** driver's seat, big wheel, dashboard, ticket machine.
- **Body:** wheelchair area, rear door, ceiling lights and vents, city moving past the windows.

### 4.12 Lift **[part]** (built in #50 Breath)
- **Controls:** floor buttons that light, floor display, emergency phone, speaker grille.
- **Walls:** mirror wall, handrails, inspection certificate, "MAX 8 PERSONS" sign, ad poster.
- **Doors:** sliding doors with the shaft visible in the gap.
- **Ceiling:** light panel.

## 5. New buildings with insides

### 5.1 Hospital
- **Ward:** beds with rails, heart monitor with a beeping line, IV drip stand, curtains on ceiling rails, gurney, crash cart, wheelchairs, X-ray lightbox.
- **Nurses' station:** desk with computers, whiteboard of patient names, medicine cabinet, sharps bin.
- **Reception and waiting:** desk with a "TAKE A NUMBER" machine, waiting chairs, vending machine, wall TV.
- **Signs and corridor:** sanitiser stations, "QUIET PLEASE" sign, numbered corridor doors.
- **Props:** get-well balloon, flowers, a clipboard bill with a giant number.

### 5.2 Casino
- **Games:** slot machine rows with flashing lights and spinning reels, roulette table and wheel, poker table with chips and cards, blackjack table, dealer in a vest, high stools.
- **Money:** cashier cage with bars, chip stacks, coin cup, a "JACKPOT" sign with a rising number.
- **Bar and VIP:** bar with drink bottles, velvet-rope VIP area.
- **Decor:** red patterned carpet, chandeliers, mirrored pillars, a showgirl statue.
- **Security and jokes:** security dome camera, "NO CLOCKS" joke sign.

### 5.3 Fast-food restaurant
- **Counter:** tills, a big lit menu board with prices, self-order kiosk, order-number screen, receipt printer, bell, bags lined up, "NOW HIRING" sign.
- **Kitchen:** fryer with baskets, grill with patties.
- **Drinks and sauces:** soda fountain, tray stack, sauce station.
- **Drive-through:** window with a headset.
- **Dining area:** booths, kids' play area, mascot statue, bin with a "THANK YOU" flap, wet-floor sign, tile ceiling and lights.

### 5.4 Gym
- **Machines:** treadmill row with screens, bench press, squat rack, pull-up bar, fan.
- **Free weights:** dumbbell rack, weight plates, kettlebells, yoga mats, punching bag, skipping rope.
- **Room:** mirror wall, rubber floor, motivational posters ("NO PAIN NO GAIN"), speaker, TV.
- **Front desk and services:** front desk with a key-card scanner, lockers, towel stack, water fountain, protein shake bar.
- **People:** a guy dripping sweat.

### 5.5 Airport terminal
- **Check-in:** desks with conveyor belts, departures board flipping flights, trolleys.
- **Security:** scanners with trays, metal detector arch.
- **Bags:** baggage carousel with suitcases going round, lost baggage office.
- **Gates and seating:** gate desk with a number, joined waiting seats, charging stations, windows onto planes on the tarmac.
- **Shops and getting around:** duty-free, coffee kiosk, moving walkway, arrow and gate signs.
- **People:** pilot and crew walking, a cleaner with a machine.

### 5.6 TV studio / newsroom
- **Set:** news desk with a logo, two anchor chairs, headline screens behind, a breaking-news ticker, weather map, green screen.
- **Equipment:** cameras on wheels, teleprompter, ceiling light grid, boom mic, cables on the floor.
- **Control room:** "ON AIR" red light, control room with screens behind glass, a director with headphones.
- **Odds and ends:** makeup chair, coffee cup, clock.

### 5.7 Chewbert's evil lair: "THE GOAT VAULT" (the grand set)

**What it is:** where every Short's money really ends up. It's the place the reveal can cut to ("It's always the goat") and the home of the YOU 0 | GOAT N scoreboard. It should feel huge, expensive and silly at the same time: a goat's idea of a billionaire villain base.

**Where it is:** inside a hollowed-out mountain under the city.
- **Outside view:** a grassy mountain on the edge of the skyline with a giant goat-head carved into the rock face. Its eyes glow yellow at night and its mouth is the hangar door.
- **Hidden entrance:** an ordinary petting zoo with a "FREE HUGS" sign. The feeding trough lifts to reveal a slide down.
- **Distance shot:** a lone goat silhouette on the mountain peak against the moon.

**Zone 1: The Grand Hall (the main reveal shot)**
1. A cavern several storeys high, carved rock walls with gold veins, and a polished black marble floor that reflects everything.
2. **The Hay Throne:**
   - a giant golden throne made of stacked gold bars, cushioned with a hay-bale seat
   - steps up to it, each step a giant gold coin
   - Chewbert sits on top chewing, with a tiny crown tilted on one horn
3. **The Money Mountain:** a hill of cash bundles and coins behind the throne, taller than a house, with bills sliding down its sides now and then.
4. **The Scoreboard:** a stadium-size version of YOU 0 | GOAT N hanging from the ceiling on chains, with chunky flip-numbers that clack when GOAT goes up. Spotlights sweep across it.
5. **Banners:** tall red-and-gold banners hanging down the walls with a goat-head crest and our own mottos ("NOT FINANCIAL ADVICE", "GOAT ADVICE", "IT'S ALWAYS THE GOAT").
6. **Statues:** a row of giant gold Chewbert statues in heroic poses (one flexing, one holding a briefcase, one chewing a dollar bill).
7. **Moat:** a moat of liquid gold coins around the throne, crossed by a drawbridge that lowers for visitors.
8. **Light:**
   - warm gold from below
   - purple-red rim light from torches on the walls
   - one cold white spotlight straight down on the throne
9. **Atmosphere:** floating dust in the light beams, and haze at the ceiling so the scale reads.

**Zone 2: The Deal Room (where "Chewbert has a deal for you" is filmed)**
10. A dark, intimate office: a long glossy desk, a green banker's lamp, a single chair for the victim (lower than his, on purpose).
11. **Contracts:** a stack of contracts with endless small print, plus a scroll that unrolls across the floor and out the door. The pen is chained to the desk (callback to banks).
12. **Mirror wall:** a two-way mirror behind the chair; other goats watch through it, chewing.
13. **Trophy case:** stolen items from past Shorts, one per episode:
    - the USB stick (Backyard)
    - the pizza box (Pizza)
    - the sunglasses (Blink)
    - a breath mint (Breath)
    - a yawning-kid photo (Yawn)
    - ...a new one added every Short as an easter egg
14. **Trap door:** a big red button under the desk opens a trap door under the victim's chair.

**Zone 3: The Control Room**
15. A wall of 30+ screens showing the hero in every past Short, CCTV-style, with "TARGET: YOU" in red.
16. **Map table:** a giant city map table with little goat markers on every bank, plus a tablet showing "YOU: $0".
17. **Goat henchmen:** goats in tiny headsets at control desks, typing with their hooves, and a goat in a lab coat with a clipboard.
18. **Big lever:** a big lever labelled "TAKE ALL THE MONEY" and a smaller one labelled "ALSO TAKE THE SNACKS".
19. **Alert light:** a rotating red alarm light that spins whenever money comes in, with a "CHA-CHING" sign that lights up.

**Zone 4: The Money Factory**
20. Conveyor belts carrying the hero's money (wallets, piggy banks, cash, crypto USBs) up into a giant shredder-shaped goat mouth.
21. **Printing presses** (no real currency designs) printing "GOAT BUCKS" with Chewbert's face.
22. **Sorting machines:** coin-sorting machines with tubes spraying coins into vats.
23. **Workers:** goats in hard hats driving forklifts loaded with cash pallets.
24. **Pipes:** catwalks above with railings, steam pipes and pressure gauges in the "MAX GREED" zone.

**Zone 5: The Vault**
25. A round vault door the size of a building, with a goat-horn handle and spinning locks.
26. **Inside:** a swimming pool full of coins with a diving board. Chewbert dives in.
27. **Safes:** walls of small safes, each labelled with a victim's name ("YOU", "ALSO YOU", "YOU AGAIN").
28. **Lasers:** a laser security grid in red that dances when the camera moves through it.

**Zone 6: The Hangar (for the biggest escalations)**
29. **The Goat Mobile:** a gold armoured truck with horns on the bumper.
30. **The Goat Copter:** a helicopter with a dangling hay net.
31. **The Goat Rocket:** a rocket on a launch pad with "TO THE MOON" painted on it (crypto joke). It can launch in a finale.
32. **Hangar door:** a runway lit with yellow lights that opens out of the goat-head mouth on the mountain.

**Small easter eggs everywhere**
33. **Dartboard:** a dartboard with the hero's face.
34. **Calendar:** every day marked "PAYDAY".
35. **Lunch:** a vending machine full of dollar bills as snacks.
36. **Rules sign:** "RULE 1: IT'S ALWAYS THE GOAT".
37. **Portrait wall:** framed photos of Chewbert shaking hooves with the hero in every past Short.
38. **Self-portrait:** an oil painting of Chewbert in a monocle.
39. **Pet:** a tiny pet hamster in a gold wheel that powers the lights (it's Chewbert's employee of the month).

**Animations for the lair**
40. **Arrival:** the camera dives from the mountain through the goat mouth, down a shaft of falling money into the Grand Hall. This is the money shot for a finale.
41. **Throne turn:** Chewbert slowly spins round on the throne to face the camera (the classic villain reveal), chewing.
42. **Scoreboard tick:** the giant board flips GOAT N-1 to N with a clack, and confetti made of the hero's money falls.
43. **Henchmen cheer:** every goat in the lair raises its hooves together.
44. **Money in:** a new bundle slides down a chute onto the Money Mountain, and the alarm light spins.
45. **Trap door:** the hero drops through the floor and slides down a tube back to the bedroom, which loops to frame 0.
46. **Lights up:** torches light one by one down the hall towards the throne (the city-wave tool, indoors).

**How we use it**
- **Sparingly.** One of every 4–6 Shorts reveals the lair, or a big "season finale" Short. That keeps it special.
- **In other Shorts:** a quick 1-second cut there for "It's always the goat", plus the trophy case filling up as a running gag fans can track.
- **It's a built set:** made once with fixed camera spots (throne wide, throne close, deal desk, control wall, vault door, hangar). Each Short picks spots instead of building new.
- **Sound:** a low hum, distant machinery, coins pouring, and an echo on Chewbert's bleat. It needs its own ambience bed and an echo setting.

---

## 6. City

**[have]** Big city: highway with traffic, about 80 buildings, water towers, trees, lamps, billboard, day/golden/night.

**Kit pieces:**
- **Buildings:** Bank, CentralBank, Skyscraper, House, Shop, GovernmentBuilding, StockExchange, Factory.
- **Street life:** NeonSign, LitWindows, TrashCan, Cone, Mailbox, FoodCart, ParkedScooter, BenchSitter, Pigeons, Dog, Cat.
- **Weather:** Rain, Snow.
- **Shop and street features:** PawnShop, CryptoATM, LotteryKiosk, Billboard, WindowRoom.
- **Areas:** Suburb, Beach, Industrial.
- **Venues:** Stadium, MassCrowd, JokeSign.
- **Interiors:** BankHall, Laundromat, Museum, WaterTower.

### 6A. Colour and light
24. **Sky gradient:** rich blue at the top (#4A9BE8) to a pale horizon (#CFE8F7).
25. **Sun:** golden sunlight (#FFF0D0) at about 35° with long shadows across streets.
26. **Shadows:** blue-purple tinted shadows, not grey.
27. **Whites:** off-white sidewalks and walls, less bloom.
28. **Haze:** distance haze fading far buildings into light blue.
29. **Grade per time:** morning pink-orange, midday saturated, golden-hour orange, night navy with orange streetlights and neon as the main light.
30. **Night:** lamp light pools on the ground, shop-window spill on sidewalks, glowing car headlights and taillights.
31. **Glass:** sun glints on glass towers.

### 6B. Buildings
32. **Colour palette (12):** brick red, terracotta, mint, cream, sky blue, mustard, salmon, sage, lavender, grey, navy, sand.
33. **Ground floor of every building:** a shop with an awning, a sign, a glass front with shelves inside, and a door frame.
34. **Roofs:**
    - AC units, vents, antennas and satellite dishes
    - water towers **[have]**, roof doors and railings
    - solar panels, a helipad on the tallest, pigeons
35. **Facades:**
    - ledges between floors and window sills
    - fire escapes on brick and balconies with plants
    - window AC boxes, drainpipes and roof trim
36. **Windows:**
    - **By day:** curtains open or closed, blinds half down, some with a plant or a person.
    - **At night:** about 40% lit in mixed warm and cool colours. **[part]**
37. **New building types:**
    - **Tall:** glass skyscrapers in blue and green glass, a landmark tower with a spire.
    - **Mid-size:** brick walk-ups, an office block with a logo, a mall.
    - **Civic:** hospital (red cross), police station, fire station with a truck, school with a flag, church.
    - **Car and food:** parking garage, fast food with a drive-through, gas station.
38. **Wall textures:** light brick lines, concrete panel lines, glass window grids.
39. **Joke shop names** like "LOANS 4 GOATS", "BROKE BURGER", "BANK OF NOPE", "GYM (CLOSED)", "PAWN TO BE WILD" and "CRYPTO CAVE". Each Short adds its own.

### 6C. Streets
40. **Road:** lane lines, crosswalk stripes, painted arrows, stop lines, bike lanes, manhole covers, kerb drains, asphalt patches.
41. **Kerbs and sidewalks:** raised kerbs with a darker edge, corner ramps, yellow tactile pads, tile grid, a few cracks and gum spots.
42. **Intersections:** traffic lights that change, walk/don't-walk signals, stop signs, street name signs.
43. **Street furniture:**
    - **Seating and bins:** benches, bins and recycling bins **[have]**.
    - **Kerbside:** newspaper boxes, mailboxes **[have]**, hydrants, bike racks with bikes, parking meters, bollards, phone booths.
    - **Bus stops** with ad posters.
44. **Green:** trees in square planters (3 shapes, 2 greens), bushes, flower boxes, grass strips.
45. **Wires:** telephone poles with sagging wires in old streets and the suburb.
46. **Parked cars:** along every kerb in mixed colours, plus delivery vans and a food truck.
47. **Small mess:** leaves, a paper cup, cones **[have]**, a barrier around a hole, scaffolding on one building.

### 6D. Life and movement
48. **People:** walking both ways on every sidewalk. Some on phones, with shopping bags, walking dogs, jogging, or kids.
49. **Traffic:** stops at red and goes on green, buses stop at stops, taxis pull over, occasional honks. **[part]** Highway traffic exists.
50. **Special vehicles:** police car, ambulance, fire truck, garbage truck, ice cream truck, delivery scooter.
51. **Sky:** pigeons **[have]**, a high plane, a helicopter, an ad blimp, drifting clouds.
52. **Small loops:** waving flags, manhole steam, a spinning shop sign, a vendor flipping food.
53. **Crowd moments:** a whole street freezes, stares, runs, cheers or turns together. **[have]** Crowd modes; the city needs to use them.

### 6E. Areas
54. **Downtown:** towers, a plaza with a fountain, banks, the stock exchange.
55. **Old town:** brick walk-ups, fire escapes, narrow streets, overhead wires, corner shops.
56. **Suburb [have]:** add fences, driveways with cars, sprinklers, basketball hoops and a garden gnome.
57. **Park:** paths, a duck pond, a playground, picnic tables, a hot dog stand, joggers.
58. **Waterfront:** pier, boats, lighthouse, seawall, linked to the beach **[have]**.
59. **Industrial [have]:** add a moving train, cranes, containers and a junkyard.
60. **Highway [have]:** add an overpass, exit signs and a toll booth.
61. **Landmarks to escalate to:** stadium **[have]**, airport with planes, city hall with steps, giant mall, TV station.

### 6F. Speed and steadiness
62. **Detail by distance:** full detail close up, boxes far away. **[part]** `Lod` exists.
63. **Instanced copies:** windows, trees, cars and people repeat for free. **[part]**
64. **No shimmer:** wires, railings and lane lines thick enough not to flicker when the camera moves.
65. **City presets:** one line per area, e.g. `<CityBlock area="oldtown" time="night" />`.

## 7. Thirty whole-city animations

**Four shared tools first.** Building these makes about 20 of the 30 almost free:
- **City wave:** an effect ripples out from a point.
- **City crowd:** one action for every person.
- **Traffic control:** one switch for every road.
- **Sky effects:** money, weather, fireworks.

**Lights and power**
1. **Blackout:** every window and streetlight goes dark block by block, the hero's window last.
2. **Lights on:** the city lights up block by block towards the hero.
3. **Power surge:** every sign flickers wildly, then goes out.

**People**
4. **Everyone looks up** at the sky at once.
5. **Everyone turns** to face the hero.
6. **Freeze:** traffic, people and birds stop mid-motion, then restart.
7. **Stampede:** the whole city runs one way.
8. **City applause:** every window and street claps or cheers.
9. **Body thing together:** everyone yawns or sneezes at once.
10. **Goat takeover:** every person turns into a goat.

**Traffic and vehicles**
11. **Traffic jam:** gridlock spreads across every road, with honks.
12. **Traffic lights:** all go red at once, then all green, and every car moves together.
13. **Evacuation:** sirens, police and buses leave on every road.
14. **Helicopter swarm:** circling one building with searchlights.

**Money**
15. **Money rain** over the whole city, with people grabbing.
16. **Money flood:** coins rise through the streets like water, cars floating.
17. **Bank run:** queues outside every bank stretch round the blocks.
18. **Price boards:** every shop price ticks up at once (inflation gag).

**Destruction**
19. **Windows explode** outward building by building, as a shock wave.
20. **Earthquake:** the city wobbles, towers sway, dust puffs.
21. **Sinking:** the city slowly sinks, tower tops last.
22. **Rising:** one building or the hero's house shoots up past the others.
23. **Tornado** through the city, picking up cars, cash and a cow.
24. **Giant Chewbert** stomps downtown and eats a skyscraper.

**Sky and screens**
25. **Fireworks** over the skyline.
26. **Billboard takeover:** every screen shows the same image (the hero's face or Chewbert).
27. **Instant weather:** snow or rain over the whole city in a second.

**Time**
28. **Day to night** in 2 seconds.
29. **Time-lapse years:** buildings rise and fall and trees grow (2010 to 2026).

**Scale**
30. **The zoom-out:** street → block → city → country → Earth, with the hero's house glowing.

---

## 8. Physics and movement

### 8A. How characters move (the comedy timing)
66. **Hold, then snap:**
    - Each line gets one clear, funny pose held still (a tiny breathing sway only).
    - On the punchline word the pose changes fast, in 3–5 frames, then holds again. No slow floating between poses.
67. **Anticipation:** before a big move, a small move the opposite way (wind up before a throw, crouch before a jump, lean back before a run), 4–6 frames.
68. **Overshoot and settle:** fast moves go slightly past the end pose and spring back (arms and head 2–3 frames later than the body).
69. **Squash and stretch:**
    - Stretch tall on a jump.
    - Squash on landing.
    - Pop bigger on surprise (about 8%, 4 frames).
    - Volume always stays the same. **[have]** `squash`, `react()`.
70. **Follow-through:** hair, ties, bags, arms and Chewbert's ears and beard keep moving after the body stops and settle over 6–10 frames.
71. **Walk and run:**
    - Planted-foot gait with no sliding. **[have]**
    - Add: arms swing opposite the legs, shoulders and hips counter-rotate, the head stays level, a run leans forward with bigger arm pumps, and feet stop with a skid on a sudden halt.
72. **Starts and stops:** a 2-step speed-up from standing and a 2-step slow-down. A sprint start gets a dust puff and a "zip" line.
73. **Sitting and standing:** hands push on the knees or armrests, the hips go back first, and the chair moves a little.
74. **Turning:** eyes first, then head, then body (a 2–4 frame delay each). A double take is a fast look away and back. **[have]** `doubleTake`.
75. **Reactions:**
    - **Shocked:** jump, eyes huge, mouth open.
    - **Defeated:** shoulders drop and the head goes down slowly.
    - **Smug:** chin up, half-lidded eyes.
    - **Panic:** arms flail.
    - **Disbelief:** a slow blink, then a stare at the camera.
    - **Fainting:** a stiff fall backwards.
76. **Hands that touch things:** hands grip objects (phone, card, pen, money) and stay locked to them while moving. Hands rest on tables and push doors. **[part]**
77. **Talking:** the mouth opens on each word's stressed syllable from the voice timing, and the head nods slightly on stressed words. **[have]** `talkAt`; needs bigger, rounder mouths (item 2).
78. **Eyes:** a blink every 3–5 s (never during a stare gag), eyes dart to whatever just moved, and a long deadpan stare into the lens on the punchline.
79. **Idle life:** background people shift weight, scratch, check phones, sip drinks or chat with hands. Never statue-still.
80. **Crowds:**
    - Crowds act together on cue, each person 0–3 frames apart so it ripples.
    - They keep 0.55 m apart and never walk through anything. **[have]** CrowdSim run/turn/dogpile.
    - Add: cheer, clap, point, phones up, faint and scatter.

### 8B. Chewbert's movement
81. **Signature moves:**
    - **Trot:** **[have]** `goatTrot`.
    - **Headbutt:** **[have]**.
    - **Chewing:** **[have]**.
    - **Pitch to camera:** head tilt plus one raised hoof.
    - **Lie on the money:** legs tucked, chewing.
    - **Slow head turn** into the lens.
    - **Stand on hind legs** for the deal.
    - **Bleat** with the head thrown back.
82. **His beat:** he's always calm and slow while everything else is chaos. He never runs unless it's the big beat.
83. **Ears and beard** bounce on every step and settle.

### 8C. Impacts and hits
84. **Impact frame:**
    - 1 frame where the hit object squashes and the camera kicks 2–3% closer.
    - Then a short eased shake (under 8 frames) on the biggest hit only.
    - No white flash, no freeze, no per-frame jitter. **[have]** `impact`, `shakeFor`.
85. **Cartoon smoke puffs:** round soft puffs that grow and fade over 12 frames on landings, crashes, sprint starts and things slammed on tables. **[part]** `Puff` exists.
86. **Dust and debris:** small chunks fly, bounce twice and settle; dust lingers for half a second.
87. **Dizzy stars** after a hit to the head. **[have]** `DizzyStars`.
88. **Sound words in the scene** ("CLANG!", "BONK!") on the single biggest hit, popping out and fading. Once per video at most.

### 8D. Bodies flying and falling
89. **Flying body:**
    - On the big beat a person (or the hero) launches in an arc, spins slowly and lands with a squash, a puff and a bounce.
    - Uses ragdoll-lite: limbs trail the body.
90. **Floppy fall:** knees buckle, the body folds and hits the floor with a small bounce. **[have]** `floppyFall`.
91. **Stiff fall:** the whole body tips like a plank (fainting, shock).
92. **Slipping:** feet shoot forward, the body hangs in the air for 3 frames, then drops flat.
93. **Thrown out:** a body flies through a door or window, with glass bursting behind and a rolling landing.
94. **Dogpile:** people jump on from all sides and stack up. **[have]** Crowd dogpile.

### 8E. Things breaking
95. **Glass:** shatters into triangle shards that spin, fall and slide on the floor. **[part]** Shards exist.
96. **Wood:** splinters into planks and chunks (tables, doors, crates).
97. **Ceramic and piggy banks:** break into big curved pieces with coins spilling. **[have]** `PiggySmash`.
98. **Screens:** crack in a spider pattern and flicker off.
99. **Chain reactions and dominoes:** one hit knocks the next thing, each 3–6 frames apart. Cause and effect must be readable. **[part]** Domino sound and an earlier chain episode.
100. **Collapse:** stacks, shelves and towers lean, then topple in order, top pieces landing last.

### 8F. Money physics (the channel's signature)
101. **Bills:**
    - Flutter and rock side to side as they fall (not straight down).
    - Slide on landing and pile up loosely.
    - **[have]** `MoneyBurst`, `PaperFall`.
102. **Coins:** bounce 2–3 times with decreasing height, roll in curves, spin like a top before falling flat, and clink. **[have]** `CoinSpill`, `CoinPour`.
103. **Cash stacks:** bands hold until hit, then burst into a cloud of bills. Stacks wobble when bumped.
104. **Money piles:** sink a little when someone sits or lies on them, and bills spill off the edges. **[have]** `CashPile`.
105. **Money rain over the city:** thousands of bills, instanced, drifting with wind.
106. **Cards and wallets:** a card flips through the air and the wallet opens empty with a moth. **[have]** `Moth`, `EmptyPockets`.

### 8G. Vehicles
107. **Cars:** body leans on turns, dips forward when braking and back when speeding up. Wheels spin and steer.
108. **Skids:** tyre marks, a smoke trail and a short screech.
109. **Crashes:** the bumper crumples, the car bounces back, glass sprinkles out, the alarm goes off with flashing lights. **[have]** `CrashCar`, `CarAlarm`.
110. **Buses and trucks:** slower and heavier, with passengers inside swaying on stops and turns.
111. **Helicopters and planes:** spinning rotors with blur, slight bob, searchlight sweep.

### 8H. Soft things and the world
112. **Cloth:** curtains sway, flags wave, a shirt flaps when running, bedsheets ripple.
113. **Liquids:** cartoon splash blobs, puddles that spread, a drink spilling in a stream. **[part]** Splash sound only.
114. **Smoke, steam and fire:** soft puffs rising and fading (manholes, kettles, cars). Cartoon flame shapes for fires.
115. **Wind:** leaves and paper tumble along the ground, trees sway, hair blows.
116. **Weather:** rain streaks, splash rings, snow drifting. **[have]** `Rain`, `Snow`.
117. **Doors and drawers:** swing open with a bounce at the end; drawers slide and stop with a jolt.
118. **Elastic and springy things:** signs, antennas and poles wobble when hit and settle.

### 8I. Rules that keep it clean
119. **No clipping:** nobody walks through furniture, people or the goat. **[have]** Keep-out circles; 0 overlaps on the smoke check.
120. **Feet on the ground:** no floating or sinking; contact shadows under every foot and object.
121. **Grounded objects:** things rest on surfaces, never hover.
122. **Speed limits:** nothing moves so fast it flickers. A fast move gets motion blur plus 3+ frames, never 1.
123. **Slow motion:** at most one moment per video, around 0.3x, for 10–20 frames, on the big beat.
124. **The physics is the joke:** every physical gag must follow from the line being said (cause, then effect). Never random chaos.
125. **Repeatable:** all physics uses fixed seeds so re-renders match frame for frame.

---

## 9. Finishing touches

126. **Captions:** 1–3 words per page, one yellow keyword, steady size, under the face. **[have]**
127. **Joke signs** in every scene's background, plus the "spot Chewbert" easter egg in every scene. **[part]**
128. **On screen:** captions only. No counters, cards, brand pill, disclaimer or white flash. **[have]** Owner rule, 10 Dec 2026.

## 10. How each step gets checked

- **Showcase reel per step:** each area at day, golden hour and night, plus the overhead, rooftop and street-corner shots.
- **Flicker scan:** one-frame pops (`flick.py`), loop seam SSIM ≥ 0.9, and the frame check (no wall or empty frames).
- **Side-by-side:** stills next to reference frames, sent to the owner before any change goes into a posted Short.
