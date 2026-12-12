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

## 8 (expanded). The motion bible: exact specs

Everything below is measured at **30 fps**, with **1 unit = 1 m**. A hero is 1.8 m tall, Chewbert 1.1 m at the head.

"Real" means real gravity, weight and contact. "Like the reference" means that reality is pushed into comedy timing: long holds, fast snaps, and exaggeration on the punchline. Rule of thumb: **realistic physics for things, cartoon timing for people.**

### 8J. The physics engine rules (all objects)
- **Gravity:** 9.8 m/s² for real objects.
  - Light things (bills, paper, leaves, feathers) use drag so they fall at about 1.2 m/s with sideways flutter.
  - Comedy falls (a body off a building) use 1.3x gravity so they read faster.
- **Mass classes:** set per object and used for every collision.

  | Class | Example | Mass |
  |---|---|---|
  | Paper | bill, receipt | 1 g |
  | Coin | coin | 8 g |
  | Phone | phone | 0.2 kg |
  | Chair | chair | 6 kg |
  | Person | person | 75 kg |
  | Goat | Chewbert | 60 kg |
  | Car | car | 1,400 kg |

  A car hitting a person moves the person a lot and the car barely at all. Heavy things never bounce off light things.
- **Bounciness:**

  | Material | Bounce |
  |---|---|
  | Coin on tile | 0.45 (2–3 bounces) |
  | Person | 0.1 (one small bounce) |
  | Car | 0.15 |
  | Rubber ball | 0.8 |
  | Glass shard | 0.2 |
  | Cash stack | 0.05 (thud, no bounce) |
  | Hay | 0 |

- **Friction:**

  | Surface | Friction | Effect |
  |---|---|---|
  | Marble or polished floor | 0.15 | things slide far (bank, lair) |
  | Wood | 0.4 | |
  | Carpet | 0.8 | things stop dead |
  | Asphalt | 0.7 | |
  | Ice | 0.03 | |

- **Rest:** an object is "asleep" once it moves under 1 cm per frame for 5 frames. It then never moves again unless hit, so there's no jitter.
- **Seeded:** every random number (spin, scatter, wobble) comes from a fixed seed, so re-renders are identical.
- **Pre-computed:** physics is computed for the whole shot before rendering, then played back. That makes it fast and makes scrubbing and stills exact.

### 8K. Timing: the comedy clock
- **The hold:**
  - After a pose lands, hold 12–45 frames, longer the drier the joke.
  - A deadpan stare at the camera holds 20–40 frames.
  - The reference channel holds more than it moves.
- **The snap:** a pose change on a punchline takes **3 frames**: 1 frame of anticipation, 2 frames to the new pose, plus 2–4 frames of overshoot settle.
- **Ease curves:**
  - **Snaps:** fast-out, about 80% of the distance in the first frame.
  - **Settles:** spring ease.
  - **Drift:** slow in-out.
  - Never linear motion on people.
- **Moving holds:** while holding, the character still breathes, with the chest rising 1 cm every 3–4 s. Blinks follow the rules in 8L, and hair or fabric settles. Nothing is ever 100% frozen except on purpose (a freeze gag).
- **The beat before the punchline:**
  - 6–10 frames where nothing moves except the eyes, then the snap.
  - The voice pause from the script ("pause": 0.4) lines up with this beat.
- **Reaction delay:**
  - Background characters react 4–8 frames after the event, not at the same moment.
  - In a crowd, the nearest person reacts first and it spreads out at about 1 m per frame.
- **Comedy multiples:** if an action repeats, the third one is the funny one. Repeat 1 is normal, 2 is quicker, 3 is the escalation or the twist.

### 8L. Bodies: how people actually move
- **Skeleton:** pelvis, spine (2 bones), neck, head, shoulders, upper and lower arms, hands (palm, thumb and finger block), upper and lower legs, feet (heel and toe).
  - **IK:** both arms and legs use IK, so hands and feet can be pinned to things.
- **Weight shift:** the hips sit over the standing foot.
  - Standing on one leg moves the pelvis 6 cm over that foot.
  - Standing relaxed, the weight is on one leg, the other knee is slightly bent, and the shoulders tilt opposite the hips (contrapposto).
- **Walk cycle (1.3 m/s):**
  - 32 frames per full cycle, stride 0.7 m.
  - Heel strike, foot flat, push off from the toe.
  - Pelvis drops 2 cm on each step and rotates ±6°; shoulders counter-rotate ±8°.
  - Arms swing ±25° opposite the legs, elbows bent 15°.
  - Head bobs 3 cm, eyes level.
  - Feet planted: **0 cm slide**. **[have]**
- **Run cycle (4 m/s):**
  - 18 frames per cycle, stride 1.6 m.
  - Both feet off the ground for 4 frames per cycle.
  - Body leans forward 12°, elbows at 90°, arms pump ±50°.
  - Knees lift to hip height on a comedy sprint.
  - Head bob 6 cm. **[have]** 6 cm measured.
- **Comedy sprint (the panic run):**
  - Legs blur into a circle for 2–3 frames, plus speed lines.
  - The body leans 25°, arms flail backwards, the head is stretched forward.
  - A dust puff at the start, 6 frames of "wheels spinning" in place, then launch.
- **Stopping:**
  - Normal: 2 steps to stop.
  - Sudden: skid over 8 frames with the heels dug in, 0.6 m of slide, the body leaning back 20°, the arms windmilling, and a smoke puff at the heels.
- **Turning on the spot:** feet step around in 3–4 small steps. The body never rotates on the spot like a statue.
- **Sitting down (24 frames):**
  - Look back at the seat (4 f), hips back and down (12 f), hands on the knees or armrests (from f8), land with a 1 cm bounce (2 f).
  - The chair slides 3 cm back and the cushion squashes.
- **Standing up (20 frames):** lean forward 25° (6 f), push with the hands (from f4), rise (12 f), small sway to balance (4 f).
- **Picking things up:** bend at the knees for heavy things and at the waist for light ones. The hand reaches 2 frames before the body leans. The grab closes the fingers 2 frames before the lift.
- **Carrying heavy things:** lean back against the weight, shorter steps, slower walk (0.9 m/s), arms straight.
- **Breathing:**
  - Idle: chest and shoulders rise 1 cm every 3.5 s.
  - After running: 1.5 s breaths with visible shoulder heaves.
  - Holding breath (Breath gag): no movement, puffed cheeks, the face reddening.

### 8M. Faces: the acting
- **Blinks:**
  - Every 2–6 s (random, seeded), each blink 4 frames (close 1, closed 1, open 2).
  - Double blink on disbelief.
  - **No blinking** during a deadpan stare or Chewbert's lens stare.
