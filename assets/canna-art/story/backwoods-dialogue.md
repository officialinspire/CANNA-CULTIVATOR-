# Backwoods & Bolides

Dialogue draft for CANNA-CULTIVATOR. Use one short line per advance. Play introductions and milestones once per run. Read the rules and current values from the game UI.

Use `earl-cornbread.webp` for Earl and `third-wave-warehouse.webp` for Qiao's introduction. The market atlas, `market-regulars.webp`, has Sunny, Darnell, Marty, and June in reading order. In `deer-and-meteor-atlas.webp`, the cells are alert doe, grazing doe, meteor, and Meteor Haze badge in reading order. Both atlases use equal 2 × 2 cells.

## Expressions

Tag a line with the look it is said with: `['The line', 'angry']` for whoever is talking, `says('june', 'The line', 'unimpressed')`, or last in a `card()`. Leave the tag out for Normal. A look that somebody does not have is shown as Normal. Use Bored for anything flat, tired or at ease, which is most of Earl's quiet lines, and keep Excited for real surprise or pleasure.

| Who | Id | Their own, beside Normal, Excited, Angry and Bored |
|---|---|---|
| Earl | `earl` | `stoned` |
| Sunny | `sunny` | `stoned` |
| Darnell | `darnell` | `skeptical` |
| Marty | `marty` | `flustered` |
| Grandma June | `june` | `unimpressed` |
| Nina | `nina` | `reluctant` |
| Trent | `trent` | `confused` |
| Qiao Ren | `qiao` | `calculating` |
| Third Wave, on lamps | `lamps` | `alarmed` |
| Third Wave, on boxes | `boxes` | `shifty` |
| Mrs. Gray | `gray` | `concerned` |
| The farmhand | `hand` | `startled` |
| The kid at the gate | `kid` | `caught` |

## Earl Mercer

Earl is a Michigan grower, Vietnam veteran and former POW, and an old hippie with a soft spot for the people who work his farm. His voice is direct. He jokes when there is room, and gets plainspoken when someone's livelihood is at stake.

| Trigger | Speaker | Line |
|---|---|---|
| First visit | Earl | Welcome to the Cornbread Mafia. The name sounds bigger on paper. In person it's me, a cat, and a tractor that starts when it feels respected. |
| Select a tray | Earl | Tap the plant. She's got a whole panel telling you what's wrong. I had to find out by looking disappointed at it. |
| First water | Earl | Check the water gauge, then give her a drink. You're watering a plant. You ain't putting out the barn. |
| First feed | Earl | N for leafy growth, P for flowering, K for a plant that can take a little stress. Check which one she's short on before you spend it. |
| First pest alert | Earl | See that little bug on the leaf? That's a customer who ain't paying. Hit Spray when you've got some in stock. |
| First location choice | Earl | Indoors, the lights and water are your job. Outdoors, the sky makes decisions without consulting you. So do the deer. |
| Better lights unlocked | Earl | Those new lamps throw light across the whole bench. Buy 'em if you've got plants to put under 'em and enough cash left to feed 'em. |
| Reservoir unlocked | Earl | A tank buys you time. Water still has to come from somewhere. Ask me how I know. |
| Enter Genetics Lab | Earl | Check both parents and the conditions before you cross. Once you commit, those trays are empty. |
| First ripe plant | Earl | Cut at the stem and drop the nug in the tray. If you just want it done, use Quick Harvest. Nobody's grading your handwriting. |
| Deer eats a plant | Earl | That deer stood there chewing while I hollered. I'll give her this. She knows good product. |
| Ladybug arrives | Earl | Leave that little red one alone. She's the only help around here that works for lunch. |
| Meteor landed | Earl | It’s still glowing out there. Go look past the fence. If it hisses, come get me. If it asks for cash, tell it we're closed. |
| The same, from the barn | Earl | It’s still glowing out past the fence. Open the Field Journal, in the Pause menu, and press Investigate. I’ll mind the barn. |
| Meteor Haze discovered | Earl | Meteor Haze. All right. That name's earned. |

## Third Wave

Qiao Ren runs a fictional rival crew in a local warehouse. He is a calculating seller who understands a town's cash shortage. Earl's suspicion comes from his history and from the damage a bad deal can do to his neighbors.

