# Local demo accounts

Use a disposable local MongoDB instance. Set `NODE_ENV=test` and
`DEMO_MONGO_URI=mongodb://127.0.0.1:27017/gully_cricket_demo_test`, then run
`npm run seed:demo` from the backend directory. Use a separate `MONGO_URI`
or leave it unset for the seeder. The seeder accepts only a loopback URI
with the exact demo database name and no credentials or URI options.

The command prints random passwords for newly created accounts. Keep the
output private. Existing demo accounts, teams, matches and scores remain in
place on repeat runs. To use the demo site, start the backend separately
with `NODE_ENV=test` and `MONGO_URI` pointing to the seeded demo database.
