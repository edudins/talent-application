// Which fields each step checks, given the answers. Pure, so it can be tested without a page.
import * as v from './validate.js';
import { COUNTRIES, GOALS, HEARD_FROM, LANGUAGES, NICHES, PLATFORMS } from './options.js';

const NAMES = { youtube: 'YouTube', tiktok: 'TikTok', instagram: 'Instagram', twitch: 'Twitch' };
export const LISTS = ['languages', 'platforms', 'goals'];
export const TICKS = ['accurate', 'privacy', 'talentPool'];

// `key` is the id of the field or fieldset; `controls` are the names of its inputs.
const check = (key, result, controls = [key]) => ({ key, controls, result });

const RULES = {
  'step-about': (a, today) => [
    check('legalName', v.legalName(a.legalName)),
    check('stageName', v.stageName(a.stageName)),
    check('dateOfBirth', v.dateOfBirth({ day: a.birthDay, month: a.birthMonth, year: a.birthYear }, today),
      ['birthDay', 'birthMonth', 'birthYear']),
    check('country', v.choice(a.country, COUNTRIES, { what: 'the country you live in' })),
    check('city', v.city(a.city)),
    check('languages', v.choices(a.languages, LANGUAGES, { what: 'at least one language' })),
    check('email', v.email(a.email)),
    check('phone', v.phone(a.phone)),
  ],

  'step-platforms': (a) => {
    const chosen = PLATFORMS.filter((p) => (a.platforms ?? []).includes(p));
    const fields = chosen.flatMap((p) => {
      const followers = p === 'youtube' ? 'subscriber count' : 'follower count';
      const views = p === 'twitch' ? 'viewers' : 'views';
      return [
        check(`${p}Handle`, v.handle(p, a[`${p}Handle`])),
        check(`${p}Followers`, v.count(a[`${p}Followers`], { what: `your ${NAMES[p]} ${followers}` })),
        check(`${p}Views`, v.count(a[`${p}Views`], { what: `your average ${NAMES[p]} ${views}` })),
      ];
    });
    const main = chosen.length > 1
      ? [check('mainPlatform', v.choice(a.mainPlatform, chosen, { what: 'your main platform' }))]
      : [];
    return [check('platforms', v.choices(a.platforms, PLATFORMS, { what: 'at least one platform' })), ...fields, ...main];
  },

  'step-content': (a, today) => {
    const agency = a.represented === 'yes' ? [
      check('agencyName', v.agencyName(a.agencyName)),
      check('contractEnd', v.contractEnd({ month: a.endMonth, year: a.endYear }, today), ['endMonth', 'endYear']),
    ] : [];
    const links = [1, 2, 3, 4, 5].map((n) => check(`portfolio${n}`,
      v.webUrl(a[`portfolio${n}`], { what: `link ${n}`, required: false })));
    return [
      check('niche', v.choice(a.niche, NICHES, { what: 'the main topic of your content' })),
      check('secondNiche', v.choice(a.secondNiche, NICHES, { required: false })),
      check('bestLink', v.webUrl(a.bestLink, { what: 'your best recent content' })),
      check('pitch', v.pitch(a.pitch)),
      check('goals', v.choices(a.goals, GOALS, { what: 'what you want help with' })),
      check('represented', v.choice(a.represented, ['yes', 'no'], { what: 'whether someone represents you now' })),
      ...agency,
      ...links,
      // Checked by photo.js when the file is chosen, because reading it takes a moment.
      check('photo', a.photo ?? { ok: true }),
      check('heardFrom', v.choice(a.heardFrom, HEARD_FROM, { required: false })),
    ];
  },

  'step-review': (a) => [
    check('accurate', v.consent(a.accurate, { what: 'confirm your answers are true' })),
    check('privacy', v.consent(a.privacy, { what: 'confirm you have read the privacy notice' })),
  ],
};

export const checkStep = (stepId, answers, today = new Date()) => RULES[stepId](answers, today);
