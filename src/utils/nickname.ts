// Friendly automatic names for people who have not typed a nickname.
//
// The name is derived from the user id, not stored anywhere: everybody in a room
// computes the same pair for the same person, and each viewer reads it in their
// own language ("용감한 수달" / "Brave Otter").

type Word = readonly [ko: string, en: string];
type Animal = readonly [ko: string, en: string, emoji: string];

const ADJECTIVES: readonly Word[] = [
  ['용감한', 'Brave'], ['행복한', 'Happy'], ['똑똑한', 'Clever'], ['친절한', 'Kind'],
  ['씩씩한', 'Bold'], ['느긋한', 'Relaxed'], ['재빠른', 'Swift'], ['반짝이는', 'Sparkling'],
  ['다정한', 'Friendly'], ['조용한', 'Quiet'], ['유쾌한', 'Cheerful'], ['궁금한', 'Curious'],
  ['포근한', 'Cozy'], ['활기찬', 'Lively'], ['꼼꼼한', 'Careful'], ['든든한', 'Steady'],
  ['상냥한', 'Gentle'], ['신나는', 'Excited'], ['졸린', 'Sleepy'], ['멋진', 'Cool'],
  ['따뜻한', 'Warm'], ['명랑한', 'Jolly'], ['부지런한', 'Busy'], ['침착한', 'Calm'],
  ['춤추는', 'Dancing'], ['노래하는', 'Singing'], ['웃는', 'Smiling'], ['꿈꾸는', 'Dreamy'],
  ['빛나는', 'Shining'], ['당당한', 'Proud'], ['재치 있는', 'Witty'], ['산뜻한', 'Fresh'],
  ['귀여운', 'Cute'], ['상쾌한', 'Breezy'], ['여행하는', 'Traveling'], ['산책하는', 'Strolling'],
  ['날렵한', 'Nimble'], ['슬기로운', 'Wise'],
];

const ANIMALS: readonly Animal[] = [
  ['여우', 'Fox', '🦊'], ['판다', 'Panda', '🐼'], ['코알라', 'Koala', '🐨'], ['토끼', 'Rabbit', '🐰'],
  ['호랑이', 'Tiger', '🐯'], ['사자', 'Lion', '🦁'], ['곰', 'Bear', '🐻'], ['강아지', 'Puppy', '🐶'],
  ['고양이', 'Cat', '🐱'], ['펭귄', 'Penguin', '🐧'], ['부엉이', 'Owl', '🦉'], ['유니콘', 'Unicorn', '🦄'],
  ['거북이', 'Turtle', '🐢'], ['돌고래', 'Dolphin', '🐬'], ['문어', 'Octopus', '🐙'], ['나비', 'Butterfly', '🦋'],
  ['꿀벌', 'Bee', '🐝'], ['무당벌레', 'Ladybug', '🐞'], ['다람쥐', 'Squirrel', '🐿️'], ['고슴도치', 'Hedgehog', '🦔'],
  ['독수리', 'Eagle', '🦅'], ['오리', 'Duck', '🦆'], ['햄스터', 'Hamster', '🐹'], ['늑대', 'Wolf', '🐺'],
  ['사슴', 'Deer', '🦌'], ['망아지', 'Pony', '🐴'], ['양', 'Sheep', '🐑'], ['기린', 'Giraffe', '🦒'],
  ['얼룩말', 'Zebra', '🦓'], ['캥거루', 'Kangaroo', '🦘'], ['앵무새', 'Parrot', '🦜'], ['공작새', 'Peacock', '🦚'],
  ['백조', 'Swan', '🦢'], ['너구리', 'Raccoon', '🦝'], ['상어', 'Shark', '🦈'], ['공룡', 'Dinosaur', '🦖'],
  ['용', 'Dragon', '🐲'], ['수달', 'Otter', '🦦'],
];

const AVATAR_COLORS = 8;

// FNV-1a: tiny, and spreads neighbouring ids well.
function hash(text: string): number {
  let value = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 0x01000193);
  }
  return value >>> 0;
}

export function autoNickname(userId: string, locale: string): string {
  const seed = hash(userId);
  const adjective = ADJECTIVES[seed % ADJECTIVES.length];
  const animal = ANIMALS[Math.floor(seed / ADJECTIVES.length) % ANIMALS.length];
  const index = locale === 'ko' ? 0 : 1;
  return `${adjective[index]} ${animal[index]}`;
}

export function displayName(userId: string | undefined, nickname: string | null | undefined, locale: string): string {
  return nickname || (userId ? autoNickname(userId, locale) : '');
}

// The avatar keeps the animal of the automatic name even after a nickname is set.
export function avatarOf(userId: string): { emoji: string; color: number } {
  const seed = hash(userId);
  return {
    emoji: ANIMALS[Math.floor(seed / ADJECTIVES.length) % ANIMALS.length][2],
    color: seed % AVATAR_COLORS,
  };
}
