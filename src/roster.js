// The cast. Everything about a person lives here so real models drop in without touching level code.
// approved: true = that friend signed off on their character (James confirmed all 8 on 2026-12-30).
export const ROSTER = {
  wex: { name: 'Wex', color: '#7dff2a', dark: '#17380a', model: 'wex', approved: true, tagline: 'Gets der.', bio: 'Reflexes of a cat. Punctuality of a different cat.', voice: { pitch: .8, rate: 1.05 } },
  fratt: { name: 'Fratt', color: '#ff7a1a', dark: '#3d1a02', model: 'fratt', approved: true, tagline: 'Neither snow, nor rain, nor lawsuits.', bio: 'Has never once closed a gate behind him.', voice: { pitch: .7, rate: .95 } },
  ian: { name: 'Ian', color: '#17c3b2', dark: '#04332f', model: 'ian', approved: true, tagline: 'Objection. To everything.', bio: 'Technically your lawyer. Emotionally your problem.', voice: { pitch: 1, rate: 1.05 } },
  mick: { name: 'Mick', color: '#ffe31a', dark: '#4a3d00', model: 'mick', approved: true, tagline: 'It is technically a boat.', bio: 'Has a hammer. Has a plank. Has no plan.', voice: { pitch: .82, rate: 1 } },
  marco: { name: 'Marco', color: '#ff3b30', dark: '#3f0906', model: 'marco', approved: true, tagline: 'Yes, chef. No, zombie.', bio: 'Four stars. The fifth was eaten.', voice: { pitch: .85, rate: 1 } },
  minoli: { name: 'Minoli', color: '#2f7bff', dark: '#06193f', model: 'minoli', approved: true, tagline: 'Long on freedom.', bio: 'Reads the prospectus at the beach.', voice: { pitch: .95, rate: 1.1 } },
  romo: { name: 'Romo', color: '#a44bff', dark: '#22073d', model: 'romo', approved: true, tagline: 'He is good for it.', bio: 'He is not good for it.', voice: { pitch: .75, rate: .95 } },
  james: { name: 'James', color: '#ffc53d', dark: '#0b1a40', model: 'james', approved: true, tagline: 'Hold. The. Cheese.', bio: 'One man. One boundary.', voice: { pitch: .9, rate: 1 } },
};

// Placeholder lines. When voice memos arrive, add files as public/voice/<who>/<key>-1.mp3 and list the count in `clips`.
export const LINES = {
  wex: {
    clips: {},
    perfect: [['Get der.', 'Got der.', 'Der it is.'], ['GET DER!', 'GET DER!', 'GET! DER!'], ['GET DERRRR!', '¡GET DER, TÍO!', 'WHO GOT DER? I GOT DER!'], ['GET! DER! NOW!', 'DER HAS BEEN GOTTEN!', 'I LIVE DER!'], ['GEEEET DERRRRRR!', 'DER IS NO ESCAPE!', 'I AM DER!']],
    good: ['Ehh, der-ish.', 'Near der.', 'Der-adjacent.', 'Mostly der.'],
    miss: ['Ow. My der.', 'I was NOT der.', 'Who throws that?!', 'That was load-bearing hair.', 'I felt that in Spanish.'],
    free: ['Gracias!', 'Oh, for me?', 'This is why I travel.'],
    freeHit: ['THAT WAS FREE!', 'Why did I punch a gift?!', 'I have ruined it.'],
    win: ['Get der. Been der. Der is mine.'],
    lose: ['Tell them... I was almost... der.'],
  },
};

