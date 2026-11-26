const demoDatabase = 'gully_cricket_demo_test';
const isDemoDatabase = (uri) =>
  typeof uri === 'string' && /^mongodb:\/\/(?:127\.0\.0\.1|localhost)(?::[0-9]{1,5})?\/gully_cricket_demo_test$/.test(uri);
const demoEnabled = () => process.env.NODE_ENV === 'test' && isDemoDatabase(process.env.MONGO_URI);
const isDemoAccount = (user) => ['101', '102', '103', '104'].includes(user.phone) &&
  ['Demo Tester', 'Demo Spectator', 'Demo Host', 'Demo Admin'].includes(user.name);

module.exports = { demoDatabase, isDemoDatabase, demoEnabled, isDemoAccount };