| Trigger | Speaker | Line |
|---|---|---|
| Rival introduction | Qiao | I don't need the best crop in Michigan. I need the cheapest shipment this town can get on Friday. |
| Rival introduction | Crew member | One of the lamps went out. |
| Rival introduction | Qiao | Turn the boxes around. We'll load from the other side. |
| Earl reacts | Earl | I spent a long time in a camp waiting for men in clean shirts to keep their word. Qiao smiles like he already knows what I'm going to lose. |
| Earl reacts | Player | Then judge the deal. We know what he offered. We don't know everybody in that room. |
| Earl reacts | Earl | Fair. He wants the whole order, cash up front. That's plenty to go on. |
| First premium order filled | Qiao | They paid that much for yours? |
| First premium order filled | Earl | Sure did. Folks remember who delivers what they promised. |

## Market regulars

Match the portraits in row-major order. All buyers are 21 or older. Use their first-order lines when the order becomes relevant.

| Portrait | Buyer | Line |
|---|---|---|
| Top left | Sunny, longtime hippie and strain hunter | I've driven forty minutes for weirder things. Usually there was a field and a guy selling crystals. Today I just need the strain on the ticket. |
| Top right | Darnell, the neighborhood dealmaker | I need the grade on the order. My people ask questions. Especially the ones who still owe me money. |
| Bottom left | Marty, smoke-shop owner | I pay for reliable indoor stock. Put the batch number on the ticket. Last time I got a receipt that just said “trust me.” (Retired: Nina buys the indoor stock now. See The Plugs.) |
| Bottom right | Grandma June, Frost Cellar regular | I asked for FROST+, honey. I drove here in January. That doesn't mean I'm paying a premium for cold hands. |
| Optional encounter | Earl | Come back when you're twenty-one. We sell here. We don't do birthdays by negotiation. |

## Campaign scenes

These are in the game, in `SCENES` in `index.js`. Change both together.

Earl blames people he has not met. He is wrong every time and somebody says so, and he has to sit with it. What settles who is behind the boxes is the mark on them and three people who saw the man, never where anybody is from. The prologue and the empty hooks are played straight: no jokes on the cards about the camp or about losing the farm.

Nobody in the first six scenes knows who is paying for the lamps. Mrs. Gray does, in Who Pays for the Lamps.

### Score cues

Each scene names the cue it wants, as `cue` in `STORY_TALKS`. `sceneCue()` gives it while the scene is up, a replay included. The cards that follow an answer keep the cue of the scene they belong to. `MUSIC` has the track for each. Keep these ids as they are, whatever they play.

| Cue | Scene |
|---|---|
| `score-prologue` | Black Spruce Hollow |
| `score-first-shift` | First Shift |
| `score-clue-carton` | Half Price, both answers |
| `score-clue-nina` | Nina’s Fridays |
| `score-clue-trent` | Trent’s arithmetic |
| `score-warehouse` | Third Wave, both answers |
| `score-meteor-night` | The night |
| `score-meteor-sprout` | The sprout |
| `score-comeback` | Back at the Gate |
| `score-mrs-gray` | Who Pays for the Lamps |
| `score-epilogue` | Epilogue |

### 1. Black Spruce Hollow

Opens a Story game.

| Picture | Speaker | Line |
|---|---|---|
| prologue 1 | *Narrator* | Spring, 1973. A prisoner exchange, a long flight, and a runway somebody had taken the trouble to sweep. |
| prologue 1 | *Narrator* | Earl Mercer was twenty-four. For four of those years he had lived in a room he could cross in five steps. |
| prologue 1 | Earl | They clapped. I didn’t know what to do with my hands. It’d been a while since they were mine to do things with. |
| prologue 1 | Earl | A man with a form asked me what I wanted. I said a door I could open. |
| prologue 2 | *Narrator* | He found one in northern Michigan, on forty acres nobody else would have. Black Spruce Hollow. |
| prologue 2 | Earl | Seeds in after the last frost, and out in the field with ’em till fall. Fifty-some years, and I never got tired of watching them come up. |
| prologue 3 | Earl | Then the snow comes, and you move the whole business into the barn and keep the lamps lit till spring. |
| prologue 3 | Earl | Out in the warm, in for the cold. It ain’t a complicated life. I’d had a complicated one. |

