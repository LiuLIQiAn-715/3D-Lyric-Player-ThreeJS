// Version 3.0.0 only exported defaults. Fill in later options without ever
// rewriting a user's JS module, comments, expressions or preset overrides.
import * as user from '../../config.js';

export const presets = Reflect.get(user,'presets') ?? {
  default:{ tiltX:2, tiltY:9.2, roll:2.2, float:.004, perspective:0, depth:0, arc:.023 },
};
const cfg = user.defaults;
const bilingual = cfg.bilingual ?? {};
export const defaults = Object.freeze({
  preset:'default', dissolveMode:'character', dissolveGroupSize:1, dissolveDirection:'left-to-right',
  ...cfg,
  bilingual:{
    enabled:true, sameTimestampPairing:true, pairTolerance:0, pairSameScript:false, gap:.012,
    ...bilingual,
    primary:{ fontFile:'', color:null, fontSize:null, ...bilingual.primary },
    secondary:{ fontFile:'', color:'#b8c8d5', fontSize:.048, ...bilingual.secondary },
  },
});

export const player = Object.freeze({
  theme:'glass-dark', corner:'br', gapX:24, gapY:24, uiScale:1, uiSize:14, uiFont:'system-ui',
  expandOnHover:true, autoFold:.65, backgroundImage:'', imageOpacity:1, imageBlur:0,
  imageFit:'cover', imagePosition:'center',
  ...Reflect.get(user,'player'),
});