Object.assign(LINES, {
  mick: {
    clips: {},
    perfect: ['I AM a boat guy!', 'Structurally perfect!', 'Lloyd\'s of London, eat it!', 'That is LOAD BEARING now!', 'Engineering, baby!'],
    fix: ['That\'ll hold. Probably.', 'Good enough for the river.', 'Do not look at that one.', 'Righty tighty.'],
    drum: ['That was my favorite drum!', 'We did not need that one.', 'He is free now.', 'Come back, Pickles!'],
    plank: ['The plank! There is only ONE!', 'That was the whole boat!', 'I can see fish.'],
    log: ['WHO PUT A TREE HERE?', 'Log. Log! LOG!', 'Nature is attacking me.'],
    lemon: ['MY EYES!!!', 'WHY IS IT ALWAYS THE EYES!', 'IT BURNS SO FAST!', 'I CAN SEE TIME!'],
    fall: ['Is that... a waterfall?', 'Nobody told me it had a down.'],
    plunge: ['NOT A BOOOAT!', 'I REGRET EVERYTHING!', 'TELL THE DEAN I\'M SORRY!'],
    win: ['Nailed it.', 'And THAT is a boat.', 'Same time tomorrow?'],
    lose: ['I think... we are mostly river now.', 'She was a good plank.'],
  },
  cox: {
    clips: {},
    hello: ['Gentlemen! Look! A poor person\'s yacht!'],
    taunt: ['Is that a pickle barrel?', 'My father owns this river!', 'Do you have a permit, or parents?', 'We row for fun AND for college credit!', 'Stroke! Stroke! Mock him! Stroke!', 'I shall be telling the regatta about this!'],
    ow: ['Not the blazers!', 'My father will hear about this!', 'Thaddeus! We have lost Thaddeus!'],
    win: ['Ha! Enjoy your puddle!', 'Another win for inherited wealth!'],
    end: ['Father? Come get me.'],
  },
});

Object.assign(LINES, {
  fratt: {
    clips: {},
    sent: ['Mail\'s here! Legally!', 'Sign nothing. I was never here.', 'Special delivery. Everyone\'s special.', 'That one was ticking. Kidding.', 'Shorts in February, baby!', 'You\'re welcome, Brenda.'],
    dog: ['NOT THE CALVES!', 'My GOOD shorts!', 'He smells the biscuits!', 'Why is he wearing a SWEATER?!'],
    pal: ['I have a dog now. This is my dog.', 'He CHOSE me. You all saw it.'],
    dog2: ['Who\'s a good felony?', 'Yes. Yes you are.', 'One more friend. Zero more biscuits.'],
    shove: ['Return to SENDER!', 'That is a FEDERAL OFFENSE!', 'Tampering! TAMPERING!', 'Neither snow, nor YOU!'],
    robbed: ['That was somebody\'s garlic bread!', 'I had ONE job. Eight times.'],
    box: ['I\'ve been... delivered.', 'Free shipping, my ass!', 'Ow! That one had a brick in it!'],
    boss: ['SIGNATURE! REQUIRED!'], ice: ['Whoa whoa whoa whoa.', 'I meant to do that!', 'Black ice! White ice! ALL ICE!'], late: ['Gary! GARY! WAIT!', 'Do NOT leave me with the dogs!'],
    huge: ['Biggest package I\'ve ever handled.'],
    win: ['Neither snow. Nor rain. Nor Kevin.', 'It was ONE plank. In THAT box.'], lose: ['Tell the post office... I want... hazard pay.', 'Leave me on... a dry... porch.'],
  },
  pirate: { clips: {}, grab: ['Finders keepers!', 'It says Current Resident! I\'m current!', 'Yoink!', 'I\'m also a neighbor! Technically!'] },
  driver: { clips: {}, taunt: ['Same day, loser!', 'I haven\'t peed since Tuesday!', 'Left it with a neighbor!', 'Rate me five stars!'] },
  boss4: { clips: {}, hello: ['Nobody delivers on my block but me!'], taunt: ['You\'ve been outsourced!', 'Your route is MY route!', 'I know where everyone lives!'], ow: ['My quarterly targets!', 'I want to speak to MY manager!'] },
});
Object.assign(LINES.mick, { plank: ['MY PLANK! It\'s HERE!'] });