### 2. First Shift

Straight after the prologue. The tour follows.

| Picture | Speaker | Line |
|---|---|---|
| prologue 3 | *Narrator* | Then the weather quit keeping its appointments. Frost in June. Rain from the side. One year had two Aprils and no May. |
| prologue 4 | *Narrator* | And one morning there was nothing on the order board but hooks. |
| prologue 4 | Earl | I used to have to go out and buy more hooks. |
| prologue 4 | Farmhand | Maybe they’re just late. |
| prologue 4 | Earl | Folks who’ve bought from me for thirty years ain’t late. They’re buying from somebody else. |
| prologue 4 | Earl | I can’t lose this place. I don’t know how to be anywhere else. |
| prologue 4 | Earl | ...You know how to water a plant? |
| prologue 4 | Farmhand | I know where the water is. |
| prologue 4 | Earl | That’s more than the last one. You’re hired. First shift’s now. Be civil to the tractor. |

### 3. Half Price

First visit to the Market. Ends in an answer: “It’s a box, Earl” or “Let’s ask Marty”.

| Picture | Speaker | Line |
|---|---|---|
| carton 1 | Marty | Don’t take this personal, Earl. Somebody’s been dropping these off. Same weight as yours. Half the price. |
| carton 2 | *Narrator* | A plain white takeout carton. Three green waves in a ring. Inside it was mostly stems, and damp. |
| carton 1 | Earl | That’s a takeout box. So it’s them at the Chinese place on Main. I knew it. I never did trust that outfit. |

### 3a. “It’s a box, Earl”

| Picture | Speaker | Line |
|---|---|---|
| carton 1 | Earl | ...It’s a box. |
| carton 1 | Marty | Mrs. Lin’s boxes have a rooster on them, Earl. You’ve eaten out of four hundred. She asked after your knee. |
| carton 1 | Earl | I know what they look like. I heard myself. That was a rotten thing to say about somebody who asks after my knee. |
| carton 2 | Farmhand | So we find out who has seen this mark, and we ask them. |

### 3b. “Let’s ask Marty”

| Picture | Speaker | Line |
|---|---|---|
| carton 1 | Marty | Mrs. Lin? Her boxes have a rooster on them, Earl. You’ve eaten out of four hundred. She asked after your knee. |
| carton 1 | Earl | ...She did? Then that was a rotten thing for me to say. Strike it. |
| carton 2 | Farmhand | So we find out who has seen this mark, and we ask them. |

### 4. Same Box Twice: Nina

A later visit to the Market, after 2 sales.

| Picture | Speaker | Line |
|---|---|---|
| carton 3 | *Narrator* | Nina keeps the shop on Depot Street. Two of her shelves used to have Earl’s name on them. |
| carton 3 | Nina | Same mark, see? There’s a van, every Friday. He wants the whole shelf, cash up front, or he drives on. |
| carton 3 | Farmhand | Did he say who he was? |
| carton 3 | Nina | He said “Friday.” |
| carton 3 | Nina | The June frost took out my grower. I had bare shelves, two people on payroll, and a landlord who doesn’t accept weather. |
| carton 3 | Nina | So I took it. My lab tests everything I sell. I didn’t send them that, because I already knew. That’s the part I’m not proud of. |
| carton 3 | Earl | Rent’s due whether or not my plants are pretty. I’d have taken it too. |
| carton 3 | Nina | You’d have haggled. |

### 4. Same Box Twice: Trent

A later visit, after 3 sales.

| Picture | Speaker | Line |
|---|---|---|
| portrait | Trent | Half price, right? So I ran it. Then I ran it again. At that number he loses money on every single box. |
| portrait | Farmhand | Who does? |
| portrait | Trent | Tall guy. Long black coat, glasses, clipboard. Writes everything down. I asked for a receipt and he looked at me like I’d asked for a kidney. |
| carton 2 | *Narrator* | The same carton. The same three waves. |
| portrait | Earl | That’s three people and three boxes, and not one of ’em guessing. Which is more than I can say for me. |

### 5. Third Wave

In the field, once all three accounts are in. Ends in an answer: “It’s one man, Earl” or “You blamed Mrs. Lin”.

