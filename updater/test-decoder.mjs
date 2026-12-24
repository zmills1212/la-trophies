/* node updater/test-decoder.mjs — run after changing the slang list. */
import { decode } from '../public/js/decode.js';

const MEANS = {
  'free the homies from the can': 'Free my friends from jail',
  'its time to bounce out on they block you better not choke': 'It’s time to jump out and shoot up the enemy’s block you better not get scared when it’s time to shoot',
  'We slid on the opps, caught him lackin': 'We went and attacked the enemies, caught him off guard',
  'alright I’m finna bounce': 'Alright I’m about to leave',
  'got the sticc on me, no cap': 'Got the gun on me, no lie',
  'he a rat': 'He’s someone who tells the police',
  'what’s up cuz': 'What’s up, friend',
  'put money on his books': 'Put money in his jail account',
  'hop out the whip': 'Hop out of the car',
  'they block': 'Their block',
  'I’m a trophy': 'I’m a top dawg who earned respect where I’m from',
  'im a big trophy cuz': 'I’m a top dawg who earned respect where I’m from cuz',
  'you know I been a trophy': 'You know I been a top dawg who earned respect where I’m from',
  'we some trophies': 'We some top dawgs who earned respect in the hood',
  'he from the duece': 'He from the 62nd Street East Coast Crips',
  'they from 62nd': 'They from 62nd Street East Coast Crips',
  'pour the deuce': 'Drink two ounces of codeine syrup',
  'hit they blocc': 'Go shoot up the enemy’s block',
  'is u gon slide?': 'Is u going to go attack them?',
  'up da score': 'Kill another rival',
  'they tryin to score': 'They tryin to kill a rival',
  'known 2 tucc': 'Known to carry a gun',
  'he got caught out of bounds': 'He got caught in enemy territory',
  'we had the lo': 'We had the location',
  'we was hittin gates': 'We was running from the police',
  'dribble down on the opps': 'Walk up, gun ready to shoot, on the enemies',
  'you better move cordial': 'You better be cool and don’t act out of character',
  'hawk him down': 'Chase him down with a gun',
  'smack them': 'Shoot them',
  'never giving passes': 'Never letting a rival slide',
  'we took a field trip': 'We took a trip into enemy territory',
  'we doubled bacc': 'We went back around to attack again',
  'E’z up': 'Throw up an E for East Coast',
  'BoogieWorldK': 'BoogieWorldK',
  'I play the fifth': 'I stay quiet with the police',
  'Dorner st': 'The Dorner area in Moreno Valley',
  'Stincmeaners': 'Stincmeaners',
  'free the stinc team': 'Free Drakeo the Ruler’s rap group',
  'EBK': 'Everybody killer',
  'we creepin thru they block': 'We sneaking through the enemy’s block',
  'he a demon': 'He’s a shooter with no mercy',
  'hang out the moon roof': 'Hang out of the car’s roof, shooting',
  'he got stretched': 'He got killed',
  'free the PTVz': 'Free the PTV members',
  'like John Wall': 'Like John Wall',
  'pour a deuce': 'Drink two ounces of codeine syrup',
  'we boogied down on them': 'We walked up with a gun on them',
  'boogie down': 'Walk up on them with a gun',
  'PTV': 'Promote the violence',
  'its trophy szn': 'It’s time to show off the respect we’ve earned',
  'I’m a trophy from the set': 'I’m a top dawg in the gang, often for killing a rival',
  'he a trophy': 'He’s a top dawg who earned respect in the hood',
};
// Ordinary lines have to come back untouched.
const PLAIN = ['I can go to the store', 'Kick the can down the road', 'I choked on my food', 'He slid down the hill', 'Feel free to stop by', 'Stick to the plan', 'Four more years', 'Cuz I said so', 'Flip the light switch off', 'My cousin got a new case for his phone', 'She got the bag from the store', 'Stick up for yourself', 'Slow motion', 'Whip it up in the kitchen', 'We won a trophy last year', 'Put it in the trophy case', 'Boogie down on the dance floor', 'I’m six two and I hoop', 'Dribble the ball up the court', 'What’s the score of the game', 'Keep it on the low', 'Hit the gate button', 'I’m fighting my demons', 'Stretch before you run', 'Smack your lips', 'He was fifth in line', 'OK then', 'I’m trying to score a touchdown'];
let bad = 0;
const expect = (line, want) => { const got = decode(line).lines[0].plain; if (got !== want) { bad += 1; console.log(`${line}\n  wanted ${want}\n  got    ${got}`); } };
Object.entries(MEANS).forEach(([line, want]) => expect(line, want));
PLAIN.forEach((line) => { expect(line, line); if (decode(line).cards.length) { bad += 1; console.log(`${line}: shouldn’t have slang in it`); } });
console.log(bad ? `${bad} wrong` : `All ${Object.keys(MEANS).length + PLAIN.length} lines right`);
process.exitCode = bad ? 1 : 0;
