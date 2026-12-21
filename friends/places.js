// Where I've Been: edit these lists to shade the maps on the friends page.
// Countries use 3-letter codes (USA, DEU, JPN...; Palestine is PSX). States use 2-letter postal codes (DC and PR included).
// "lived" places are shaded darkest, "passed" (passing through) lightest; everything else listed is "visited".
// Every place listed counts toward the totals, except the ones in notCounted.
// Cities lived in are drawn as stars by tools/make-friends-map.py (list there).
window.PLACES = {
  countries: ['USA', 'CAN', 'MEX', 'COL', 'ESP', 'FRA', 'BEL', 'LUX', 'DEU', 'TUR', 'ISR', 'PSX', 'SAU', 'KWT', 'QAT', 'ARE',
    'DJI', 'AFG', 'IND', 'BTN', 'CHN', 'HKG', 'JPN', 'IDN', 'AUS', 'NZL'],
  livedCountries: ['USA'],
  passedCountries: ['IRL', 'GBR', 'ITA', 'BGR', 'NPL'],
  // Every state but Alaska, Montana and North Dakota, plus DC and Puerto Rico
  states: ['AL', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN', 'IA', 'KS', 'KY', 'LA', 'ME', 'MD',
    'MA', 'MI', 'MN', 'MS', 'MO', 'NE', 'NV', 'NH', 'NJ', 'NM', 'NY', 'NC', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD',
    'TN', 'TX', 'UT', 'VT', 'VA', 'WA', 'WV', 'WI', 'WY', 'DC', 'PR'],
  livedStates: ['WI', 'DC', 'FL', 'AZ', 'MA', 'TX'],
  passedStates: ['SC'],
  // Shown on the map like the place they belong to, and left out of the lists and totals
  partOf: { PRI: 'USA' },
  notCounted: ['HKG', 'DC', 'PR'],
};
