export const loaders = {
  cave: () => import('./act1.js').then(m => m.cave), mammoth: () => import('./act1.js').then(m => m.mammoth), catal: () => import('./act1.js').then(m => m.catal), banpo: () => import('./act1.js').then(m => m.banpo),
  rome: () => import('./act2.js').then(m => m.rome), medieval: () => import('./act2.js').then(m => m.medieval), ger: () => import('./act2.js').then(m => m.ger), tulou: () => import('./act2.js').then(m => m.tulou),
  siheyuan: () => import('./act3.js').then(m => m.siheyuan), slate: () => import('./act3.js').then(m => m.slate), sanheyuan: () => import('./act3.js').then(m => m.sanheyuan), industrial: () => import('./act3.js').then(m => m.industrial),
  modern: () => import('./act4.js').then(m => m.modern), smart: () => import('./act4.js').then(m => m.smart), iss: () => import('./act4.js').then(m => m.iss), mars: () => import('./act4.js').then(m => m.mars),
  home: () => import('./home.js').then(m => m.default), lab: () => import('./lab.js').then(m => m.default),
};