| Picture | Speaker | Line |
|---|---|---|
| carton 4 | *Narrator* | Friday. They followed the van, a good way back, to a warehouse behind the rail yard. |
| warehouse 1 | Qiao | I don’t need the best crop in Michigan. I need the cheapest shipment this town can get on Friday. |
| warehouse 1 | Crew member | One of the lamps went out. |
| warehouse 1 | Qiao | Turn the boxes around. We’ll load from the other side. |
| carton 4 | *Narrator* | Long coat, glasses, clipboard. Cartons to the ceiling, three green waves on every one. On the van, “Third Wave.” On the lease, Qiao Ren. |
| carton 4 | Earl | So I was right. I said from the start it’d be one of them. |

### 5a. “It’s one man, Earl”

| Picture | Speaker | Line |
|---|---|---|
| carton 4 | Earl | ...One man, with a clipboard. Nina saw him, Trent saw him, and the boxes match. That’s what we know. The rest was me. |
| prologue 4 | Earl | I did a long stretch on account of what somebody reckoned I was. You’d think I’d be slower to do it to other folks. |
| carton 4 | Earl | He’s cheap. That’s the whole of the deal, and I ain’t going to race him down to it. |
| prologue 4 | Earl | We win folks back three ways: quality, whole orders filled, and a strain he hasn’t got. I wrote it down under Milestones. Story, in the Pause menu. |

### 5b. “You blamed Mrs. Lin”

| Picture | Speaker | Line |
|---|---|---|
| carton 4 | Earl | ...I did. And she asked after my knee. I owe that woman an apology, and a proper tip. |
| carton 4 | Farmhand | What we’ve got is a van, a coat and a thousand matching boxes. That’s him. It isn’t anybody else. |
| carton 4 | Earl | He’s cheap. That’s the whole of the deal, and I ain’t going to race him down to it. |
| prologue 4 | Earl | We win folks back three ways: quality, whole orders filled, and a strain he hasn’t got. I wrote it down under Milestones. Story, in the Pause menu. |

### 6. Back at the Gate

After a quality sale, a whole order and a rare strain. Earl apologizes to Mrs. Lin to her face, and gets no joke in until she has let him off. She has no portrait yet: the rooster off her boxes stands for her.

| Picture | Speaker | Line |
|---|---|---|
| warehouse 1 | Qiao | Cut the price again. |
| warehouse 1 | Crew member | Any lower, boss, and we’re paying them. |
| warehouse 1 | Qiao | ...Then water something. |
| prologue 2 | Earl | Hear that? No, me neither. Nobody’s asked me about his price all week. I had to go and buy hooks. |
| epilogue 4 | *Narrator* | That left one call to make. Main Street, after the lunch rush. Earl had a jar in one hand and his hat in the other. |
| epilogue 4, him in front | Earl | Mrs. Lin, when those white boxes turned up I said they were yours. I didn’t ask anybody. I just said it, out loud, in a shop. |
| epilogue 4 | Mrs. Lin | I heard. Marty is not a quiet man. |
| epilogue 4, him in front | Earl | It was wrong, and it was rotten, and you’ve never been anything but good to me. I’m sorry. |
| epilogue 4 | Mrs. Lin | All right, Earl. Next time, look for the rooster. Now sit. How is the knee? |
| prologue 2 | Earl | She kept the jar and sent me home with soup. I’m not sure I came out ahead on the apology. |
| evidence 3 | Earl | One thing bothers me. A man who sells at half price ought to be broke by now. Somebody’s paying for all those lamps. |

## The Plugs

These are in the game, in `PLUGS` and `STORY_TALKS` in `index.js`. Change both together. All six are adults, and so is everybody they sell to. Trent is 22 and checks IDs. Marty and Nina insult each other's shops, never each other's customers.

Earl's memory in Sunny's scene is played straight. The farmhand answers it with what is in the room, and nobody makes a joke until he is back.

### Darnell

