const { veerapayAgent } = require('./services/veerapayAgent');
console.log('Agent Methods:', Object.getOwnPropertyNames(Object.getPrototypeOf(veerapayAgent)));
console.log('Agent Keys:', Object.keys(veerapayAgent));
process.exit(0);
