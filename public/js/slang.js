/* The slang dictionary. Each entry is [topic, what it means, { pattern: plain words }, options].
   Patterns:  a|b  either word      word?  optional      _  any one word ($1, $2 in the plain words; $0 is the phrase as typed)
              (a|b) at either end   that word must be there, but isn't part of the phrase
              !(a|b) at either end  that word must not be there
              ^  start of the line      name-k  a name with a capital K on the end, like BoogieWorldK
   Options:   when: 'danger'  only when the lines around it are about guns, attacks or enemies
              alt             another thing it can mean
              means           what to show as the meaning, when the plain words don't explain it
   Spelling is loose (sticc = stick, sliding = slidin, ops = opps): see word() in decode.js.
   Much of it is figures of speech, often from sports: dribble, then shoot, then score.
   Only add what you're sure of. A missing word is better than a wrong one. */
export const TOPICS = { jail: 'Jail and police', attack: 'Attacks', guns: 'Guns', enemy: 'Enemies', crew: 'Friends and crew', money: 'Money and robbery', drugs: 'Drugs', cars: 'Cars', style: 'Style', talk: 'Everyday talk' };
export const DANGER = ['attack', 'guns', 'enemy'];

export const SLANG = [
  /* ---------- jail and police ---------- */
  ['jail', '“The can” is jail or prison.', { 'out the can': 'out of jail', '(in|from|outta|to|inside|of) the can': 'jail' }],
  ['jail', '“The pen” is prison, short for penitentiary.', { 'out the pen': 'out of prison', '(in|from|outta|to|inside|of) the pen': 'prison' }],
  ['jail', '“Free” before someone’s name means let them out of jail.', { 'free (the|my|all|bro|lil|big|cuz|them|our|unc|gang)': 'free', '^ free !(lunch|food|stuff|money|throw|world|at|and|to|from|like|as|on|of|game|will|time|if|for|night|day)': 'free' }, { means: 'let out of jail' }],
  ['talk', 'Fighting is easy to find with them.', { 'free smoke': 'a fight for anyone who wants one' }],
  ['jail', 'Behind bars.', { 'locked up': 'in jail', 'behind the wall': 'in prison', 'behind them walls': 'in prison', 'in a cage': 'in jail' }],
  ['jail', 'The county jail, where people wait for trial.', { '(in|from|to) the county': 'the county jail', 'county jail': 'the county jail', 'county blues': 'a jail uniform' }],
  ['jail', 'In prison somewhere far from home.', { 'upstate': 'in prison' }],
  ['jail', 'Solitary: locked alone in a cell as punishment.', { '(in) the hole': 'solitary' }],
  ['jail', 'The outdoor area of a prison.', { 'on the yard': 'in the prison yard' }],
  ['jail', 'The account a prisoner buys food and supplies from.', { 'on his books': 'in his jail account', 'on my books': 'in my jail account', 'on bro books': 'in my friend’s jail account' }],
  ['jail', 'Money paid to get out of jail until trial.', { 'bail|bond out': 'pay to get out of jail', 'bailed|bonded out': 'paid to get out of jail', 'bailed|bonded _ out': 'paid to get $1 out of jail' }],
  ['jail', 'Say nothing to the police. It comes from the Fifth Amendment, the right to stay silent.', { 'play|plead|take the fifth|5th': 'stay quiet with the police', 'playin|pleadin|takin the fifth|5th': 'staying quiet with the police', 'pled|pleaded|took|played the fifth|5th': 'stayed quiet with the police' }],
  ['jail', 'Charged with a crime.', { 'caught a case': 'got charged with a crime', 'catch a case': 'get charged with a crime', 'fightin a|that|my|the case': 'fighting criminal charges in court', 'fight a|that|my|the case': 'fight criminal charges in court', 'beat the|that|my case': 'got the charges dropped' }],
  ['jail', 'Hiding from the police.', { 'on the run': 'hiding from the police' }],
  ['jail', 'Running from the police, over gates and fences.', { 'hittin gates|fences': 'running from the police', 'hit|hop gates|fences': 'run from the police', 'hop|hopped a|the|them gate|gates|fence|fences': 'run from the police', 'hoppin gates|fences': 'running from the police' }],
  ['jail', 'Out of jail but still watched by the court, on probation or parole.', { 'on papers|paper': 'on probation or parole' }],
  ['jail', 'Home from prison.', { 'touched down': 'got home from jail', 'first day out': 'first day out of jail', 'fresh out': 'just out of jail' }, { alt: '“Touched down” can also just mean landed somewhere' }],
  ['jail', 'A law used to charge a whole crew at once.', { 'rico': 'a case against the whole crew' }],
  ['jail', 'Federal police, like the FBI.', { 'the feds': 'federal police', 'feds': 'federal police' }],
  ['jail', 'The police.', { '(fuck|from|call|called|callin|hear|see) 12|twelve': 'the police', 'jakes': 'police' }],
  ['jail', 'A police helicopter.', { 'ghetto bird': 'police helicopter' }],
  ['jail', 'Searched by police, or raided at home.', { 'got raided': 'had the police break in and search', 'kick in my door|doe': 'raid my home', 'kicked in my door|doe': 'raided my home' }],

  /* ---------- attacks ---------- */
  ['attack', 'Jump out of a car fast to attack someone.', { 'bounce|hop|jump out on': 'jump out and shoot up', 'bounced|hopped|jumped out on': 'jumped out and shot at', 'bouncin|hoppin|jumpin out on': 'jumping out and shooting at', 'bounce|hop|jump out !(the|my|your|his|bed|of)': 'jump out ready to attack', 'bounced|hopped out !(the|my|your|his|bed|of)': 'jumped out ready to attack', 'bouncin|hoppin out !(the|my|your|his|bed|of)': 'jumping out ready to attack' }],
  ['talk', 'Leave.', { 'bounce !(on|back|it|house|that|the)': 'leave', 'bounced !(on|back|it|off)': 'left' }, { alt: 'jump out of a car to attack, when it’s “bounce out”' }],
  ['attack', 'Drive to the enemy’s area to attack them.', { 'slide|slidin on': 'go attack', 'slid on': 'went and attacked', 'slide|slidin for': 'go get revenge for', 'slid for': 'got revenge for', '(gang|gon) slide': 'go attack them' }, { alt: 'just drive over' }],
  ['attack', 'Drive to the enemy’s area to attack them.', { 'slide': 'go attack them', 'slid': 'went and attacked them', 'slidin': 'going to attack them' }, { when: 'danger', alt: 'just drive over' }],
  ['talk', 'Come over.', { 'slide through': 'come over', 'slide|slidin over': 'come over', 'slid over': 'came over', 'slide !(_)': 'come over' }, { alt: 'go attack someone' }],
  ['attack', 'Drive around the enemy’s street, often more than once, looking for someone to attack.', { 'spin|spinnin the|they|that|his|your block': 'drive through the enemy’s street to attack', 'spun the|they|that|his|your block': 'drove through the enemy’s street to attack', 'spin|spinnin back|again': 'go back around to attack again', 'spun back': 'went back around to attack again', 'slide|spin|spinnin on them': 'go attack them', 'spin a block': 'drive through a street to attack' }],
  ['cars', 'Drive around the block.', { 'bend|bendin the block|corner': 'drive around the block' }],
  ['attack', 'Walk right up to someone to attack them.', { 'walk|walkin him|them|you|opps|his down !(the|to|here|there|from)': 'walk right up on them and attack', 'walked him|them|you|opps|his down !(the|to|here|there|from)': 'walked right up on them and attacked', 'run|runnin him|them|you|opps down': 'chase them down', 'ran him|them|you|opps down': 'chased them down', 'walk|walkin down on': 'walk right up on' }],
  ['attack', 'Come at someone aggressively.', { 'run|runnin up on': 'rush at', 'ran up on': 'rushed at' }],
  ['attack', 'Drive up on someone to attack them.', { 'pull|pullin up on': 'drive up on', 'pulled up on': 'drove up on' }, { when: 'danger', alt: 'just visit' }],
  ['attack', 'Walk up on someone with a gun.', { 'boogie|boogiein|boogyin down on': 'walk up with a gun on', 'boogied down on': 'walked up with a gun on', 'boogie|boogiein|boogyin down !(bronx|productions)': 'walk up on them with a gun', 'boogied down': 'walked up on them with a gun' }, { alt: 'dance' }],
  ['attack', 'Walk up on someone with a gun, ready to shoot. A basketball figure of speech: you dribble up, then you shoot.', { 'dribble|dribblin up|down on': 'walk up, gun ready to shoot, on', 'dribbled up|down on': 'walked up, gun ready to shoot, on', 'dribble|dribblin up|down': 'walk up on them with a gun, ready to shoot', 'dribbled up|down': 'walked up on them with a gun, ready to shoot', 'keep your|my|a|the dribble': 'stay ready to walk up and shoot' }, { alt: 'dribbling a real basketball' }],
  ['attack', 'Walk up on someone with a gun, ready to shoot.', { 'dribble !(the|a)': 'walk up ready to shoot', 'dribblin !(the|a)': 'walking up ready to shoot' }, { when: 'danger' }],
  ['attack', 'Kill a rival gang member. A figure of speech from sports, like putting points on the board.', { 'up|uppin|run|runnin up? the score': 'kill another rival', 'upped the score': 'killed another rival', '(tryin|willin|ready|finna|gon|gonna|goin|tryna|here) to? score !(a|some|points|in|tickets|goals|touchdowns)': 'to kill a rival', 'score|scorin on them|opps': 'kill rivals', 'scored on them|opps': 'killed rivals' }, { alt: 'score points in a real game' }],
  ['attack', 'Kill a rival gang member.', { 'score': 'kill a rival', 'scored': 'killed a rival', 'scorin': 'killing rivals' }, { when: 'danger', alt: 'score points in a real game' }],
  ['attack', 'Shoot or kill someone.', { 'spank|smack him|them|opps': 'shoot them', 'spanked|smacked him|them|opps': 'shot them', '(get|got|gettin) spanked|smacked': 'shot' }, { alt: 'just hit someone' }],
  ['attack', 'Shoot or kill someone.', { 'spank': 'shoot', 'spanked': 'shot', 'spankin': 'shooting', 'smack': 'shoot', 'smacked': 'shot', 'smackin': 'shooting' }, { when: 'danger', alt: 'just hit someone' }],
  ['attack', 'Always putting pressure on a rival who comes into their territory, and never letting it slide.', { 'never|not|ain’t givin|give no|out? passes': 'never letting a rival slide', 'don’t give no|out? passes': 'never let a rival slide', 'no passes': 'no rival gets let off', 'give|gave him|them a pass': 'let them off the hook' }],
  ['attack', 'A trip into enemy territory.', { 'field trip': 'trip into enemy territory', 'field trips': 'trips into enemy territory' }, { alt: 'a school trip' }],
  ['attack', 'Go back around to attack again.', { 'double|doublin back': 'go back around to attack again', 'doubled back': 'went back around to attack again' }, { alt: 'just turn around' }],
  ['attack', 'Chase someone down with a gun.', { 'hawk _ down': 'chase $1 down with a gun', 'hawkin _ down': 'chasing $1 down with a gun', 'hawked _ down': 'chased $1 down with a gun', 'hawkdown|hawkdowns': 'chasing someone down with a gun', 'hawk down|downs': 'chase someone down with a gun' }],
  ['attack', 'Lose your nerve and freeze when it’s time to shoot.', { 'choke': 'get scared when it’s time to shoot', 'choked': 'got scared when it was time to shoot', 'chokin': 'getting scared when it’s time to shoot', 'freeze up': 'get scared when it’s time to shoot' }, { when: 'danger' }],
  ['talk', 'Get nervous and mess up at the big moment.', { 'choke !(on|him|her|them|me|you|out|hold|up)': 'get nervous and mess up', 'choked !(on|him|her|them|me|you|out|up)': 'got nervous and messed up' }],
  ['attack', 'Caught off guard, without protection.', { 'lackin': 'off guard', 'slippin': 'off guard', 'caught _ lackin|slippin': 'caught $1 off guard', 'catch _ lackin|slippin': 'catch $1 off guard' }],
  ['attack', 'A fight or a shooting. Wanting “smoke” means wanting that fight.', { 'want|wantin the|all|no|some? smoke': 'want to fight', 'want|wantin all the smoke': 'want to fight', 'don’t want no|the|any smoke': 'don’t want to fight', 'all the smoke': 'every fight', 'with the smoke': 'ready to fight', '(we|i|they|you|he) got the|all smoke': 'have the nerve to fight' }],
  ['attack', 'Kill someone.', { '(get|got|gettin) smoked': 'killed', 'smoke|smokin him|them|that|a|the? (_)': 'kill', 'smoke him': 'kill him', 'smoke them': 'kill them', 'smoked him': 'killed him', 'smoked them': 'killed them', 'whack|whackin': 'kill', 'whacked': 'killed', 'knock _ down|off': 'kill $1', 'knocked _ down|off': 'killed $1', 'take him|them|someone off': 'kill them', 'took him|them|someone off': 'killed them' }, { when: 'danger', alt: 'smoke weed or a cigarette, or beat someone easily' }],
  ['attack', 'Mocking a dead enemy by saying you’re smoking him like weed.', { 'opp pack': 'a dead enemy, as a joke', 'smokin on opps': 'making fun of dead enemies', 'smoke|smokin on that|a? _ pack': 'making fun of a dead enemy' }],
  ['attack', 'A “body” is a killing.', { 'caught a body': 'killed someone', 'catch a body': 'kill someone', 'dropped a body': 'killed someone', 'drop a body': 'kill someone', 'got bodies': 'has killed people', 'bodied _': 'killed $1' }],
  ['attack', 'Go and shoot at the place the enemy hangs out.', { 'hit they|his|that block|hood|spot': 'go shoot up the enemy’s block', 'hittin they|his|that block|hood|spot': 'shooting up the enemy’s block', 'pop a|an|the opp': 'shoot an enemy', 'popped a|an|the opp': 'shot an enemy' }],
  ['attack', 'The tape police put around a crime scene, usually after a shooting.', { 'yellow tape': 'police crime-scene tape' }],
  ['attack', 'Shot in the face or head, meant to kill.', { 'face shot': 'shot to the face', 'face shots': 'shots to the face', 'head tap': 'shot to the head', 'head taps|headtaps': 'shots to the head' }],
  ['attack', 'Dead. A closed casket means the body was too badly hurt to show, and a morgue ties a tag to a dead person’s toe.', { 'closed casket': 'a funeral where the body can’t be shown', 'toe tag|tagged': 'dead', 'tagged toes': 'dead bodies' }],
  ['attack', 'Turn on your own friend and set him up.', { 'backdoor him|them': 'set them up', 'backdoor me|us': 'set me up', 'backdoored': 'betrayed by a friend', 'got backdoored': 'got betrayed by a friend' }],
  ['attack', 'Out in the streets where the fighting happens.', { '(in) the field': 'the streets, ready to attack' }, { when: 'danger', alt: 'an ordinary field' }],
  ['attack', 'Someone got shot.', { 'man down': 'someone got shot' }],
  ['attack', 'Dead. Friends and family wear shirts printed with the person’s picture.', { 'on a? t? shirt|shirts': 'dead and remembered on a T-shirt', 'in the dirt': 'dead and buried', 'in a hearse|casket': 'dead' }, { when: 'danger' }],
  ['attack', 'Get to someone and hurt them.', { 'get touched': 'get hurt', 'got touched': 'got hurt', 'touch him|them': 'hurt him' }, { when: 'danger' }],
  ['attack', 'Killed, or killing someone.', { 'get|gettin stretched': 'get killed', 'got stretched': 'got killed', 'stretch him|them': 'kill them', 'stretched him|them': 'killed them', 'stretch gang': 'a crew that kills' }],
  ['attack', 'Moving in a very sly way to sneak up on someone.', { 'creep up? on': 'sneak up on', 'creepin up? on': 'sneaking up on', 'crept up? on': 'snuck up on', 'creep through': 'sneak through', 'creepin through': 'sneaking through', 'crept through': 'snuck through', 'creepin': 'sneaking up', 'creeper': 'someone who sneaks up to attack', 'creepers': 'people who sneak up to attack' }, { alt: 'cheating on a partner' }],
  ['attack', 'A shooter with no mercy.', { 'war? demon !(time)': 'shooter with no mercy', '!(my|own|inner|his|her|your|these|fight|fightin|fought|face|facin) war? demons': 'shooters with no mercy' }, { alt: 'the struggles inside someone’s head' }],
  ['attack', '“Everybody killer”: nobody is safe from them.', { 'ebk': 'everybody killer' }, { alt: 'part of a rapper’s name' }],
  ['attack', 'Shooting out of the glass roof of a moving car.', { 'out the? moon roof|roofs': 'out of the car’s roof, shooting', 'out the? moonroof': 'out of the car’s roof, shooting', 'moon roof': 'car roof they shoot out of', 'moonroof': 'car roof they shoot out of' }, { alt: 'just the car’s glass roof' }],
  ['attack', 'Do the crew’s dirty work.', { 'put in work': 'do the crew’s dirty work', 'puttin in work': 'doing the crew’s dirty work', 'put in that work': 'do the crew’s dirty work' }, { alt: 'work hard' }],
  ['attack', 'Someone ready to go and attack for the crew.', { 'stepper|slider': 'fighter', 'steppers|sliders': 'fighters', 'shooter|hitter|driller': 'gunman', 'shooters|hitters|drillers': 'gunmen' }],
  ['attack', 'Go and attack.', { 'steppin on': 'attacking', 'step on them|opps': 'attack them', 'drillin': 'shooting', 'on a drill': 'on an attack', 'on a mission': 'going to attack' }, { when: 'danger' }],
  ['attack', 'A sudden all-out attack.', { 'send|sent a|the? blitz': 'rush them all at once', 'blitz|blitzin': 'rush them' }],
  ['attack', 'A fist fight. Common in LA.', { 'catch a fade': 'have a fist fight', 'run the|a fade': 'have a fist fight', 'get a fade': 'have a fist fight', 'the fade': 'the fist fight', 'squabble|squab up?': 'fist fight', 'squabbin|squabblin': 'fist fighting', 'from the shoulders': 'with fists only' }, { alt: 'a haircut' }],
  ['attack', 'Confront someone.', { 'press _ (about|for|on|when|if|up)': 'confront $1', 'pressed _ (about|for|on|when|if|up)': 'confronted $1' }],
  ['attack', 'A mask that covers the face, so nobody can tell who it was.', { 'ski mask|masks': 'face mask', 'shiesty': 'face mask', 'mask on': 'face covered', 'masked up': 'with faces covered', 'no face no case': 'if nobody sees who did it, nobody gets charged' }],
  ['attack', 'Do something reckless without thinking about what happens next.', { 'crash out': 'do something reckless', 'crashed out': 'did something reckless', 'crashin out': 'being reckless', 'crash dummy|dummies': 'someone reckless who gets used' }],
  ['attack', 'Attack recklessly.', { 'crash': 'attack', 'crashin': 'attacking' }, { when: 'danger', alt: 'an ordinary car crash' }],
  ['attack', 'An ongoing fight between two sides.', { 'beef|beefin with': 'fighting with', 'got beef': 'are fighting' }],

  /* ---------- guns ---------- */
  ['guns', 'A gun.', { 'the|my|that|a|his|your stick (up|out|on|in|with|got|and|for|when)': 'the gun', '(with|got|grab|grabbed|tote|totin|up|clutch|clutchin|bring|brought|hold|holdin) the|my|that|a stick': 'a gun', 'the|my|that|a|his pole': 'the gun', 'blick|blicky': 'gun', 'blicks|blickys': 'guns', 'the strap': 'the gun', 'the|my burner|iron|heater|hammer': 'the gun', '(got|with|bring|brought|tote|totin) the|that|my heat': 'a gun', 'the|my|them|our sticks|poles': 'the guns' }],
  ['guns', 'Carrying a gun, tucked out of sight.', { 'known to|2 tuck': 'known to carry a gun', '(keep|got|had|keepin) it|one tucked': 'a gun hidden on me' }],
  ['guns', 'A Glock, a common handgun.', { 'glizzy': 'Glock handgun', 'glizzies': 'Glock handguns', 'glock': 'Glock handgun', 'glocks': 'Glock handguns', 'gen 5|4|five|four': 'newer Glock handgun' }],
  ['guns', 'A Smith & Wesson handgun.', { 'smith and? wesson': 'Smith & Wesson handgun', '(my|the|a) smith': 'handgun' }],
  ['guns', 'Carrying a gun.', { 'strapped up?': 'carrying a gun', 'on my hip': 'on my side, meaning a gun', 'totin': 'carrying', 'tote': 'carry', 'heated up': 'carrying guns', 'poled up': 'carrying guns' }],
  ['guns', 'A rifle or other big gun.', { '(the|a|my|with|that) chop': 'rifle', 'choppa|chopper !(it|them|up)': 'rifle', 'choppas|choppers': 'rifles', 'draco|drac': 'short rifle', 'ar': 'rifle', 'arp|arps': 'short rifle', 'ak|k47|ak47': 'rifle' }, { alt: '“chop it up” means talk' }],
  ['guns', 'A small part that makes a handgun fire like a machine gun.', { 'with a|the switch': 'that fires like a machine gun', 'switch on it|the|my|this|that': 'part that makes it fire like a machine gun on', 'the|a|got|glock|with switch|switches !(up|sides|it|lanes|off|to)': 'a gun that fires like a machine gun' }, { alt: 'an ordinary switch' }],
  ['guns', 'A laser sight for aiming.', { 'beam|beams on': 'laser sight on', 'with a|the beam|beams': 'with a laser sight', 'the|a|red|green beam|beams': 'laser sight' }],
  ['guns', 'A long magazine that holds extra bullets.', { 'extendo|extendos': 'extra-long magazine', 'thirty|30 round|clip|ball|shots': 'magazine with 30 bullets', '(a|the|with|got) drum': 'round magazine with extra bullets', '(with|got) a|the 30|thirty|50|fifty': 'an extra-long magazine', 'hang out the clip': 'extra-long magazine' }],
  ['guns', 'Bullets made to do more damage.', { 'hollows': 'bullets that do more damage', 'hollow tip|tips': 'bullets that do more damage' }],
  ['guns', 'A .40 or 9 mm handgun.', { 'forty|40 !(k|thousand|bands|racks|dollars|years|minutes|bags|on)': '.40 handgun', 'nina': '9 mm handgun', '(my|the|a) nine': '9 mm handgun', 'fn': 'powerful handgun' }, { when: 'danger', alt: 'just a number' }],
  ['guns', 'A homemade gun with no serial number to trace.', { 'ghost gun|guns': 'untraceable gun', 'ghost glock': 'untraceable gun' }],
  ['guns', 'Pull out a gun and point it.', { 'up it|the|that|my (pole|stick|glock|blick|blicky|chop|choppa|chopper|gun|strap)': 'pull out the', 'upped it|the|that|my (pole|stick|glock|blick|blicky|chop|choppa|chopper|gun|strap)': 'pulled out the', 'up it': 'pull the gun out', 'upped it': 'pulled the gun out', 'up that|the pole|stick|blick|chop': 'pull out the gun', 'upped the|that pole|stick|blick|chop': 'pulled out the gun' }],
  ['guns', 'Shoot.', { 'let it|that off': 'shoot', 'let off': 'shoot', 'let it blow|ring|bang|spit|rip': 'shoot', 'bust|bustin at|on|back': 'shoot at', 'air _ out': 'shoot up $1', 'aired _ out': 'shot up $1', 'air it out': 'shoot the place up', 'dump|dumpin on|at': 'shoot at', 'get to dumpin|bustin|blowin': 'start shooting', 'empty the? clip': 'fire every bullet', 'emptied the? clip': 'fired every bullet', 'squeeze|squeezin': 'pull the trigger', 'spray|sprayin them|him': 'shoot them', 'spray|sprayin': 'shoot everywhere' }],
  ['guns', 'Shoot.', { 'bust|bustin': 'shoot', 'dump|dumpin': 'shoot', 'blow|blowin at': 'shoot at', 'poppin': 'shooting', 'pop him|them|you': 'shoot them', 'popped him|them|you': 'shot them' }, { when: 'danger' }],

  /* ---------- enemies ---------- */
  ['enemy', 'Enemies: people from a rival crew. Short for opposition.', { 'the|them|these opps': 'the enemies', 'opps': 'enemies', 'opp': 'enemy', 'opp block|blocks|hood': 'enemy street', 'oppas': 'enemies' }],
  ['enemy', 'The street the enemy hangs out on.', { 'they|his block': 'the enemy’s block', 'they|his hood': 'the enemy’s neighborhood', 'they|his side|spot|trap|trenches': 'the enemy’s area' }, { when: 'danger', alt: 'any street' }],
  ['enemy', 'In a rival gang’s area, where you’re not supposed to be. A figure of speech from sports.', { 'out of|outta bounds': 'in enemy territory' }, { alt: 'over the line in a real game' }],
  ['enemy', 'Someone who tells the police.', { 'snitch': 'someone who tells the police', 'snitches': 'people who tell the police', 'snitchin': 'telling the police', 'snitched': 'told the police', 'rat !(race)': 'someone who tells the police', 'rats': 'people who tell the police', 'ratted': 'told the police', 'tellin on': 'reporting', 'told on': 'reported', 'took the stand': 'testified in court', 'paperwork (on)': 'court papers proving someone talked' }],
  ['enemy', 'A K on the end of a name is for “killer”: they’re against that group, or have killed someone from it.', { 'name-k': '$0', 'boogieworldk': '$0' }, { means: 'against that group, or has killed someone from it' }],
  ['enemy', 'Someone fake or cowardly.', { 'buster': 'coward', 'busters': 'cowards', 'bitch|hoe made|ass guy|nga|ngas': 'coward' }],
  ['enemy', 'An easy target.', { 'sweet (lick|guy|nga|ngas)': 'easy', '(ain’t|not|think|look|too) sweet': 'an easy target' }, { when: 'danger' }],
  ['enemy', 'Pretending to be friendly.', { 'snake': 'fake friend', 'snakes': 'fake friends', 'switched up': 'turned on us', 'switch up': 'turn on us', 'switched sides': 'joined the other side' }],

  /* ---------- friends and crew ---------- */
  ['crew', 'A set of the East Coast Crips in Los Angeles, from 62nd Street. “Deuce” is the two in six-two.', { '!(pour|pourin|poured|sip|sippin|drink|drinkin) the deuce': 'the 62nd Street East Coast Crips', 'six deuce': '62nd Street East Coast Crips', '(the|from|on) six two': '62nd Street East Coast Crips', '(the|from|on) 62|62nd': '62nd Street East Coast Crips' }, { alt: 'two ounces of codeine syrup, in a line about drinking' }],
  ['crew', 'The late LA rapper Drakeo the Ruler’s rap group. He got the name from Stinkmeaner, a character in the cartoon The Boondocks.', { 'the? stinc team|teams': 'Drakeo the Ruler’s rap group', 'stincteam': 'Drakeo the Ruler’s rap group' }],
  ['crew', 'Stinkmeaner is a mean old man in the cartoon The Boondocks. Drakeo the Ruler got the name of his rap group, the Stinc Team, from him.', { 'stincmeaner|stinkmeaner|stincmeaners|stinkmeaners': '$0' }, { means: 'the Boondocks character behind the name Stinc Team' }],
  ['crew', 'Making an E with your hand for the East Coast Crips.', { 'e’s|es|ez up': 'throw up an E for East Coast' }],
  ['crew', 'A well-known gang territory in Moreno Valley, California.', { 'dorner st|street|block': 'the Dorner area in Moreno Valley' }],
  ['crew', 'Short for “promote the violence”.', { 'ptv': 'promote the violence' }],
  ['crew', 'People who are part of PTV, “promote the violence”.', { 'ptvs': 'PTV members' }],
  ['crew', 'A label you earn. They’ve done things people in their hood or city respect enough to call them a trophy, so they’re a top dawg there.', { '(i’m|i|me|am|been|myself) a|the? big|real|certified? trophy !(wife|case|room|shop)': 'a top dawg who earned respect where I’m from', '(he|he’s|she|she’s|you|you’re|bro|homie|cuz) a|the big|real|certified? trophy !(wife|case|room|shop)': 'a top dawg who earned respect in the hood', '(we|we’re|us|are|they|they’re|some) big|real? trophies': 'top dawgs who earned respect in the hood' }, { alt: 'they’ve killed someone from a rival gang, when it’s about being a trophy for a specific gang' }],
  ['crew', 'Tied to a specific gang, it often means they’ve killed someone from the other side for it.', { 'a|the? trophy from|for the|my|our|that|his set|gang|hood|turf|deuce|block': 'a top dawg in the gang, often for killing a rival' }],
  ['crew', 'Showing off, or flexing, the respect you’ve earned.', { 'it’s trophy season|szn': 'it’s time to show off the respect we’ve earned', 'trophy season|szn': 'time to show off the respect we’ve earned' }],
  ['crew', 'Often a label someone earns by doing things their hood respects. Tied to a specific gang, it can mean they’ve killed someone from the other side.', { '!(won|win|winnin|wins|gold|championship|participation) trophy !(wife|case|room|shop)': 'trophy', '!(won|win|winnin|wins|gold|championship|participation) trophies': 'trophies' }, { means: 'a label you earn' }],
  ['crew', 'Close friends.', { 'the homies': 'my friends', 'homies': 'friends', 'the homie': 'my friend', 'homie': 'friend', 'the bros': 'my friends', 'the guys': 'my friends', 'the gang': 'my crew', 'my gang': 'my crew', 'gang gang': 'my crew', 'day ones|one': 'oldest friends' }],
  ['crew', 'Not one of our crew.', { 'ain’t|not gang': 'not one of us', 'gang line': 'the crew’s line' }],
  ['crew', 'What Crips call each other. It can also just mean friend, and in most lines “cuz” is short for “because”.', { 'what’s|wassup|sup|what’s up cuz': 'what’s up, friend', 'my|big|lil|dead cuz': 'my friend' }],
  ['crew', 'What Bloods call each other.', { 'what’s|wassup|sup|what’s up blood': 'what’s up, friend', 'big|lil blood': 'my friend', 'damu|damus': 'Blood gang member' }, { alt: 'ordinary blood' }],
  ['crew', 'The neighborhood or gang someone is from.', { 'the|my|our hood': 'my neighborhood', 'my|the|our set': 'my gang', 'the turf': 'my gang’s area', 'the trenches': 'the rough part of town', 'the bottoms': 'the rough part of town', 'where you from': 'what gang are you in', 'bangin|gangbangin (my|the|that|on|with|for)': 'representing', 'bang the|my set': 'represent my gang' }],
  ['crew', 'Swearing something is true, on something that matters.', { 'on the|my set|hood|gang|turf': 'I swear', 'on the|my dead? homies|homie|guys|locs|bro': 'I swear on my dead friends', 'on my mama|mom|momma|kids|son|daughter': 'I swear', 'on gang': 'I swear', 'on god': 'I swear' }],
  ['crew', 'An older member people respect.', { 'big homie': 'older mentor', 'og': 'respected older member', 'ogs': 'respected older members', 'unc': 'older guy' }],
  ['crew', 'A friend who has died.', { 'long live': 'rest in peace', 'll': 'rest in peace', 'dead homies|homie': 'friends who died' }],
  ['crew', 'Loyal and dependable.', { 'solid': 'loyal', 'ten|10 toes down?': 'loyal no matter what', 'stand|standin on business': 'do what you said you’d do', 'stood on business': 'did what I said I’d do', 'real one': 'loyal person', 'death before dishonor': 'I’d die before betraying my friends' }],

  /* ---------- money and robbery ---------- */
  ['money', 'Thousands of dollars.', { 'bands': 'thousands of dollars', 'a band': 'a thousand dollars', 'racks': 'thousands of dollars', 'a rack': 'a thousand dollars', 'an m': 'a million dollars', 'ms (in|on)': 'millions' }],
  ['money', 'Money.', { '(get|got|gettin|chase|chasin|secure|secured|want|run|runnin) the|a|that|my|this bag !(of|and|on|from|full|with|to)': 'money', 'bread !(and)': 'money', 'guap': 'money', 'paper chasin': 'chasing money', 'commas': 'a lot of money', 'dead guys|presidents': 'money' }],
  ['money', 'New hundred-dollar bills, named for their blue strip.', { 'blue face|faces|strip|strips|cheese|hundreds|benjamins': 'hundred-dollar bills', 'hunnid|hunnids': 'hundred', 'benjamins|benjis|benji': 'hundred-dollar bills' }],
  ['money', 'Breaking into houses to steal.', { 'flock|flockin': 'break into houses', 'flocked': 'broke into houses', 'flocker': 'burglar', 'flockers': 'burglars', 'kick|kickin doors|does|door': 'break into houses', 'kick|kickin in|down doors|does': 'break into houses' }],
  ['money', 'A robbery or other fast way to get money.', { 'hit|hittin a|that|the? lick|licks': 'pull off a robbery', 'a|the|that lick': 'the robbery', 'licks': 'robberies', 'hit a|the? stain|stains': 'rob someone', 'stick up|ups !(for|to)': 'armed robbery', 'smash|smashin and grab': 'break in and steal' }],
  ['money', 'A disrespectful name for an Asian person, usually someone picked out to rob.', { 'ling ling': 'an Asian person they plan to rob' }],
  ['money', 'Take someone’s things by force.', { 'run his|they|them|your|that pockets|chain|jewelry|shoes|watch': 'rob them', 'run that|it (or|before|boy)': 'hand it over', 'took his chain': 'robbed him', 'jack|jackin him|them|for': 'rob', 'jacked': 'robbed' }],
  ['money', 'Trick people out of money.', { 'finesse': 'trick', 'finessin': 'tricking people', 'finessed': 'tricked', 'jugg|juggin': 'hustle', 'scammin': 'stealing with fake cards or tricks', 'swipin|swipe (cards|a|the|them)': 'using stolen cards' }],
  ['money', 'Make a lot of money.', { 'run|runnin it up': 'make a lot of money', 'ran it up': 'made a lot of money', 'get|gettin to it': 'make money', 'in my bag': 'at my best', '!(slow|in|the) motion': 'money and influence', 'up a|bout|another band|bands|rack|racks': 'richer by thousands' }],

  /* ---------- drugs ---------- */
  ['drugs', 'Sell drugs, or the place they’re sold.', { 'the trap': 'the place drugs are sold', 'trap house|spot': 'place drugs are sold', 'trappin': 'selling drugs', 'trapper|trappers': 'drug dealers', 'servin|serve (fiends|the|a|them|him)': 'selling drugs to', 'fiend': 'drug addict', 'fiends': 'drug addicts', 'the block hot': 'police are all over the street' }],
  ['drugs', 'The person who supplies the drugs.', { 'the|my|a plug': 'my supplier', 'plugs': 'suppliers' }],
  ['drugs', 'Codeine cough syrup mixed into soda.', { 'lean !(on|back|in|into|with|over|to)': 'codeine syrup', 'drank': 'codeine syrup', '(sippin|sip|pour|pourin|poured|of|drinkin) mud|syrup|dirty': 'codeine syrup', 'double cup|cups': 'cup of codeine syrup', 'dirty sprite': 'soda with codeine syrup', 'wock|wocky|wockhardt': 'codeine syrup', 'actavis': 'codeine syrup', '(sippin|sip|pour|pourin|some|of|drinkin) act|red|tris|tech': 'codeine syrup', 'hi tech': 'codeine syrup', 'purple drank': 'codeine syrup' }],
  ['drugs', 'Pour codeine syrup into a drink. The number is how many ounces.', { 'pour|pourin up': 'mix codeine syrup', 'poured up': 'mixed codeine syrup', 'pour|pourin|sippin|sip|poured a|the? deuce|two': 'drink two ounces of codeine syrup', 'pour|pourin|sippin|sip|poured a? four|4': 'drink four ounces of codeine syrup', 'pint|pints': 'bottle of codeine syrup' }],
  ['drugs', 'Strong marijuana.', { 'za|zaza': 'strong weed', '(smokin|smoke|blow|blowin|roll) gas|loud|dope|wood|woods|dro|cookies': 'strong weed', 'backwood|backwoods': 'blunt', 'dro': 'weed', 'a|the zip !(it|up|code|tie|lock)': 'an ounce of weed', 'face a|the blunt|wood': 'smoke a whole blunt alone' }],
  ['drugs', 'Pain pills, often fake and dangerous.', { 'perc|percs|perky|percocet': 'pain pills', 'perc 30|30s|thirty': 'pain pill', 'xan|xans|xanny': 'anxiety pills', 'popped a': 'took a', 'pop a (perc|pill|xan|bean)': 'take a' }],
  ['drugs', 'High on something.', { 'geeked up?': 'very high', 'faded': 'high', 'slumped': 'passed out or very sleepy', 'noddin off?': 'falling asleep from drugs', 'off the (lean|drank|perc|percs|za|wock|gas|xans|pills)': 'high on' }],
  ['drugs', 'Drugs packed to sell.', { 'bricks': 'kilos of drugs', 'a brick (of)': 'a kilo', 'move|movin packs|weight': 'sell drugs', 'touched down on': 'arrived with', 'whippin (work|dope|up|in|it)': 'cooking drugs' }],

  /* ---------- cars ---------- */
  ['cars', 'A car.', { 'out the|my|his whip': 'out of the car', 'the|my|that|a|this|his|your whip !(it|up)': 'the car', 'whips': 'cars', '(in|a|my|the|new|that) foreign': 'expensive imported car', 'foreigns': 'expensive imported cars', 'hellcat|scat|trackhawk|srt': 'very fast car' }],
  ['cars', 'A stolen car.', { 'g ride|rides': 'stolen car', 'steamer|steamers': 'stolen car', 'stolo|stolos|stoly': 'stolen car' }],
  ['cars', 'Drive very fast.', { 'do|doin the dash': 'drive as fast as the car goes', 'high speed|speeds': 'police chase', 'swervin': 'weaving through traffic', 'smash|smashin off|out': 'speed away' }],

  /* ---------- style ---------- */
  ['style', 'Diamonds or jewelry.', { 'iced out': 'covered in diamonds', 'my|the|this|all ice': 'my jewelry', 'vvs|vvss|vs': 'high-quality diamonds', 'bust|bussdown|busdown down': 'covered in diamonds', 'bussdown|bustdown': 'watch covered in diamonds' }],
  ['style', 'Showing off.', { 'flex': 'show off', 'flexin': 'showing off', 'flexed': 'showed off' }],
  ['style', 'Looking good or having style.', { 'drip': 'style', 'drippin|dripped': 'dressed really well', 'fit|fits (on|is|got|clean|hard)': 'outfit', 'sauce': 'style and confidence' }],

  /* ---------- everyday talk ---------- */
  ['talk', 'Lying.', { 'no cap': 'no lie', 'cappin': 'lying', 'that’s cap': 'that’s a lie', 'big cap': 'a big lie', 'stop the cap': 'stop lying' }],
  ['talk', 'Acting crazy or overreacting.', { 'trippin': 'acting crazy', 'tweakin': 'acting crazy', 'tweaker|tweakers': 'drug addict', 'spazzin': 'losing control', 'spaz|spazz': 'lose control', 'buggin': 'acting crazy' }],
  ['talk', 'Come over, or show up.', { 'pull|pullin up': 'come over', 'pulled up': 'showed up', 'tap in': 'get in touch', 'tapped in': 'connected', 'pop|poppin out': 'show up' }],
  ['talk', 'What’s going on?', { 'what’s poppin|crackin|brackin': 'what’s going on', 'it’s crackin|brackin|poppin|lit|up': 'it’s on', 'poppin': 'busy and exciting' }],
  ['talk', 'Attention from other people.', { 'clout': 'attention', 'clout chasin|chaser|chasers': 'doing it for attention' }],
  ['talk', 'Short for location, usually where someone can be found.', { 'the lo': 'the location', '(his|they|your|my|that) lo': 'location' }],
  ['talk', 'Be cool and don’t act out of character.', { 'move|act|stay|keep it? cordial|cordially': 'be cool and don’t act out of character', 'movin|actin|stayin cordial': 'being cool and not acting out of character' }],
  ['talk', 'They’re comparing something to the way that player plays, so the meaning is in the rest of the line.', { 'john wall|walls': '$0', 'emoni bates': '$0' }, { means: 'a reference to the basketball player' }],
  ['talk', 'They’re comparing something to that wrestler, so the meaning is in the rest of the line.', { 'randy orton': '$0', 'hulk hogan': '$0' }, { means: 'a reference to the wrestler', alt: 'knocking someone out' }],
  ['talk', 'Talk things over.', { 'chop|choppin it up': 'talk' }],
  ['talk', 'Agreed, or for sure.', { 'fasho|fashow': 'for sure', 'say less': 'I understand, no need to explain', '^ on me !(_)': 'I promise' }],
  ['talk', 'A girlfriend, or a woman he’s seeing.', { 'my bm|baby mama': 'the mother of my child', 'bm': 'mother of his child', 'thot|thots': 'woman who sleeps around', 'shawty': 'girl', 'snow bunny|bunnies': 'white woman' }],
];

/* Small everyday words: used for the plain English line, never shown as slang. */
export const SMALL = {
  'finna': 'about to', 'bouta|boutta': 'about to', 'tryna': 'trying to', 'gon': 'going to', 'gonna': 'going to', 'i’mma|imma|ima': 'I’m going to', 'ion': 'I don’t', 'wanna': 'want to', 'gotta': 'have to', 'lil': 'little',
  'they (block|hood|set|homie|homies|friend|friends|crew|gang|mama|house|car|whip|street|side|own|money|chain|heads|head|face|faces|guns|gun)': 'their',
  'won|win|winnin|wins a|the|that|another|some trophy|trophies': '$0', // a real trophy
  'boogie down on the dance floor': '$0',
  'he (a)': 'he’s', 'she (a)': 'she’s', 'my nga': 'my friend', 'my ngas': 'my friends', 'nga': 'guy', 'ngas': 'guys', 'out the (car|house|window|cut|trunk|way)': 'out of the',
};