Object.assign(LINES, {
  ian: {
    clips: {},
    soaked: ['That was my own client.', 'I am going to bill him for that.', 'I should have done tax law.'],
    argue: ['And ANOTHER thing!', 'If it please the court!', 'My client is only MOSTLY guilty!', 'As you can see, I am damp!', 'Ladies and gentlemen of the jury!', 'Exhibit B: my shoes!'],
    object: ['OBJECTION! Moist!', 'OBJECTION! Hearsay! And splashy!', 'OBJECTION! Leading the wetness!', 'OBJECTION! That\'s tap!', 'OBJECTION! Badgering! Hydrating!'],
    hit: ['This suit was DRY CLEAN ONLY!', 'Let the record show: OW!', 'It\'s in my briefs!', 'I\'m going to need a recess!', 'It has ICE in it!'],
    bump: ['Who FILED that there?!', 'Ow! Precedent!', 'That was the vending machine!'], shark: ['OPPOSING COUNSEL!', 'He BIT my briefcase!'],
    win1: ['NO FURTHER QUESTIONS!'], swim: ['I would like to approach the EXIT!', 'Motion to SWIM!'],
    win: ['I rest my case. And my arms.', 'I would like to thank gravity.'], lose: ['Your honor... I... glub.', 'Tell the bar... I passed... out.'],
  },
  judge: { clips: {}, order: ['Order! Order in the court!', 'Counsel, you are dripping.'], swim: ['This court is adjourned! Swim!'] },
  client: { clips: {}, taunt: ['You looked thirsty!', 'I\'m helping!', 'It\'s a strategy!'], hose: ['I found a hose!'], ow: ['Hey! You\'re MY lawyer!', 'I want a different lawyer!'] },
  pros: { clips: {}, taunt: ['No further water!', 'The state rests! On you!', 'Exhibit SPLASH!'] },
  juror: { clips: {}, taunt: ['Civic duty!', 'I took the day off for this!', 'They give us free pitchers!'], verdict: ['We find him: NOT GUILTY! AND NOT DRY!'] },
  shark: { clips: {}, taunt: ['OPPOSING COUNSEL!', 'MOTION TO BITE!'] },
});

Object.assign(LINES, {
  marco: {
    clips: {},
    open: ['Kitchen\'s open. Unfortunately.', 'I am NOT comping this table.'], closed: ['KITCHEN\'S CLOSED!', 'Nobody eats the CHEF!'],
    chop: ['Behind! Sharp! Behind!', 'That\'s a chiffonade!', 'Send it back!', 'Corner!', 'Hands! I need HANDS! Not those!', 'You\'re done! Well done!'],
    fryer: ['Golden brown!', 'Extra crispy!'], stove: ['Flambé for the table!', 'FIRE on six!'], bell: ['ORDER UP, you corpses!', 'Table for everyone!'],
    bite: ['I am not on the MENU!', 'That was my good arm!', 'He didn\'t even season me!', 'One star! ONE!'], slam: ['That\'s coming out of your tip!', 'My kitchen! My spine!'],
    dunk: ['Inspect THAT!', 'You\'ve been SERVED!', 'Order up! It\'s YOU!'], alley: ['We\'re doing TAKEOUT!', 'I left the stove ON!'],
    win: ['Yes, chef. No, zombie.', 'Tell them we\'re out of brains.'], lose: ['Tell them... I was... organic.', 'I taste... amazing.'],
  },
  diner: { clips: {}, groan: ['BRAAAINS', 'REFILLLL', 'CHEEECK PLEASE', 'IS THIS GLUTEN FREEEE'], review: ['One star. Food fought back.', 'Would die there again.'] },
  courier: { clips: {}, groan: ['I\'M OUTSIIIDE', 'WHAT\'S THE CODE', 'FIVE STARS PLEEEASE'] },
  cook: { clips: {}, groan: ['YESSS CHEFFF', 'BEHIIIND', 'I QUIT IN MARCHHH'] },
  zombie: { clips: {} },
  inspector: { clips: {}, enter: ['SURPRISE INSPECTION.', 'I smell a violation.'], charge: ['VIOLATION!', 'NO HAIRNET!', 'SIGN HERE!'], fried: ['MINOR VIOLATION', 'NEEDS SALT'] },
});
LINES.minoli = { clips: {}, ...(LINES.minoli || {}), pickup: ['You smell like dead people. Get in.', 'Is that oil? On MY seats?'] };