| When | Speaker | Line |
|---|---|---|
| First meeting | Darnell | I need the grade on the order. My people ask questions. Especially the ones who still owe me money. |
| First meeting | Darnell | Now, your price. I had a different number in mind. It’s like yours, but smaller. |
| First meeting | Earl | I had a gate in mind. It’s like an open one, but shut. |
| Takes the job “Just a Sample” | Darnell | Ten grams, as a sample. Five under your price, since we’re friends. |
| Takes the job “Just a Sample” | Farmhand | We met last week. |
| Takes the job “Just a Sample” | Darnell | And look how far we’ve come. If it’s right, I’ll take eighty more at a real price. |
| Loyal | Darnell | Full price. Don’t tell anybody I said that. I’ve got a reputation to keep low. |

### Sunny

| When | Speaker | Line |
|---|---|---|
| First meeting | Sunny | I’ve driven forty minutes for weirder things. Usually there was a field and a guy selling crystals. Today I just need the strain on the ticket. |
| Takes the job “A Plate with Some Colors” | Sunny | Three strains. I like a plate with some colors on it. Say, Earl, you ever get mushrooms out here? |
| Takes the job “A Plate with Some Colors” | Earl | I’ve got a cow pasture. Everything I ever found in it, I scraped off my boot. |
| Takes the job “A Plate with Some Colors” | Sunny | You never tried them, though? |
| Takes the job “A Plate with Some Colors” | Earl | Once. Nineteen seventy-six. The walls came in, and I knew how many steps across they were. I could hear the lock. |
| Takes the job “A Plate with Some Colors” | Farmhand | Earl. This is the barn. That’s the cat. Look, the door’s open. |
| Takes the job “A Plate with Some Colors” | Earl | ...So it is. And there she is. Thank you. |
| Takes the job “A Plate with Some Colors” | Sunny | Sorry, man. Just the weed, then. |
| Takes the job “A Plate with Some Colors” | Earl | Just the weed, Sunny. It comes with a label. |
| Loyal | Sunny | You’re my people now. I’d have a ceremony, but last time a goat ate the wreath. |

### Grandma June

| When | Speaker | Line |
|---|---|---|
| First meeting | Grandma June | I buy for the whole Thursday card table, honey. Fourteen of us, and about nine good knees. |
| First meeting | Grandma June | So I buy big. FROST+ when you have it. I drove here in January. That doesn’t mean I’m easily impressed by cold hands. |
| Takes the job “The Thursday Circle” | Grandma June | Three hundred grams, for the circle. Delores has the one hip, Walt has the other, and the bridge final runs all weekend. |
| Takes the job “The Thursday Circle” | Earl | That’s more than the whole county buys at Christmas. |
| Takes the job “The Thursday Circle” | Grandma June | The county doesn’t have Walt. |
| Loyal | Grandma June | I told the whole table this is the only farm we buy from. Walt put it to a vote. I didn’t count his. |

### Marty

| When | Speaker | Line |
|---|---|---|
| First meeting | Marty | I run a smoke shop. My customers count change. I need stock they can afford, and this time I need it to not be stems. |
| First meeting | Marty | Nina’s got a chandelier in her dispensary. For weed. I’ve got a bell on the door and it works fine. |
| Takes the job “The Bottom Shelf” | Marty | A hundred and twenty grams, nothing fancy. Nina sells one gram in a box with a magnet in it. You know what mine comes in? A bag. It closes. |
| Loyal | Marty | I threw the white boxes out. Your jars are in the front window, where Nina can see them from her chandelier. |

### Nina

| When | Speaker | Line |
|---|---|---|
| First meeting | Nina | Nina Pike. I own the licensed dispensary on Depot Street. My lab tests everything, so bring me indoor, with a number on it. |
| First meeting | Nina | Did Marty mention the chandelier? It’s a light fixture. He’d know that if he ever changed a bulb. |
| Takes the job “Short Supply” | Nina | My usual supplier is short, and I have eighty grams of empty shelf. Indoor, ninety percent, and I do check. |
| Takes the job “Short Supply” | Nina | Marty checks his by holding it up to the window. You should see the window. |
| Loyal | Nina | You’re on the permanent shelf. Printed label and everything. Marty’s still on masking tape. |

### Trent

