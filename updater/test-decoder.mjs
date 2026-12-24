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
  'he a trophy': 'He’s a top dawg who earned respect in the hood',
};
// Ordinary lines have to come back untouched.
const PLAIN = ['I can go to the store', 'Kick the can down the road', 'I choked on my food', 'He slid down the hill', 'Feel free to stop by', 'Stick to the plan', 'Four more years', 'Cuz I said so', 'Flip the light switch off', 'My cousin got a new case for his phone', 'She got the bag from the store', 'Stick up for yourself', 'Slow motion', 'Whip it up in the kitchen', 'We won a trophy last year', 'Put it in the trophy case'];
let bad = 0;
const expect = (line, want) => { const got = decode(line).lines[0].plain; if (got !== want) { bad += 1; console.log(`${line}\n  wanted ${want}\n  got    ${got}`); } };
Object.entries(MEANS).forEach(([line, want]) => expect(line, want));
PLAIN.forEach((line) => { expect(line, line); if (decode(line).cards.length) { bad += 1; console.log(`${line}: shouldn’t have slang in it`); } });
console.log(bad ? `${bad} wrong` : `All ${Object.keys(MEANS).length + PLAIN.length} lines right`);
process.exitCode = bad ? 1 : 0;