Object.assign(LINES.minoli, {
  go: ['Seatbelt. Or don\'t. I\'m not a cop.', 'Hold on to your apron.'], short: ['I know a SHORTCUT!', 'Trust me. I have a guy.'],
  boost: ['MOVE IT!', 'I\'m DRIVING here!', 'See ya!'], ram: ['Capitalism, baby!', 'That\'s MY lane!', 'Trickle down THIS!', 'Tell Moscow I said hi!'],
  paper: ['I can\'t see! And I disagree!', 'Not reading that!', 'Who still PRINTS?!'], bodega: ['Bacon egg and cheese! TO GO!', 'Hi kitty! Sorry kitty!', 'Put it on my TAB!'], jump: ['HOLD ON!', 'FREE MARKEEEET!'],
  taxi: ['Off duty MY ASS!', 'That cab came out of nowhere!'], wall: ['It was like that when I got here!', 'My PAINT!'], bomb: ['They\'re bombing us with LITERATURE!', 'Ow! Paper cut!'],
  win1: ['CLASS DISMISSED!'], win: ['MARKET\'S OPEN, COMRADES!', 'DING DING, LOSERS!'], lose: ['Tell my mechanic... I loved him.', 'At least... it\'s... a lease.'],
});
LINES.minoli.ramHurt = ['Watch the PAINT!'];
Object.assign(LINES.marco, { ramp: ['Is that a RAMP? No. NO.'], ride: ['I\'m gonna be sick', 'Red light. RED LIGHT', 'I left the stove on', 'My knees!', 'Is this legal?'], market: ['I\'d like to sell... my seat.', 'Can we walk home?'] });
Object.assign(LINES, {
  agent: { clips: {}, taunt: ['SHARE THE ROAD, COMRADE!', 'YOUR CAR IS OUR CAR!', 'TAKE A PAMPHLET!', 'WE HAVE SNACKS! FOR EVERYONE!'] },
  general: { clips: {}, hello: ['CITIZEN! PULL OVER AND SHARE!'], boss: ['THE PEOPLE DEMAND YOUR CONVERTIBLE!'], ow: ['MY DEPOSIT!', 'THAT WAS A RENTAL!'] },
});

Object.assign(LINES, {
  romo: {
    clips: {},
    open: ['Fifty THOUSAND? I had ONE drink!', 'I\'m good for it. Tomorrow. Emotionally.'], hide: ['I\'m a plant.', 'Nobody here but us coats.', 'I live here now.'],
    distract: ['Ladies! That man loves WEDDINGS!', 'He\'d LOVE to be on your podcast!'], crown: ['I was BORN for this.', 'Do these feathers make me look broke?'], kick: ['Five six seven EIGHT!', 'I can feel my HAMSTRINGS!', 'Is this cardio?!'], shoe: ['THAT WAS MY GOOD SHOE!'],
    loot: ['Mine!', 'Come to papa.', 'Still warm.'],
    plant: ['Their treat.', 'I moved some money around.', 'Venmo me. Never mind.'], caught: ['I was looking for the bathroom!', 'Do you know who I OWE?', 'I can explain! In installments!', 'Put it on the... yeah. You did.'],
    james: ['It\'s fine. I put it on JAMES.'], win: ['He\'s good for it.', 'Anyway. Who\'s hungry?'], lose: ['Card... declined...', 'Tell my accountant... nothing.'],
  },
  star: { clips: {}, roast: ['Romo! You tipped me in ARCADE TOKENS!', 'Romo, honey, your card cried.', 'Run, sweetie. In those shoes? Good luck.'], heist: ['We\'re robbing the place. Kick HIGHER.', 'Eyes front, Romo. The safe is moving.'], bar: ['I pass the bar in June. YOU never pass one.', 'Objection. You still owe me for February.'], loot: ['We robbed them. You\'re welcome.', 'Forty grand and a fondue set!'] },
  bouncer: { clips: {}, caught: ['THAT\'S A FEE.', 'SIR. THE BILL.', 'I SAW THAT. SO DID ACCOUNTING.'] },
  manager: { clips: {}, caught: ['ADD IT TO THE TAB!', 'THAT\'LL BE EXTRA!'], dance: ['WHO IS THE TALL ONE?', 'THAT ONE HAS A BEARD!'], who: ['WHO IS PAYING FOR ALL THIS?!'] },
  party: { clips: {}, go: ['WOOOO! HE\'S SO TALL! PHOTO!', 'SHE\'S GETTING MARRIED! DANCE!'] },
  pod: { clips: {}, go: ['So the podcast is about my JOURNEY.', 'Quick question. Eleven parts.'] },
  patron: { clips: {}, what: ['Is this MINE?', 'I had a WATER!', 'Who ordered OXYGEN?'] },
});
LINES.james = { clips: {}, ...(LINES.james || {}), bill: ['Fifty THOUSAND DOLLARS?!', 'What is ARTISANAL ICE?!'] };