| When | Speaker | Line |
|---|---|---|
| First meeting | Trent | Trent. Twenty-two, senior year, second one. Campus demand is up and to the right. All twenty-one and over. I check. There’s a spreadsheet. |
| First meeting | Earl | Is he selling me something? |
| First meeting | Farmhand | He’s buying, Earl. |
| First meeting | Trent | I like to think we’re all shareholders. |
| Takes the job “Q4 Deliverables” | Trent | Okay, headline number: one hundred grams. One strain, consistent quality, ten days. Guidance is firm. |
| Takes the job “Q4 Deliverables” | Earl | What happens if it’s late? |
| Takes the job “Q4 Deliverables” | Trent | We’d have to restate the semester. |
| Loyal | Trent | I’m moving you from vendor to strategic partner. It’s not a raise. It’s more of a feeling. Strong year, though. |

### The invitation

After all six are loyal. Nobody knows who it is from, and nothing in the game says.

| Speaker | Line |
|---|---|
| Earl | Envelope came. No stamp, no name, and the cat was sitting on it like she’d signed for it. It’s with The Plugs, in the Market. |
| Earl | Six people who can’t agree on a light fixture agree on you. Somebody noticed. |
| On the card | “I hear six difficult people agree about you. That has never happened before. I buy quietly, and I don’t haggle. Keep an evening free. Wipe your feet.” There is no name on it. |

## Out by the Cow Pasture

These are in the game, in `SCENES` and `STORY_TALKS` in `index.js`. Change both together. `meteor` is `meteor-night-cards.webp` and `reveal` is `third-wave-reveal-cards.webp`, with cells in reading order. Nobody settles what the stone was: the farmhand and the buyers may doubt it, and what the plant does is true.

### The night

After Sunny's request, at night. The meteor of the atlas crosses the sky on “Then the cow looked up.”

| Picture | Speaker | Line |
|---|---|---|
| meteor 1 | Narrator | Sunny went home, but the question stayed. That night Earl took a flashlight out to the cow pasture. |
| meteor 1 | Earl | I’m not looking for mushrooms. I’m checking the fence. A man can check a fence. |
| meteor 1 | Earl | And I put a seed in by that end post this afternoon. I’m checking on that, too. |
| meteor 1 | Narrator | Then the cow looked up. |
| meteor 2 | Earl | That ain’t a plane. |
| meteor 3 | Narrator | It came down past the fence, an arm’s length from the end post. The ground jumped. Everything on the farm was still standing. |
| meteor 3 | Earl | That’s right where I put my seed. |
| meteor 3 | Farmhand | It’s still glowing. One of us ought to go and look. |

### The sprout

Once it has been brought home.

| Picture | Speaker | Line |
|---|---|---|
| meteor 4 | Narrator | The stone was blue, and still warm. Beside it, where the seed had gone in, stood a sprout. It was purple, and it had frost on it. |
| meteor 4 | Earl | That was an ordinary seed. I know, because I’m the one who paid ordinary for it. |
| meteor 4 | Farmhand | It was a satellite, Earl. Some piece of one. And seeds come up. It’s what they do. |
| meteor 4 | Earl | I’m not saying aliens. I’m saying I built that hill out of mashed potatoes at supper, and I couldn’t tell you why. |
| meteor 4 | Earl | If it comes back and plays us five notes, you’re answering it. Now get her in a tray. I think she’s growing while we stand here. |

### Afterwards

| When | Speaker | Line |
|---|---|---|
| First Meteor Haze harvest | Farmhand | I still say it was a satellite. But I kept a tally, Earl. She was ripe in half the time of anything else we grow, and the cold barely touches her. |
| First Meteor Haze harvest | Earl | Satellites don’t do that. |
| In the Market with it | Sunny | It fell out of the sky? I believe you, Earl. |
| In the Market with it | Earl | That’s what worries me. |
| The same, once met | Nina | I don’t believe a word of it. But my lab ran it twice, because they didn’t believe the potency either. |
| The same, once met | Marty | Sky, truck, I don’t care what it fell off. I can see the buds from here. |

## Who Pays for the Lamps

Mrs. Gray is the returning CIA contact. Third Wave is a fictional international terrorist network, and is only ever described by what it does: front companies, bought officials, and money that has to be washed. Earl gets one dry line and the scene moves on.

### Mrs. Gray

She says little, and lets the player look: the folder card has **Carton seal**, **Invoice** and **Van photo** to press, in any order or not at all. The seal ties the three boxes together, the invoice has Qiao signing for what Third Wave paid, and the photo has him beside its van. The card after it says what that comes to, so **Next** and **Skip** lose nothing. Once she has gone, Earl and the farmhand are played straight. Nobody explains what the open door is for.

