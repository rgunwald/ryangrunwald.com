// Where I've Been: edit these lists to shade the maps on the friends page.
// Countries use 3-letter codes (USA, DEU, JPN...; Palestine is PSX). Puerto Rico is drawn as part of the US on the world map. States use 2-letter postal codes (DC and PR included).
// "lived" places are shaded darkest, "passed" (passing through) lightest; everything else listed is "visited".
// Every place listed counts toward the totals, except the ones in notCounted.
// Cities lived in are drawn as stars by tools/make-friends-map.py (list there).
window.PLACES = {
  countries: ['USA', 'CAN', 'MEX', 'COL', 'ESP', 'FRA', 'BEL', 'LUX', 'CHE', 'DEU', 'TUR', 'ISR', 'PSX', 'SAU', 'KWT', 'QAT', 'ARE',
    'DJI', 'AFG', 'IND', 'BTN', 'CHN', 'HKG', 'JPN', 'IDN', 'AUS', 'NZL'],
  livedCountries: ['USA'],  // shown as "Home" on the world map
  passedCountries: ['IRL', 'GBR', 'ITA', 'GRC', 'BGR', 'NPL'],
  // Every state but Alaska, Montana and North Dakota, plus DC and Puerto Rico
  states: ['AL', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD',
    'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC', 'PR'],
  livedStates: ['WI', 'DC', 'FL', 'AZ', 'MA', 'TX'],
  passedStates: ['SC'],
  // Dots for tiny places that should sit on top when they overlap others
  frontDots: ['ISR'],
  // Tiny places that get no dot (still shaded, and shown when zoomed in)
  noDots: ['PSX'],
  notCounted: ['HKG', 'DC', 'PR'],
};

// "So far this year" counter on the friends page. Leave a value as null to show a dash.
window.YEAR = {
  year: 2026,
  miles: null,      // miles run/ridden (Strava)
  flights: null,
  countries: null,  // countries visited this year
  states: null,     // states visited this year
  workouts: null,   // workouts logged (Hevy)
};

// Profile song: put the audio file in friends/ and set its name here (null = no song yet).
window.SONG = { file: null, title: 'Placeholder song', artist: 'Artist' };