- **Eye darts:** pupils jump (1–2 frames, no in-between) to whatever moved or made a sound, then the head follows 3 frames later.
- **Eye lead:** on any turn, the eyes go first, then the head (3 f later), then the body (3 f after that).
- **Eyelid moods:**

  | Mood | Lid position |
  |---|---|
  | Deadpan | 50% closed |
  | Smug | 40% closed + brows up 1 side |
  | Shock | 0% (eyes wide, pupils shrink to dots) |
  | Tired | 65% closed |
  | Angry | 30% from the top, brows down in a V |

- **Mouth:**
  - Shapes: closed, small O, wide talk, big shout, yawn, grin and grimace.
  - Talking opens on each stressed syllable from the voice timing, and the jaw drops with a 1-frame lead.
  - Big moments (shout, scream) open the mouth to 3x the talking size with teeth and tongue showing.
- **Face squash:** on a slap or impact, the face squashes 15% sideways for 2 frames, then springs back. Cheeks wobble 3 frames.
- **Takes:**
  - **Small take:** eyes wide, 4 frames.
  - **Big take:** the whole head stretches up 20%, eyes pop out 5%, hair lifts, 3 frames up and 6 frames settle.
  - **The slow realisation:** the face stays still, eyes move slowly to the camera over 20 frames, then a single blink.
- **Chewbert's face:**
  - Constant side-to-side chewing, 1 chew per 10 frames, stopping dead on a reveal.
  - Ears flick every 4–8 s.
  - A slow smug blink (8 frames) after a win.

### 8N. Hands and contact
- **Pinning:** when a hand touches something (a phone, door handle, table, pen, another person), the hand is pinned there with IK and the arm adjusts. A hand never floats near a thing or passes through it.
- **Grip poses (5):** fist, point, open palm, hold a card or phone (thumb on top), hold a cup.
- **Gestures (8):** "stop" palm, thumbs up, shrug (palms up, shoulders 4 cm up, head tilted), facepalm, counting on fingers, finger guns, chef's kiss, slow clap.
- **Phone use:** the phone tilts toward the face, the thumb taps (2 frames down, 2 up), the screen glows on the face, and the head bends 15°.
- **Contact pushes:** pushing a door, the body leans 10° and the door swings with a bounce at the end. Pushing a person, the person stumbles 2 steps back.

### 8O. Ragdoll and big physical gags (the "flying body" toolkit)
- **Ragdoll-lite:**
  - The body is a chain of 11 parts with joint limits. Knees and elbows bend one way only; the neck turns ±70°.
  - **Takeover:** at the moment of impact the animation hands over to physics, and when the body has settled it blends back to a pose over 10 frames.
  - **Readable fall:** limbs trail the torso by 2–3 frames so the fall reads clearly. A full random ragdoll looks messy.
