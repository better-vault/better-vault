/**
 * Where each part of the bot character is in public/art/bots (plain.webp: its
 * own colours; paint.webp: a shade from dark to light that takes the bot's
 * colour), as [x, y, width, height, left, top] on the 400×400 drawing, and the
 * twelve colours from dark to light. Cut from the approved art; don't edit.
 */
export type Place = readonly [number, number, number, number, number, number];

export const plain: Record<string, Place> = {
  "body-happy": [0, 187, 213, 171, 93, 222],
  "body-idle": [707, 187, 204, 158, 99, 235],
  "body-thinking": [800, 0, 202, 181, 96, 212],
  "body-waiting": [592, 0, 206, 182, 94, 210],
  "face-blush": [0, 739, 152, 26, 125, 214],
  "face-eyepatch": [715, 519, 164, 101, 149, 129],
  "face-goggles": [0, 653, 177, 84, 115, 152],
  "face-sunglasses": [559, 653, 192, 71, 105, 160],
  head: [490, 187, 215, 162, 93, 103],
  "head-chef-hat": [0, 519, 227, 132, 86, 6],
  "head-cowboy-hat": [0, 360, 306, 157, 45, 30],
  "head-crown": [229, 519, 218, 122, 90, 16],
  "head-flower-crown": [449, 519, 264, 113, 66, 51],
  "head-graduation-cap": [215, 187, 273, 164, 67, 27],
  "head-halo": [274, 653, 183, 75, 107, 37],
  "head-headphones": [293, 0, 297, 185, 51, 67],
  "head-party-hat": [840, 360, 144, 132, 127, 1],
  "head-top-hat": [308, 360, 247, 150, 76, 9],
  "head-viking-helmet": [557, 360, 281, 138, 59, 31],
  "head-wizard-hat": [0, 0, 291, 185, 56, 6],
  "neck-collar": [753, 653, 124, 54, 137, 257],
  "neck-lanyard": [459, 653, 98, 74, 150, 260],
  "neck-medal": [179, 653, 93, 75, 153, 259],
  "neck-necklace": [879, 653, 116, 46, 142, 257],
};

export const paint: Record<string, Place> = {
  "body-happy": [807, 0, 215, 172, 92, 222],
  "body-idle": [216, 220, 204, 158, 99, 235],
  "body-thinking": [604, 0, 201, 180, 96, 214],
  "body-waiting": [396, 0, 206, 184, 94, 210],
  "eyes-blink": [384, 645, 100, 8, 149, 188],
  "eyes-happy": [0, 645, 124, 38, 139, 168],
  "eyes-open": [483, 572, 98, 56, 152, 157],
  "eyes-small": [710, 572, 94, 46, 153, 162],
  "face-freckles": [126, 645, 139, 29, 131, 210],
  "face-goggles": [0, 383, 231, 100, 87, 144],
  "face-heart-glasses": [0, 485, 226, 85, 88, 152],
  "face-monocle": [233, 383, 96, 99, 198, 149],
  "face-mustache": [923, 572, 97, 39, 151, 210],
  "face-round-glasses": [400, 383, 220, 90, 90, 147],
  "face-square-glasses": [228, 485, 220, 83, 90, 152],
  "face-star-glasses": [622, 383, 227, 89, 87, 147],
  "front-happy": [0, 572, 215, 71, 92, 243],
  "front-thinking": [733, 485, 97, 76, 99, 241],
  "front-waiting": [331, 383, 67, 93, 241, 215],
  head: [0, 220, 214, 161, 94, 104],
  "head-antenna": [259, 0, 135, 213, 174, 16],
  "head-bandana": [669, 220, 282, 149, 83, 82],
  "head-beanie": [0, 0, 257, 218, 69, 10],
  "head-beret": [422, 220, 245, 151, 66, 44],
  "neck-bow-tie": [806, 572, 115, 39, 142, 253],
  "neck-collar": [583, 572, 125, 47, 137, 258],
  "neck-lanyard": [832, 485, 97, 72, 151, 258],
  "neck-medal": [217, 572, 90, 68, 154, 258],
  "neck-neckerchief": [309, 572, 172, 68, 133, 250],
  "neck-necklace": [267, 645, 115, 21, 142, 258],
  "neck-scarf": [570, 485, 161, 81, 119, 249],
  "neck-tie": [450, 485, 118, 82, 140, 258],
};

/** Each colour's shades, dark to light, as rrggbb. */
export const ramps: Record<string, string> = {
  "chart-3":
    "0b8b5d 0c9161 0e9666 109b6a 12a06d 14a571 15a975 17ae79 19b37d 1bb781 1dbc85 20c089 23c48d 26c790 2acb94 34cf9a 3fd3a1",
  "chart-2":
    "1a5ed9 1e62df 2167e5 246be9 266fee 2973f3 2c77f6 307bf9 3480fb 3885fc 3c89fd 408efd 4592fd 4a97fd 509cfd 56a1fd 5fa7fe",
  "chart-5":
    "5b34d8 6138dd 673ee2 6c43e6 7147eb 754bef 7a4ff3 7f54f6 8559f9 8a5ffa 8e64fb 9369fc 976dfc 9c73fc a179fc a57ffd ab86fd",
  "chart-4":
    "cd7d05 d28206 d98807 de8e08 e2930a e7980b eb9c0e efa110 f3a513 f7a917 f9ad1c fbb122 fdb529 fdba31 febe38 fec240 fec649",
  destructive:
    "c33336 c73539 cd393c d13c40 d53e42 d94145 de4448 e2474b e54a4e e94d51 ec5054 ef5357 f2575a f55c5f f76164 f8676b fa6f73",
  "chart-1":
    "27282a 292a2c 2b2c2f 2e2f32 303134 323336 353639 38393c 3c3d40 404144 444549 47484c 4a4b50 4e4f54 515257 58595e 606166",
  teal: "02848e 018994 018f9b 0194a0 0299a4 029da9 02a2ad 03a7b2 03abb6 04b0ba 05b4be 07b8c2 0bbcc6 14c2cb 1dc6d0 27c8d2 33ccd5",
  indigo:
    "3652de 3955e0 3d59e4 3f5ce7 425feb 4663ee 4a67f1 4e6bf5 526ff7 5674f9 5a78fb 5e7cfc 6380fc 6885fd 6d8afd 7390fd 7997fd",
  rose: "ad296f b32d74 b93179 bc337d c13581 c53885 c93a89 cd3d8c d1408f d54292 d84596 dc499a e04c9e e250a1 e654a4 e95caa ec65b0",
  orange:
    "c83a02 ce3e02 d54202 db4503 e04803 e44b03 e94e04 ed5205 f25505 f55806 f95b07 fb5e08 fd620a fd680d fd6d11 fd7216 fd771c",
  lime: "549c02 58a202 5ea902 62ae02 66b302 6bb802 71bd02 76c103 7cc604 81c905 88cd08 8fd20d 96d614 9cd91b a2dc22 a5df29 a8e233",
  slate:
    "45566b 495a6f 4c5e74 4f6178 52647b 55677f 596b82 5c6e86 5f7189 63758c 66788f 697a92 6c7d95 71829a 77889f 7a8ba2 7d8fa6",
};