Object.assign(LINES.james, {
  no: ['No.', 'I said NO cheese.', 'Absolutely not.'], in: ['HOLD the CHEESE!', 'Boundaries!', 'I ordered it WITHOUT!'], no2: ['I SAID NO!', 'It\'s a TEXTURE thing!', 'Not even a LITTLE!', 'I\'m not allergic! I just HATE it!', 'Stop asking!'],
  cheesed: ['It\'s in my MOUTH!', 'I can TASTE it!', 'It\'s WARM! Why is it WARM?!', 'That was in my EYE!'], call: ['HOLD. THE. CHEESE!'], taste: ['Okay. That\'s... really good.', '...Is that SMOKED?'], secret: ['Tell. No one.'], lose: ['It tastes... like... a party platter.', 'Tell the waiter... I said... no cheese.'],
});
const CREW = {
  wex: { here: ['SOMEBODY SAY DER?!'], in: ['GET DER!', 'I\'m DER!'], no2: ['GRATED! DER!', 'WHO WANTS DER?'], cheesed: ['Not the HAIR!', 'I got der. It got ME.'], call: ['GET DER!'], what: ['What?!'] },
  fratt: { here: ['I have a PACKAGE for a CHEESE!'], in: ['SIGN HERE!', 'Special DELIVERY!'], no2: ['Return to sender!', 'Undeliverable!'], cheesed: ['It\'s in my SHORTS!', 'That\'s a FEDERAL cheese!'], call: ['SIGNATURE REQUIRED!'] },
  ian: { here: ['OBJECTION! To DAIRY!'], in: ['Motion to DRENCH!', 'OVERRULED!'], no2: ['Sustained!', 'Inadmissible!'], cheesed: ['I\'m billing you for this suit!', 'Let the record show: gross!'], call: ['I REST MY CASE!'] },
  mick: { here: ['I brought DRUMS! And no PLAN!'], in: ['ROLL OUT the barrels!', 'Structurally RUDE!'], no2: ['Hammered!', 'That\'s load-bearing cheese!'], cheesed: ['It\'s in the EYES again!', 'Why is it ALWAYS the eyes!'], call: ['NOT A BOAT!'] },
  marco: { here: ['WHO let cheese in MY kitchen?!'], in: ['FLAMBÉ!', 'BEHIND! HOT!'], no2: ['Eighty-six the gouda!', 'Send it BACK!'], cheesed: ['That\'s not even IMPORTED!', 'Unseasoned!'], call: ['ORDER UP!'] },
  minoli: { here: ['Get in. We\'re going cheese hunting.'], in: ['MOVE IT!', 'Short THIS!'], no2: ['Sell! SELL!', 'Bear market, baby!'], cheesed: ['On the LEATHER?!', 'That\'s coming out of dividends!'], call: ['MARKET\'S CLOSED!'] },
  romo: { here: ['I brought your BILL, James.'], in: ['Who\'s PAYING for this?', 'It\'s on THEM!'], no2: ['Put it on the tab!', 'Declined!'], cheesed: ['I am NOT paying for that!', 'My good SHIRT!'], call: ['CHECK PLEASE!'], tab: ['So... are we good on the tab?'] },
}; for (const k in CREW) Object.assign(LINES[k], CREW[k]);
Object.assign(LINES, {
  bigcheese: { clips: {}, offer: ['EAT ONE SLICE, AND THE TAB IS FORGIVEN.'], boss: ['I WATCHED YOU. IN EVERY LEVEL.', 'YOU WILL TRY ONE BITE.'], roll: ['HERE COMES THE AIRPLANE!', 'I AM ON A ROLL!', 'OPEN WIDE!'], spit: ['FREE SAMPLES!', 'IT PAIRS WITH FEAR!'], tired: ['I need to breathe...', 'I am room temperature...'], bill: ['FIFTY THOUSAND DOLLARS?!'], mad: ['NOW I\'M SHARP!', 'YOU HAVE MADE ME BITTER!'], down: ['I... AM... CRUMBLING!'], forgiven: ['...forgiven.'] },
  server: { clips: {}, try: ['TRY THE GOUDA!', 'JUST ONE BITE!', 'IT\'S AGED! LIKE ME!', 'YOU CAN\'T EVEN TASTE IT!'], fine: ['MORE FOR ME!', 'I went to SCHOOL for this!', 'You\'re missing OUT!'] },
});

