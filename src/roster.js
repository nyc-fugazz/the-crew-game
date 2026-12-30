// The cast. Everything about a person lives here so real models drop in without touching level code.
// approved: false = stand-in only. Flip to true once James says that friend signed off on their character.
export const ROSTER = {
  wex: { name: 'Wex', color: '#7dff2a', dark: '#17380a', model: 'wex', approved: false, tagline: 'Gets der.', bio: 'Reflexes of a cat. Punctuality of a different cat.', voice: { pitch: .8, rate: 1.05 } },
  fratt: { name: 'Fratt', color: '#ff7a1a', dark: '#3d1a02', model: 'fratt', approved: false, tagline: 'Neither snow, nor rain, nor lawsuits.', bio: 'Has never once closed a gate behind him.', voice: { pitch: .7, rate: .95 } },
  ian: { name: 'Ian', color: '#17c3b2', dark: '#04332f', model: 'ian', approved: false, tagline: 'Objection. To everything.', bio: 'Technically your lawyer. Emotionally your problem.', voice: { pitch: 1, rate: 1.05 } },
  marco: { name: 'Marco', color: '#ff3b30', dark: '#3f0906', model: 'marco', approved: false, tagline: 'Yes, chef. No, zombie.', bio: 'Four stars. The fifth was eaten.', voice: { pitch: .85, rate: 1 } },
  minoli: { name: 'Minoli', color: '#2f7bff', dark: '#06193f', model: 'minoli', approved: false, tagline: 'Long on freedom.', bio: 'Reads the prospectus at the beach.', voice: { pitch: .95, rate: 1.1 } },
  romo: { name: 'Romo', color: '#a44bff', dark: '#22073d', model: 'romo', approved: false, tagline: 'He is good for it.', bio: 'He is not good for it.', voice: { pitch: .75, rate: .95 } },
  james: { name: 'James', color: '#ffc53d', dark: '#0b1a40', model: 'james', approved: false, tagline: 'Hold. The. Cheese.', bio: 'One man. One boundary.', voice: { pitch: .9, rate: 1 } },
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

export const LEVELS = [
  { id: 'wex', title: 'Get Der', place: 'Club Sardina, Barcelona', blurb: 'Things are being thrown at Wex. Nobody will say why. Tap when the ring closes.', ready: true, par: [0, 35000, 65000] },
  { id: 'fratt', title: 'The Mailman', place: 'New York, worst day of the year', blurb: 'Eight doorsteps. One blizzard. Several dogs with opinions.', ready: false },
  { id: 'ian', title: 'Order in the Court', place: 'Los Angeles, Dept. of Moisture', blurb: 'His own client opens with a pitcher of water. It escalates.', ready: false },
  { id: 'marco', title: 'Ghost Kitchen', place: 'A kitchen with no front door', blurb: 'Delivery only. The customers are coming anyway.', ready: false },
  { id: 'minoli', title: 'Red Scare', place: 'Times Square to Wall Street', blurb: 'They want to redistribute his car.', ready: false },
  { id: 'romo', title: 'The Tab', place: 'A club that itemizes', blurb: 'The bill is $50,000. The back door is 200 feet away.', ready: false },
  { id: 'james', title: 'Hold the Cheese', place: 'The Creamery', blurb: 'It was watching the whole time.', ready: false },
];
