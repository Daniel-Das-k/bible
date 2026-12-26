// Accounts are off in v1, so the build must not ask Apple for the Sign in with Apple capability.
// expo-apple-authentication stays installed (app/sign-in.tsx and lib/auth.tsx import it), but its
// autolinked config plugin adds the entitlement; this removes it again. Delete this plugin from
// app.json when accounts come back.
const { withEntitlementsPlist } = require('expo/config-plugins');

module.exports = function withoutAppleSignIn(config) {
  return withEntitlementsPlist(config, (c) => {
    delete c.modResults['com.apple.developer.applesignin'];
    return c;
  });
};