/** Words each level uses on the pause, fail and results screens. */
export const WORDS = {
  wex: { pause: 'The beach ball is frozen in midair. It can wait.', fail: 'Did not<br>get der', win: 'Got der', missed: ' You missed something watching you.', loading: ['Inflating the boss', 'Asking the crowd to be cool', 'Rinsing the paella pan', 'Paying the DJ (no we are not)'] },
  fratt: { pause: 'The snow has stopped in midair. The dogs have not blinked.', fail: 'Not<br>delivered', win: 'Special<br>delivery', missed: ' Something yellow was watching from the sidewalk.', loading: ['Salting the stoops', 'Briefing the dogs', 'Losing one package on purpose', 'Ironing the shorts'] },
  ian: { pause: 'Court is in recess. The water is still in the air.', fail: 'Held in<br>contempt', win: 'Case<br>dismissed', missed: ' Something cheesy sat behind the witness stand.', loading: ['Filling the pitchers', 'Swearing in the jury (they swear a lot)', 'Pressing the suit. Pointlessly', 'Teaching the shark about torts'] },
  james: { pause: 'The cheese is sweating. So are you.', fail: 'You<br>tried it', win: 'Cheese:<br>held', missed: ' Something cheesy was hiding by the vat.', loading: ['Waking the gouda', 'Rounding up all eight of you', 'Asking for it without cheese', 'It came with cheese'] },
  romo: { pause: 'Pausing is $40 a minute.', fail: 'Card<br>declined', win: 'Check<br>please', missed: ' Something cheesy sat by the end of the bar.', loading: ['Chilling the artisanal ice', 'Gluing on sequins', 'Adding a service charge', 'Adding a service charge to the service charge'] },
  minoli: { pause: 'Double parked. It\'s fine. It\'s New York.', fail: 'Towed', win: 'Market<br>open', missed: ' Something cheesy was on the shoulder of the FDR.', loading: ['Warming up the engine', 'Printing 40,000 pamphlets', 'Feeding the bodega cat', 'Finding parking (lol)'] },
  marco: { pause: 'The kitchen holds its breath. So do they. They don\'t need it.', fail: 'You\'re the<br>special', win: 'Service<br>survived', missed: ' Something cheesy aged behind the fridge.', loading: ['Sharpening the knife', 'Preheating the fryer', 'Unplugging the printer. It is still printing', 'Seating the undead'] },
  mick: { pause: 'The river has agreed to wait. The plank has not.', fail: 'Mostly<br>sank', win: 'Mostly<br>floated', missed: ' Something cheesy paddled past you.', loading: ['Emptying the pickle drums', 'Locating the plank', 'Asking the rowing team to leave', 'Squeezing a test lemon'] },
};

export const LEVELS = [
  { id: 'wex', title: 'Get Der', place: 'Club Sardina, Barcelona', blurb: 'Things are being thrown at Wex. Nobody will say why. Tap when the ring closes.', ready: true, par: [0, 35000, 65000] },
  { id: 'fratt', title: 'Neither Snow Nor Rain', place: 'New York, worst day of the year', blurb: 'Eight doorsteps. One blizzard. Several dogs with opinions.', ready: true, par: [0, 18000, 34000] },
  { id: 'ian', title: 'Order in the Court', place: 'Los Angeles, Dept. of Moisture', blurb: 'His own client opens with a pitcher of water. It escalates.', ready: true, par: [0, 22000, 42000] },
  { id: 'mick', title: 'Sink or Swim', place: 'A river. Technically a class', blurb: 'Six pickle drums, one plank, one hammer. Keep it floating until it is a waterfall\'s problem.', ready: true, par: [0, 28000, 50000] },
  { id: 'marco', title: 'Ghost Kitchen', place: 'A kitchen with no front door', blurb: 'Delivery only. The customers are coming anyway.', ready: true, par: [0, 22000, 38000] },
  { id: 'minoli', title: 'Red Scare', place: 'Times Square to Wall Street', blurb: 'They want to redistribute his car.', ready: true, par: [0, 21000, 38000] },
  { id: 'romo', title: 'The Tab', place: 'A club that itemizes', blurb: 'The bill is $50,000. The back door is 200 feet away.', ready: true, par: [0, 22000, 38000] },
  { id: 'james', title: 'Hold the Cheese', place: 'The Creamery', blurb: 'One man said no. The cheese took it personally. Bring everyone.', ready: true, par: [0, 50000, 85000] },
];
