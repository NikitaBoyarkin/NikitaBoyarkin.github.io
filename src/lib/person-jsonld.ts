// One identity for every JSON-LD `Person` node on the site.
//
// Before 2026-12 `Base.astro` emitted a `Person` with `@id` and three `sameAs`
// links, while the three homepage twins each redeclared a `Person` without
// `@id` and with only two `sameAs` links. Crawlers saw two entities for one
// person and rich results disagreed about the social profiles. Both sides now
// import the same id, image and link list; only the localized `jobTitle` and
// the page's own `url` vary.

export const PERSON_SITE_URL = 'https://nikitaboyarkin.github.io';
export const PERSON_ID = `${PERSON_SITE_URL}/#person`;
export const WEBSITE_ID = `${PERSON_SITE_URL}/#website`;
export const PERSON_IMAGE = `${PERSON_SITE_URL}/images/00_profile.jpg`;
export const PERSON_SAME_AS = [
  'https://github.com/NikitaBoyarkin',
  'https://www.linkedin.com/in/nikita-boyarkin',
  'https://t.me/lofinibo',
] as const;

/** Homepage `Person` node shared by `/`, `/en/` and `/fr/`. */
export function personJsonLd(localeUrl: string, jobTitle: string) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': PERSON_ID,
    name: 'Nikita Boyarkin',
    url: localeUrl,
    image: PERSON_IMAGE,
    jobTitle,
    sameAs: [...PERSON_SAME_AS],
    hasOccupation: { '@type': 'Occupation', name: jobTitle },
    alumniOf: { '@type': 'CollegeOrUniversity', name: 'UMC' },
    knowsAbout: [
      'A/B testing',
      'Product analytics',
      'Retention analysis',
      'Customer segmentation (RFM)',
      'SQL',
      'Python',
      'Data visualization',
    ],
    speakable: { '@type': 'SpeakableSpecification', cssSelector: ['h1'] },
  };
}