| Picture | Speaker | Line |
|---|---|---|
| reveal 1 | *Narrator* | Earl kept an evening free. At sundown a dark wagon rolled up the lane, and there was no sound but the gravel. |
| reveal 1 | Farmhand | Is that the buyer? |
| reveal 2 | Mrs. Gray | Mr. Mercer. You still leave the door open. |
| reveal 2 | Earl | Mrs. Gray. She used to come by every fall for one jar, and ask me who else was buying. I figured she was lonely. |
| portrait | Mrs. Gray | I’m with the CIA. He knew that. I’m telling you, so that nobody has to act surprised later. |
| reveal 3 | Mrs. Gray | Qiao Ren rents a warehouse. Somebody else pays for it. Don’t take my word. Look. |
| Carton seal: carton 2 | *Narrator* | Three green waves in a ring, stamped inside the lid. The same as on Marty’s box, and Nina’s, and Trent’s. |
| Invoice: evidence 1 | Mrs. Gray | Boxes, lamps, rent and the van. He signed for all of it, and Third Wave paid for all of it. He never had to turn a profit. |
| Van photo: evidence 2 | Mrs. Gray | Friday, ten past five in the morning. That’s him, that’s his clipboard, and that’s their name on the van. |
| reveal 3 | Mrs. Gray | None of it is his money. Third Wave is an international terrorist network. It washes cash through fronts like him, and your town was the laundry. |
| reveal 4 | Farmhand | So every half-price box... |
| reveal 4 | Mrs. Gray | Helped pay for something worse. Yes. |
| portrait | Nina | I signed for those boxes. |
| reveal 4 | Mrs. Gray | You also told these two about Fridays, Ms. Pike. That’s how we found the van. |
| reveal 4 | Earl | And here I’d been thinking the man was just bad at math. |
| reveal 4 | Mrs. Gray | The warehouse is my job. Yours is an order. Top grade, all of it, on time. Show me Black Spruce Hollow can hold its market. |
| prologue 3 | *Narrator* | She went out the way she came in. For a while nobody touched the coffee. |
| evidence 3 | Farmhand | She said you knew. About the CIA. |
| evidence 3 | Earl | I knew. I liked it better when she was lonely. I figured that made two of us. |
| evidence 3 | Farmhand | You want me to get the door? It’s cold out. |
| evidence 3 | Earl | I know it is. Leave it a minute. |

| When | Speaker | Line |
|---|---|---|
| In the field, until her order is filled | Earl | Her order’s in the Market, with The Plugs. 150 grams at 90% or better. I’ve done harder things for worse company. |

### Epilogue

Three pictures of its own, in `epilogue-cards.webp`: the wagon leaving under load, the warehouse at dawn with its lamps out, and a new order clipped over a full board. “That’s the first time I ever heard the engine” looks back to her first evening, when there was no sound but the gravel.

| Picture | Speaker | Line |
|---|---|---|
| reveal 2 | Mrs. Gray | It’s all there, and it’s all what the label says. You’d be surprised how rare that is in my work. |
| reveal 4 | Farmhand | And Qiao? |
| reveal 4 | Mrs. Gray | Talking, since noon. He kept very good notes. |
| reveal 4 | Mrs. Gray | His warehouse goes dark tonight. So do two offices that never read a thing they signed. The rest of Third Wave will take me longer. |
| epilogue 1 | *Narrator* | She left at sundown, with the wagon a good deal lower on its springs. |
| epilogue 1 | Earl | That’s the first time I ever heard the engine. |
| epilogue 2 | *Narrator* | Friday came up cold behind the rail yard. No van, no violet light. All of the lamps were out. |
| epilogue 3 | *Narrator* | The barn board filled up. Nobody in town has asked for a half-price box since, and somebody had clipped a new order over the last one. |
| epilogue 3 | Earl | A man with a form asked me once what I wanted, and I said a door I could open. Turns out I also wanted folks to come in through it. |
| epilogue 3 | Earl | All right, that’s enough of that. The trays don’t care who won, and there’s an order on the board. |
