// The same, as if today were 10 March 2027.
const real = Date.now;
const shift = Date.parse('2027-03-10T12:00:00Z') - real();
Date.now = () => real() + shift;
await import('./releases-suite.mjs');
