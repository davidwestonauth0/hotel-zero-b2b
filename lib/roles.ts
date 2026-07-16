/** Namespace for custom Auth0 token claims. Must match the Action below. */
export const ROLES_CLAIM = "https://app/roles"

/**
 * Auth0 Action — add to the "Login / Post Login" flow in the Auth0 dashboard:
 *
 * exports.onExecutePostLogin = async (event, api) => {
 *   const roles = event.authorization?.roles ?? [];
 *   api.idToken.setCustomClaim("https://app/roles", roles);
 *   api.accessToken.setCustomClaim("https://app/roles", roles);
 * };
 *
 * event.authorization.roles reflects org-level roles when the user logs in
 * via an organization, so no Management API call is needed in the Action.
 */