- **Launch arcs:**
  - A hit sends the body on a real arc (speed and angle from the hit), spinning 1–2 slow turns in the air.
  - The face stays deadpan (that's the joke).
  - **Slow-mo:** at most once per video, at 0.3x for 10–15 frames at the top of the arc.
- **Landings:**
  - **Belly flop:** squash 20%, a big puff, and a 1-frame camera kick.
  - **Into a pile:** bills and coins splash out.
  - **Through a table:** it breaks into planks.
  - **Into a car roof:** the roof dents and the alarm goes off.
- **The plank fall:** the body stays rigid and tips over like a tree, rotating 90° in 14 frames with gravity acceleration. Then 1 bounce, a dust puff, and a 10-frame still hold.
- **The slip:**
  - The feet shoot forward 0.5 m in 3 frames, the body hangs in mid-air for 3 frames with arms up (the comedy pause), drops flat in 4 frames, and lands with a slap.
  - The thing slipped on (a banana or a coin) spins away.
- **Wall splat:** the body hits a wall flat, holds 8 frames, then slides down 1.5 m over 20 frames, leaving a cartoon dent.
- **The launch out of frame:** a body flies at the camera and fills the lens for 2 frames, then cut. Or it flies into the far sky with a 1-frame twinkle.
- **Crowd surfing and carry:** a crowd lifts the hero above heads, and he moves along as the people underneath bob.

### 8P. Chewbert's motion bible
- **Walk:**
  - Four-beat goat walk (back left, front left, back right, front right), 24 frames per cycle.
  - The hips sway ±4°, the head nods 3 cm each step, the beard and ears bounce one frame behind the head.
- **Trot:** two-beat diagonal legs, 14 frames per cycle, a small hop, ears flapping. **[have]** `goatTrot`.
- **The villain walk:** extra slow (0.5 m/s), the head held perfectly level, chewing the whole time. This is his signature.
- **Headbutt:**
  - Rear back 8 frames, lunge 3 frames.
  - Freeze 1 frame on contact, the target flies away, then Chewbert shakes his head 6 frames.
  - **[have]** `headbutt`.
- **Hind-leg stand (for the deal):** rises over 16 frames, the front hooves come together like a businessman, a slight wobble to balance every 2 s, and back down in 10 frames.
- **The lens stare:** turns his head to the camera over 12 frames, stops chewing, no blinking for 30 frames, then resumes chewing.
- **Eating:**
  - He tears paper (bills, contracts) with a sideways head jerk.
  - Pieces flutter down, and he chews 3 big chews then swallows (the neck bulges for 4 frames).
- **Lying on the money:** legs tucked, the body sinks 8 cm into the pile, and coins and bills slip out around him.

### 8Q. Money: the signature physics
- **Bills:**
  - Each bill is a thin card that bends 10–20° (2 bend segments), not a flat board.
  - **Falling:** drifts down at 1.2 m/s, rocks side to side ±30° every 20–30 frames like a falling leaf, slowly spins, and sometimes flips over.
  - **Landing:** slides 5–15 cm and comes to rest flat or curled.
- **Wind on bills:** they drift with the wind direction and tumble along the ground in a breeze.
- **Bundles:** a band holds them. On a hit the band snaps, the bills fan out in a burst (30–60 bills), and the burst follows the hit direction.
- **Coins:**
  - **Bounce:** 2–3 times, each bounce at 45% of the last height.
  - **On edge:** roll in a curve for up to 1 m, then spiral and wobble faster and faster for about 20 frames ("Euler's disk"), then slap flat.
  - **Sound:** each bounce plays a clink pitched by coin size.
- **Coin piles and pours:** coins pour like sand, forming a cone at about a 30° slope, sliding down the sides as more land.
- **Cash stacks:** wobble 2° when bumped and topple from the top when hit hard.
- **Gold bars:** heavy. Thud, no bounce, a small dent in wooden floors, and a 1-frame camera kick when dropped near the lens.
- **Wallets:** fall open, cards slide out, and a moth flies out of an empty one. **[have]**
- **The money counter in the world:** the money amount is always shown by the size of the pile, never a number on screen.

### 8R. Things that break
- **Glass:**
  - Breaks into 15–40 triangle shards sized by the hit (small shards at the hit point, big ones at the edges).
  - Shards fly outward with spin, land, slide on smooth floors, and a few stay stuck in the frame.
  - **Sound:** the crash, then 6–10 tinkles as pieces land.
- **Wood:**
  - Tables, chairs and doors split along the grain into 4–8 planks with splintered ends.
  - Planks tumble and rattle (3 bounces), plus a sawdust puff.
- **Ceramic:** piggy banks, vases and plates break into 6–12 curved pieces that rock on their curved backs before settling. **[have]** `PiggySmash`.
- **Screens:**
  - A spider crack spreads from the hit point in 3 frames.
  - The picture glitches for 6 frames, then turns black with a small spark.
- **Walls:**
  - A cartoon hole in the exact shape of whatever went through it (a person outline or a goat outline).
  - Bricks tumble out and dust hangs in the air.
- **Domino chains:**
  - Each piece falls with real rotation (about 10 frames per domino), knocking the next when it tips past 30°.
  - Larger dominoes are slower and heavier, and the sound gets deeper.
  - The camera follows the wave.

### 8S. Vehicles: real driving
- **Suspension:** the body sits on springs.
  - Braking dips the nose 4° and accelerating lifts it 3°.
  - Turns lean the body 3–5° to the outside, settling over 10 frames.
- **Wheels:** spin at the right speed for the road (no sliding wheels), and the front wheels steer up to 35°.
- **Skids:**
  - Tyres leave black marks, white smoke trails behind, and the car slides sideways.
  - The back end swings out and the driver's body leans in the cabin.
- **Crash:**
  - The front crumples (bonnet folds up), the car bounces back 0.5 m, the glass sprinkles out and the airbag pops.
  - Then 2 frames of camera kick, the alarm goes off, and the lights flash. **[have]** `CrashCar`, `CarAlarm`.
- **Passengers:** lean forward when the bus brakes and sway on turns. Standing people grab poles.
- **Buses and trucks:** half the acceleration of cars and a heavier lean.

### 8T. Cloth, hair and secondary motion
- **Springs:**
  - Every loose part (hair clumps, beard, ears, tie, backpack, coat tail, Chewbert's ears and beard) is on a spring.
  - Stiffness is set so it settles in 6–10 frames, with damping 0.6 (1–2 visible wobbles).
- **Clothes:**
  - A T-shirt hem flaps on a sprint.
  - A coat trails behind a running body.
  - A shirt ripples on impact.
- **Curtains and flags:** ripple waves travel along them. A door opening makes nearby curtains billow.
- **Bedsheets and table cloths:** drape over things. A tablecloth trick yanks it out from under plates, and the plates wobble.
- **Wind:** hair, clothes, trees, flags and bills all lean the same way at the same time.

### 8U. Smoke, dust, liquids and fire (cartoon but solid)
- **Puffs:**
  - Soft round cartoon puffs (not realistic smoke).
  - They grow from 0 to full size in 4 frames, drift up 20 cm and fade over 12 frames.
  - 3–7 puffs per impact.
  - Used on landings, skids, sprint starts and things slammed down.
- **Dust clouds:** big impacts make a dust ring that spreads along the floor and hangs for 20 frames.
- **Steam:** rising wiggly columns from coffee, kettles and manholes, fading at the top.
- **Liquids:** cartoon blobs. A spilled drink makes an arc stream, a splash crown, and a puddle that spreads over 10 frames. Water drips off a wet hero.
- **Fire:**
  - Cartoon flame shapes flickering in 3 layers (red, orange, yellow).
  - A soft orange glow light on everything nearby, and smoke on top.
  - Used only for comedy (a burnt toaster, a "money on fire" joke).
- **Sparks:** short-lived bright streaks on metal hits and screen deaths.

### 8V. Crowds: real-looking masses
- **Spacing:** keep 0.55 m apart, avoid the hero, the goat and furniture, and walk around obstacles, not through them. **[have]**
- **Variety:** speed varies ±15% per person, and each starts an action 0–8 frames apart so it ripples.
- **Group actions:**
  - **Physical:** run, turn, dogpile **[have]**, scatter (radial run from a point), flinch (all duck at once).
  - **Cheering and filming:** cheer, clap (each person at a slightly different speed), point, phones up with screens lit.
  - **Faint:** a wave of people dropping in order of distance.
- **The wave:** in the stadium, people stand and raise their arms in a travelling wave, 3 seats per frame.
- **Queues:** shuffle forward one step every few seconds, with a few people checking phones and one tapping a foot.
- **Instancing:** hundreds of people at almost no cost. The close ones get full detail, far ones are simpler. **[part]** MassCrowd.

### 8W. The camera's physical feel
- **Handheld:** gentle sway (under 1 cm) on calm shots, more on panic. **[have]**
- **Camera kick on impact:** 1–2 frames, 2–3% zoom toward the hit. Then an eased settle over 6 frames.
- **Shake:**
  - Only on the 1–2 biggest hits.
  - It decays over 8–12 frames and is low frequency, never a per-frame jitter. No white flashes.
- **Whip pan:** 6–8 frames with motion blur, between two subjects, once per video.
- **Following action:** the camera leads a moving subject by 15% of the frame and eases to catch up when the subject stops.
- **Speed ramps:** for the biggest action beat, 1x → 0.3x for 12 frames → 1.5x snap back. Once per video.

### 8X. The quality bar (how we check motion)
- **Foot-slide check:** 0 cm slide on planted feet (measured automatically). **[have]**
- **Clip check:** 0 overlaps between bodies and furniture (measured automatically). **[have]**
- **Contact check:** hands touching objects stay within 1 cm. Objects resting on surfaces stay within 0.5 cm.
- **Rest check:** nothing sleeping is allowed to move. No jitter on piles.
- **Flicker check:** no one-frame pops over 1% of the screen except captions.
- **Timing check:** every punchline has a held beat (6+ frames) before it and a snap (3 frames or fewer) on it.
- **Eye test:** each new motion goes into a showcase clip next to a reference frame and is sent to the owner before it's used in a posted Short.

---

## 9. Finishing touches

126. **Captions:** 1–3 words per page, one yellow keyword, steady size, under the face. **[have]**
127. **Joke signs** in every scene's background, plus the "spot Chewbert" easter egg in every scene. **[part]**
128. **On screen:** captions only. No counters, cards, brand pill, disclaimer or white flash. **[have]** Owner rule, 10 Dec 2026.

## 10. How each step gets checked

- **Showcase reel per step:** each area at day, golden hour and night, plus the overhead, rooftop and street-corner shots.
- **Flicker scan:** one-frame pops (`flick.py`), loop seam SSIM ≥ 0.9, and the frame check (no wall or empty frames).
- **Side-by-side:** stills next to reference frames, sent to the owner before any change goes into a posted Short.

---

## Build status (branch `look-overhaul`, built 11 Dec 2026)

Built in the cloud without a GPU or a render browser, so no stills were rendered there. Every step passes
`npx tsc --noEmit`. Each step lists the still commands to run on the PC (render with `--gl=angle`).
All new looks are opt-in: Yawn, Breath and EngineEpisode keep their old look unless a scene passes the new props.

### Step 1: colour, light and haze (items 11-16, 24-31) — built
- **kit/Look3D.tsx:** `GRADES` (neutral, home, office, night, flashback, club, tv, morning, midday, golden, cityNight, lair)
  with blue-purple shadow tints and a soft white cap; `ShotLights` (warm key from one side, cool fill, rim);
  `ColorLight`, `TvGlow`, `LampGlow`, `ClubLights`, `softFlicker` (no one-frame pops); `ContactShadow`, `FeetShadows`;
  `OFF_WHITE` (#E8E0D2), `offWhite()`, `tame()`; `GlowPanel` + `screenPicture()`, `NeonTube`, `LedWall`;
  `GradientSky` + `SKY` (morning/midday/golden/night), `SunDisc`, `SunGlint`, `DistanceHaze`, `LightBeam`, `DustMotes`,
  `CeilingHaze`; night city `LampPool`, `CarLights`.
- **Stage3D (opt-in props):** `grade`, `lighting="shot"`, `keySide`, `lightTarget`, `haze`. A grade also turns on the
  Polish post stack with the grade's colour (new `look` option in `PolishOpts`; neutral when unset).
- **Showcase:** `LookShowcase` (home, office, TV glow, club, flashback, neon night, city midday).
- **Stills (PC):** `node tools/stills.cjs LookShowcase out/look 0.4 40 115 190 265 340 415 490`

### Step 2: faces and characters (items 1-10, 75, 77-78, 8M) — built

- New `kit/Faces3D.tsx`. All of it is opt-in through the new `kit` prop on `Character`; without it every figure draws exactly as before.
- Acting face (`kit.face`): eyeballs with pupils that look and dart, catchlights, real upper and lower lids (deadpan 50%, smug 40%, tired 65%, shock 0% with dot pupils), thick brows with height, angle and a single raised brow, and mouths (closed, small, O, talk, shout, yawn, grin, grimace, smirk, frown) with a dark inside, top teeth and a tongue. Puffed cheeks and a red flush for holding breath. `rigFor(mood)`, `mixRig(a, b, t)`.
- Face timing helpers: `blinkAt` (seeded blinks every 2-6 s, 4 frames, never inside a stare range, optional double blink), `dartAt`, `takeAt` (big take: head stretch + eye pop, 3 up and 6 settle), `faceSquashAt` (15% squash on a slap with cheek wobble), `lipSyncRig` (jaw opens one frame before each stressed syllable).
- Painted face (`kit.paint`): eye sockets, blush, freckles, stubble, lip line, nose-to-mouth creases and a warm crease under the chin. `paintFor('hero' | 'clean' | 'rough' | 'freckled' | seed)`.
- 8 sculpted chunky hairstyles with a real hairline (`kit.sculpt`: quiff, swoop, afro, crop, waves, mohawk, mullet, topknot) and volume facial hair (`kit.beard`: full, chin, handlebar, scruff).
- 10 uniforms (`kit.uniform`): SWAT, cop, nurse, doctor, chef, security, judge, pilot, construction, delivery. New `torsoProp` on `Character` for anything worn on the body.
- Clothes and body detail (`kit.detail`): collar, belt with buckle, pocket lines, soft wrinkles, shoe soles and laces, broader shoulders, a thicker neck in a warmer crease tone, hands 15% bigger with a thumb.
- Chewbert HD (`hd` on `Goat` / `Chewbert`): off-white fur with chunky fur clumps, darker muzzle, eyes 15% bigger with catchlights and lids (the sideways pupil stays), a beard tuft, new `yawn` and `shout` faces with teeth and tongue, seeded blinks. Same silhouette and bow tie, so he stays Chewbert.
- The hero keeps his look: yellow tee, navy legs, short hair. The kit only adds the face and detail.
- Showcase: `FacesShowcase` (old vs new hero talking, the acting face through 10 moods, hair + faces line-up, uniforms line-up, Chewbert old vs HD).
- Stills on the PC: `node tools/stills.cjs FacesShowcase out/faces 0.4 40 91 139 163 235 283 375 450 490 520`
- Checked: `npx tsc --noEmit` clean. Not rendered in the cloud, so the face proportions (lid caps, mouth sizes, paint placement) want one look on the PC before scenes adopt them.

### Step 3: room props (section 4, rooms 4.1-4.12) — built

- New `src/components/three/kit/RoomProps3D.tsx`: about 150 small generic props (metres, standing on y = 0, facing +Z), every moving part a pure function of frame, every sign made up (no brands, no real money or seals).
- Bedroom, kitchen, living room, office, shop: one dressing group each, placed around the walls so the hero's spot and the ready camera moves stay clear. Opt-in: `<RoomSet kind="bedroom" ... dressed />`. Without `dressed` every existing scene renders exactly as before.
- Bank hall, laundromat, museum (RoomsPlus) and courtroom (Tuesday3D): add `<BankDressing />`, `<LaundromatDressing />`, `<MuseumDressing />` or `<CourtroomDressing />` beside the set; each is fitted to that set's walls and furniture.
- Classroom, bus and lift live inside episodes #52 and #50, which stay untouched, so they come as standalone kits for new scenes: `<ClassroomKit board="..." />`, `<BusKit route="..." stop />` (city scrolls past the windows, handles sway), `<LiftKit doors={0..1} floor="7" lit={[7]} />`.
- See-through materials are shared, never rebuilt per frame. Blinking lights (router, CCTV, lasers) change on slow steady rhythms, never for a single frame.
- Showcase: `DressedRoomsShowcase` (12 sets, 2 s each). Not rendered here; prop placement is checked in code only, so a few pieces may need nudging once seen.
- Stills on the PC: `node tools/stills.cjs DressedRoomsShowcase out/rooms 0.4 40 100 160 220 280 340 400 460 520 580 640 700`

### Step 4: movement basics (section 8, items 66-125 and the motion bible 8J-8X) — built

New file `src/components/three/kit/Moves3D.tsx`, all opt-in and all pure functions of the frame with fixed seeds:

- **Timing (8K):** `spring`, `wobble`, `snap` (1 frame anticipation, 2 frames to the pose, overshoot settle), `snapPose`, `beats` (hold-then-snap keys), `breathe` (moving holds), `beatBefore`, `reactDelay`, `rippleDelay`, `comedyThird`.
- **Bodies (8L):** `gait` (walk, run, sprint, carry, sneak with arm swing opposite the legs, lean and bob), `walkLine` (distance-driven cycle so feet don't slide, two-step speed-up and slow-down), `skidStop`, `sitDown` (look back, chair slides 3 cm, cushion squash), `standUp`, `leadTurn` (eyes, then head, then body), `stepTurn`, `pickUp`, `carryHeavy`, `runBreath`.
- **Reactions (75):** `reaction('shocked' | 'defeated' | 'smug' | 'panic' | 'disbelief' | 'faint')`.
- **Hands (8N):** `GESTURES` and `gesture()`: stop, thumbs up, shrug, facepalm, count, finger guns, chef's kiss, slow clap, phone, cup.
- **Big gags (8O):** `plankFall` (90° in 14 frames, one bounce), `slip`, `wallSplat` (hold 8, slide 1.5 m), `launchArc` (1.3x gravity, slow spin, trailing limbs, squash landing) and `landFrame`.
- **Chewbert (8P):** `goatWalk4` (24-frame four-beat walk), `villainWalk` (0.5 m/s, head level), `hindStand` + `<GoatStand>`, `lensStare`, `chewAt`, `earFlick`, `goatEat`.
- **Secondary (8T):** `follow` (spring lag, damping 0.6) and `<Dangle>`.
- **Effects (8C, 8R, 8U):** `<Puffs>` (grow in 4 frames, fade over 12), `<DustRing>`, `<SpeedLines>`, `<SoundWord>`, `<Steam>`, `<CartoonFire>`, `<Sparks>`, `<ScreenCrack>`, `<WoodBreak>`, `<SkidMarks>`, `<FlutterBills>` (1.2 m/s, rock ±30°, bent in two, slide on landing, generic green notes), `<BouncingCoins>` (45 % bounce, roll and spiral flat).
- **Vehicles (8S):** `drive` (speed-up, cruise, brake, nose lift and dip blended over 6 frames, stop rock, wheel spin), `turnLean`, `<Suspended>`.
- **Crowds (8V):** `crowdCue` (distance ripple plus scatter), `crowdPose` (cheer, clap, point, phones, flinch, faint), `idlePose` (never statue-still).
- **Camera (8W):** `kick` (2-3 % push, eased back over 6 frames), `bigShake` (low frequency, decays).
- **Physics tables (8J):** `MASS`, `BOUNCE`, `FRICTION`, `transfer`, `asleep`.

Showcase composition `MovesShowcase` (16 cards, 2.5 s each). Checks: `npx tsc --noEmit` clean; a frame-by-frame script over the main moves found no one-frame jumps (a car's nose pitch jump at the brake was found and fixed). No renders here; stills on the PC:

```
node tools/stills.cjs MovesShowcase out/moves 0.4 41 116 200 328 488 601 676 760 841 925 1015 1096 1171 1246 1321 1396 1471 1560
```

### Step 5: streets and city life (section 6A-6D, items 24-53) — built

New file `src/components/three/kit/Streets3D.tsx`, all opt-in, pure functions of the frame with fixed seeds. A street runs along X with the road on z = 0 and building fronts facing +Z.

- **6A light:** `<CitySky time>` (blue-to-pale gradient dome for morning, midday, golden, night), `<SunDisc>`, `<GlassGlint>` (swells and fades over 40 frames), `<LightPool>` (lamp, headlight and shop-window light on the ground without extra real lights), `cityGrade(time)` picks the matching colour grade.
- **6B buildings:** `FACADE_COLORS` (12 colours), `JOKE_SHOPS` (LOANS 4 GOATS, BROKE BURGER, BANK OF NOPE and more), `facadeTexture` (brick, concrete, glass or plaster with a window grid; by day curtains, blinds, plants and the odd person; at night about 40 % of windows lit warm or cool), `<Storefront>` (striped awning, sign, glass, stocked shelves, door, OPEN sign), `<RoofKit>` (AC units with turning fans, vents, antenna, dish, roof door, thick railings, optional solar, helipad, pigeons), `<FireEscape>`, `<Balcony>`, `<WindowAC>`, `<Drainpipe>`, `<StreetBuilding>` (all of it in one line, with a cheap `far` version) and `<BuildingRow>`.
- **6C streets:** `<Road>` (grain, patches, double yellow, lane dashes, bike lanes, manholes, kerb drains), `<LaneArrow>` with stop line, `<Crosswalk>`, `<Sidewalk>` (raised kerb, tiles, cracks, gum, ramps with yellow tactile pads), `lightPhase` + `<TrafficLight>` (lamps fade over 3 frames), `<WalkSignal>`, `<StopSign>`, `<StreetNameSign>`, `<StreetBench>`, `<RecycleBin>`, `<NewspaperBox>`, `<Hydrant>`, `<BikeRack>` with bikes, `<ParkingMeter>`, `<Bollard>`, `<PhoneBooth>`, `<BusStop>` with an ad, `<PlanterTree>` (3 shapes, 2 greens, gentle sway), `<Bush>`, `<FlowerBox>`, `<GrassStrip>`, `<PolesAndWires>` (thick sagging wires that won't shimmer), `<ParkedCars>`, `<StreetLight>`, `<Leaves>`, `<PaperCup>`, `<HoleBarrier>`, `<Scaffolding>`.
- **6D life:** `<SidewalkLife>` (walkers both ways on phones, with bags, dogs on leads, joggers, kids; each fades in and out over 3 m at the loop ends so nobody pops), `trafficSim` + `<StreetTraffic>` (cars speed up, keep their gap, stop at amber or red and go on green; simulated from frame 0 so it never jumps; brake lights when slow), `<Van kind>` (delivery, food truck, police, ambulance, fire truck, garbage truck, ice cream truck, bus, taxi; siren bars alternate smoothly, never strobe), `<DeliveryScooter>`, `<Clouds>`, `<Plane>`, `<Helicopter>` (soft rotor disc, slow blades), `<Blimp>`, `<SpinningSign>`, `<ManholeSteam>`, `<VendorFlip>`, `StreetFlag`, and `streetMoment` (the whole street freezes, stares, runs, cheers or turns together, cued by distance with scatter; pass `moment` to `SidewalkLife`).

Showcase composition `StreetsShowcase` (11 cards, 3 s each, one street): midday, golden hour, night, storefronts, rooftops, red means stop, city vehicles, sky life, street furniture, everyone runs, everyone stares. Checks: `npx tsc --noEmit` clean; a frame-by-frame script found no jumps in traffic (largest step 0.37 m at 11 m/s), no car crossing the stop line on red, walkers moving at most 0.1 m a frame with fades of at most 0.05 a frame, and traffic lamps changing over 3 frames (the red lamp popped off at the end of its cycle; fixed). No renders here; stills on the PC:

```
node tools/stills.cjs StreetsShowcase out/streets 0.4 45 135 225 315 405 495 585 675 765 855 945
```

### Step 6: city areas, speed and presets (section 6E-6F, items 54-65) — built

New file `src/components/three/kit/Areas3D.tsx`, all opt-in:

- **Areas (6E):** `<Downtown>` (glass and concrete towers, a plaza with a fountain, benches and walkers, `BANK OF NOPE`, a `<StockExchange>` with a scrolling made-up ticker, steady traffic), `<OldTown>` (brick walk-ups with fire escapes both sides of a narrow two-lane street, wires zig-zagging overhead, corner shops, parked cars), `<SuburbPlus>` (the existing suburb plus driveways with cars, `<Sprinkler>`, `<BasketballHoop>`, `<GardenGnome>`), `<Park>` (paths, a duck pond with paddling ducks, `<Playground>` with a moving swing and seesaw, `<PicnicTable>`, `<HotDogStand>`, joggers looping the path, instanced trees), `<Waterfront>` (the existing beach, a seawall and promenade, a pier on piles with lamps, bobbing `<Boat>`s, a `<Lighthouse>` whose beam sweeps slowly at night), `<IndustrialPlus>` (the existing yard plus a moving `<Train>`, a `<GantryCrane>` lifting a container, `<ContainerStacks>`, a `<Junkyard>`), `<HighwayPlus>` (six lanes of fast traffic, an `<Overpass>` with its own traffic, an `<ExitSign>` gantry, a `<TollBooth>` with arms that lift smoothly), `<Landmarks>` (city hall with steps and a dome via `<ColumnHall>`, a `<Mall>` with a full car park, a `<TVStation>` with a lattice mast), `<Airport>` (runway, terminal, control tower, parked `<Jet>`s and one taking off on a loop; the stadium is already in Venues3D).
- **Speed (6F 62-63):** `<Instanced>` (any number of boxes, cylinders, spheres or cones in one draw call, colour per copy), `<InstancedTrees>`, `<InstancedCars>`, `nearCam` and `<AutoLod>`; areas pass the camera so far towers switch to the cheap `far` version.
- **No shimmer (6F 64):** wires are 3 cm tubes, railings 5 cm, lane lines and paths drawn wide; nothing thinner than a pixel at 20 m.
- **No pops at loop ends:** cars, scooters and trains now slide down out of sight at the ends of their loops, clouds and the sky plane shrink away, the airport jet fades in and out; nothing appears or vanishes in one frame.
- **Presets (6F 65):** `<CityBlock area="oldtown" time="night" frame={frame} cam={camPos} />` for `main`, `downtown`, `oldtown`, `suburb`, `park`, `waterfront`, `industrial`, `highway`, `landmarks`, `airport`; `AREA_CAMS[area]` gives a starting camera and `areaGrade(area, time)` the colour grade.

Showcase composition `AreasShowcase` (10 cards, 3 s each, one `CityBlock` line each). Checks: `npx tsc --noEmit` clean; frame-by-frame script: airport jet at most 1.2 m a frame (36 m/s), toll arms 0.12 a frame, highway traffic 0.8 m a frame at 24 m/s, no jumps. No renders here; stills on the PC:

```
node tools/stills.cjs AreasShowcase out/areas 0.4 45 135 225 315 405 495 585 675 765 855
```

### Step 7: new buildings (section 5.1-5.6 and 6B item 37) — built

New files `src/components/three/kit/Interiors3D.tsx` and `src/components/three/kit/Exteriors3D.tsx`, all opt-in:

- **Interiors (5.1-5.6):** six open-front sets at human scale (16 x 12 x 4.5 m, camera from +Z), one line each: `<Interior kind="casino" frame={frame} />`. `INTERIORS[kind]` gives the hero's spot and facing, a backdrop colour and two camera moves (wide, close).
  - `<Hospital>`: ward beds with patients, `<HeartMonitor>` with a sweeping trace (and a `flatline` frame), IV stands, swaying curtains, gurney, crash cart, wheelchairs, lit X-ray box, a GET WELL balloon, nurses' station, TAKE A NUMBER with NOW SERVING counting up, waiting chairs, vending machine, QUIET PLEASE, numbered doors, sanitiser and the clipboard bill.
  - `<Casino>`: rows of `<SlotMachine>`s (chase lights, reels that stop one by one, a lever), `<RouletteTable>` (the wheel spins, the ball circles, drops and rides the wheel with no jump), poker and blackjack `<CardTable>`s with a dealer in a vest, cashier cage, a JACKPOT number rolling up, bar, VIP rope, patterned red carpet, chandeliers, mirrored pillars, a gold statue, dome camera, NO CLOCKS.
  - `<FastFood>`: tills with staff, lit menu board, kiosk, ORDER number screen, bell and bags, NOW HIRING, `<Fryer>` with bubbling oil and a basket that lifts, grill with smoke, soda fountain, trays, sauces, drive-through window with a headset, booths, ball pit, burger mascot, THANK YOU bin with a swinging flap, wet-floor sign, checker floor.
  - `<Gym>`: `<Treadmill>`s (one with a runner dripping sweat), bench press, squat rack, pull-up bar, swinging punching bag, turning fan, dumbbell rack, plates, kettlebells, mats, mirror wall, rubber floor, NO PAIN NO GAIN poster, speaker, sports TV, front desk with a card scanner that glows, towels, lockers, fountain, protein bar.
  - `<Terminal>`: check-in desks with belts, a `<DeparturesBoard>` whose rows flip one at a time, trolleys, security belt and arch, a `<Carousel>` with suitcases going round, LOST BAGGAGE, gate desk and joined seats, charging post, duty-free, coffee, a moving walkway, windows onto parked jets, a pilot, crew and a cleaner walking loops.
  - `<NewsStudio>`: curved news desk with GOAT NEWS, two anchors, headline screens, a seamless scrolling ticker, weather map, green screen, `<StudioCamera>`s with tally lights, teleprompter, light grid, boom mic, cables, ON AIR light, control room behind glass with a director in headphones, makeup mirror, a `<WallClock>` with moving hands.
  - Patterned floors are drawn once and cached: `floorMat('lino' | 'checker' | 'carpet' | 'rubber' | 'terrazzo' | 'tile' | 'studio')`.
- **Exteriors (6B 37):** street-scale buildings that drop into `CityBlock` / `MainStreet`: `<GlassTower tint="blue" | "green">`, `<LandmarkTower>` (stepped, with a spire, lit ledges and a slow red light at night), `<OfficeBlock logo="NOPE CORP">` (revolving door, planters), `<WalkUps>`, `<HospitalBuilding>` (red cross, EMERGENCY bay, ambulance), `<PoliceStation>` (blue lamps, patrol cars, flag), `<FireStation>` (bay doors that roll up with `open`, a truck that rolls out with `rollOut`), `<School>` (clock, flag, fence, bus, kids), `<Church>` (steeple, bell that swings with `ring`, round coloured window), `<ParkingGarage>` (decks with cars, ramp, barrier arm, price sign), `<DriveThru>` (a queue of cars that creeps forward a car length at a time, glowing speaker box, OPEN LATE pole sign), `<GasStation>` (canopy lights, pumps, a customer, a price board that creeps up). One line each: `<Exterior kind="fire" frame={frame} night />`; `EXTERIOR_CAMS[kind]` gives a street-height camera. Windows use the shared cached facade textures (`facadeMat` is now exported from Streets3D; nothing else there changed).
- **No pops:** blinking things fade over several frames (beacons, chase lights, card scanner, bin flap); the departures board changes a row's words at the thinnest point of its flip; cars leaving the drive-through queue slide down out of sight; grill smoke grows and shrinks to nothing.

Showcase composition `BuildingsShowcase` (19 cards, 3 s each: six interiors with the hero standing in each, then 13 exteriors, the last three at night). Checks: `npx tsc --noEmit` clean; frame-by-frame script: roulette ball at most 0.07 m a frame, drive-through cars at most 0.24 m a frame with no jumps above ground, departures board text only changes while a row is folded. No renders here; stills on the PC:

```
node tools/stills.cjs BuildingsShowcase out/buildings 0.4 45 135 225 315 405 495 585 675 765 855 945 1035 1125 1215 1305 1395 1485 1575 1665
```

### Step 8: THE GOAT VAULT lair (section 5.7, items 1-46) — built

- `kit/Lair3D.tsx`: lair materials (gold-vein rock texture, black marble, gold, velvet, hay), inside-facing room boxes
  with an open front, `Gilded` (turns any prop to gold), henchgoats (hard hat, headset, lab coat, typing, cheering on
  their hind legs), the outside (`GoatMountain`: carved goat head with glowing eyes and a hangar-door mouth, a goat on
  the peak against the moon; `PettingZoo`: FREE HUGS sign, trough that lifts to show the slide), zone 1 `GrandHall`
  (Hay Throne of gold bars with coin steps and Chewbert in a tilted crown, Money Mountain with sliding notes and the
  money chute, chained YOU 0 | GOAT N flip-digit scoreboard with sweeping beams, six banners, gold statues, gold-coin
  moat with drawbridge, gold under-light, purple-red torches, white spot on the throne, dust and ceiling haze), zone 2
  `DealRoom` (glossy desk, banker's lamp, contracts, unrolling scroll, chained pen, two-way mirror with goats behind,
  trophy case, red button and the trap door the hero falls through), zone 3 `ControlRoom` (30 CCTV screens with
  TARGET: YOU, city map table with goat markers and the YOU: $0 tablet, headset goats typing, lab-coat goat, the two
  levers, spinning alarm and CHA-CHING sign) and the easter eggs 33-39 (dartboard, PAYDAY calendar, cash vending
  machine, RULE 1 sign, portrait wall, monocle painting, hamster wheel that powers a bulb).
- `kit/LairZones3D.tsx`: zone 4 `MoneyFactory` (conveyor into a goat-mouth shredder, GOAT BUCKS presses, coin sorters,
  forklift goats, catwalk patrol, pipes, steam and MAX GREED gauges), zone 5 `VaultZone` (building-size round door with
  a goat-horn handle and lock rings that unlock and swing open, coin pool with a diving board and a splash, YOU / ALSO
  YOU / YOU AGAIN safe walls, swaying red laser grid), zone 6 `Hangar` (Goat Mobile, Goat Copter with hay net, Goat
  Rocket TO THE MOON that launches through a sliding roof, chasing runway lights), the arrival dive (`ArrivalDive` set
  plus `diveCam(u)` camera path through the mouth, down the tunnel and the shaft of falling bills into the hall),
  `LAIR_CAMS` (outside, entrance, throne wide, throne close, deal desk, control wall, factory, vault door, hangar),
  `LAIR_SKY`, and the one-liner `<GoatVault zone=... frame=... />` with event props `turnAt`, `tickAt`, `cheerAt`,
  `moneyAt`, `lightsAt`, `trapAt`, `alarmAt`, `unlockAt`, `diveAt`, `launchAt`.
- Animations 40-46 are all start-frame events with eased motion; loops (conveyor bills, press sheets, coins, steam,
  shaft bills, sliding notes) fade before they restart. Checked in code for single-frame jumps (diver, forklift turns,
  rocket rumble, bundle drop, bill fades). Existing episodes are unchanged; everything here is opt-in.
- Showcase: `LairShowcase` (13 cards, 55 s). Stills on the PC:
  `node tools/stills.cjs LairShowcase out/lair 0.4 60 200 280 330 390 480 600 720 830 990 1100 1200 1320 1450 1600`

### Step 9: the 30 city animations (section 7) — built

- **Shared tools** (`kit/CityFX3D.tsx`): a 7×7-block city (`cityLayout`, hero's house in the block south of centre) drawn by `<FxCity>` with instanced window shells, roofs, signs, lamps, trees, people, cars, birds and rooftop billboards. Everything is driven by a `CityFx` rule set: per-building windows/signs/height/tilt, per-lamp light, per-person look-up/turn/run/cheer/yawn/goat, per-lane traffic speed, billboards flipping to a poster. Walking and traffic speeds are integrated (`cumul`), so a freeze or a jam never makes anyone jump. Ripples use `wave(distance, frame, at, speed, soft)`. Sky layers: `MoneyRain`, `CoinFlood`, `Fireworks`, `Weather` (rain/snow).
- **The thirty** (`kit/CityAnims3D.tsx`, `CITY_ANIMS` 1-30, `<CityAnim id frame start>`, `cityAnimCam`, `cityAnimLight`): blackout (hero's window last), lights on, power surge, everyone looks up (a giant gold coin), everyone turns to the hero, freeze, stampede, city applause (windows pulse), everyone yawns, goat takeover, traffic jam ripple, all-red/all-green, evacuation (police, ambulance, fire, buses with sirens), helicopter swarm with searchlights, money rain, money flood (cars and people float), bank run queues, prices ticking up, windows exploding outward with a shock ring, earthquake (sway grows with height, dust), sinking, the hero's house rising 160 m, tornado (car, cash and a cow in orbit), giant Chewbert eating the top off a tower in three bites, fireworks, billboard takeover, instant snow (roofs and streets whiten), day to night in two seconds, 2010 to 2026 time-lapse (in-world year sign, buildings go up, a few knocked down and rebuilt, trees grow), and the zoom-out from the street to the whole Earth with a beacon on the house.
- **No pops**: every change is a ramp, a wave or a smooth oscillation. Code check of all 30 per frame: windows/lamps/signs change at most 0.25 per frame (0.41 in the power-surge flutter, a smooth sine), crowd poses at most 0.19, building heights at most 0.24, cameras smooth, the zoom-out grows by at most 9.4% distance per frame. Nobody vanishes (the tornado makes people run; cars stop). Fireworks add soft coloured light, never white flashes. The freeze stops walkers and cars over three frames on purpose.
- **Sound**: the traffic jam's honks, sirens, applause and the bites are left to the sound pass.
- **Opt-in**: nothing existing changed; showcase `CityAnimsShowcase` (30 cards, 3830 frames).

Stills on the PC (one frame two-thirds into each card):

```
node tools/stills.cjs CityAnimsShowcase out/cityanims 0.4 79 199 319 439 559 679 799 919 1039 1159 1279 1399 1539 1669 1789 1909 2029 2149 2269 2389 2529 2659 2799 2949 3099 3229 3349 3469 3602 3769
```

### Overhaul fixes (docs/OVERHAUL_FIXES.md, after the first PC render) — built 12 Dec 2026

One commit per group on `look-overhaul`. Each commit message says what the frames should now show.

- **0. Sky crash:** GradientSky's fragment shader had `#include <colorspace_fragment>` on the same line as code; it is on
  its own line now. No other new ShaderMaterial uses an include.
- **1.1-1.3 Chewbert HD:** the two goats stood outside the portrait frame; now old and HD stand side by side at the same
  scale, full body, about 60% of the frame height, same horns, ears, proportions and green bow tie.
- **2.1 Old vs New:** both heroes side by side with about 10% margins, framed from the knees up (waist-up would cut them
  at the sides in a 9:16 frame).
- **2.2 Acting face:** the 10 moods each held 0.8 s (24 frames), easing into each over 5 frames.
- **2.3 Line-ups:** hair and uniform line-ups stand on raised risers (back rows 0.42 m and 0.84 m higher) with the
  camera pulled back, so no row hides another.
- **3.1-3.9 Moves:** every card plays on a still Old Town street set (plaza, shopfronts, road, benches, lamps, trees); a
  follow camera keeps the subject at about half the frame height; each move is timed anticipation 0-0.5 s, move
  0.5-1.8 s, settle after; the launch arc is followed; reactions and gestures are one hero, one at a time, held 1 s
  and eased into each other; effects split into FIRE + STEAM and SPARKS + CLANG; breakage split into WOOD BREAK and
  SCREEN CRACK, each centred; the villain walk shows Chewbert alone (no overlap); the car is filmed from the side at a
  3/4 angle doing speed-up, nose-dip brake and stop rock; the crowd stands in rows going back. 18 cards.
- **4.1 Haze:** `haze` is now a linear range: clear to 20 m, at most 25% at 100 m, fully hazed only at 400 m and beyond;
  cameras far from their subject get less haze (scaled by 120 / distance past 120 m), so aerials stay clear.
- **4.2 Midday:** saturation 1.15 -> 1.26, contrast 1.05 -> 1.09.
- **4.3 Golden hour:** about half the old strength; the Old Town midday card keeps the old look as grade `oldtown`.
- **4.4 CityAnims 2010 TO 2026 and RISING:** clear under the new haze.
- **4.5 CITY MIDDAY:** the hero fills about half the frame height in front of the buildings.
- **5.1 LIFT:** filmed from inside the car, with a ceiling light; hero by the button panel, floor display over the door.
- **5.2 CLASSROOM:** camera raised to 2.9 m; the hero stands beside the board.
- **5.3 CITY VEHICLES and SKY LIFE:** camera between two poles and two lamps, in front of the pole line.
- **5.4 LANDMARK:** floodlit from below on every face, lit windows, glowing upper ledges and spire.
- **5.5 THE MOUNTAIN and THE DIVE:** moonlit blue rim and fill, 18 lit windows on the slopes, a glow along the mouth door.
- **6.1 CLUB:** near-white key so skin stays natural; colour in the fill, rim and beams, which sweep round the subject.
- **6.2 CHURCH and FIRE STATION:** covered by 4.3.
- **6.3 GYM:** the wide shot starts at 6.6 m, so the hero is in the middle distance.
- **6.4 NEWSROOM:** higher, centred camera that holds both screens and the whole GOAT NEWS sign; teleprompter moved aside.
- **6.5 PRICES UP:** five shoppers near the camera who watch the boards and turn to camera, shocked, as prices run away.
- **6.6 Captions:** drawn only inside the showcase compositions; no episode imports a showcase.
- **7. Checks:** `tsc` clean. Yawn, Breath and EngineEpisode pass neither `haze` nor `grade` and use none of the changed
  kits (Look3D grades, Areas3D, CityAnims3D, Exteriors3D, Interiors3D, Lair3D, LairZones3D), so they render as before;
  Stage3D's only change is inside the `haze` branch. Every new change eases over 3 or more frames.

Stills for the changed showcases on the PC:
```
node tools/stills.cjs FacesShowcase out/faces 0.4 40 91 139 163 235 283 375 450 490 520
node tools/stills.cjs MovesShowcase out/moves 0.4 41 116 200 328 488 601 676 760 841 925 1015 1096 1171 1246 1321 1396 1471 1560
node tools/stills.cjs LookShowcase out/look 0.4 40 115 190 265 340 415 490
node tools/stills.cjs DressedRoomsShowcase out/rooms 0.4 40 100 160 220 280 340 400 460 520 580 640 700
node tools/stills.cjs StreetsShowcase out/streets 0.4 45 135 225 315 405 495 585 675 765 855 945
node tools/stills.cjs AreasShowcase out/areas 0.4 45 135 225 315 405 495 585 675 765 855
node tools/stills.cjs BuildingsShowcase out/buildings 0.4 45 135 225 315 405 495 585 675 765 855 945 1035 1125 1215 1305 1395 1485 1575 1665
node tools/stills.cjs LairShowcase out/lair 0.4 60 200 280 330 390 480 600 720 830 990 1100 1200 1320 1450 1600
node tools/stills.cjs CityAnimsShowcase out/cityanims 0.4 79 199 319 439 559 679 799 919 1039 1159 1279 1399 1539 1669 1789 1909 2029 2149 2269 2389 2529 2659 2799 2949 3099 3229 3349 3469 3602 3769
```
