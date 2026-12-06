// Immutable ordinary-build behavior. No endpoint, environment override or URL switch.
export async function requestContext() {
  return Object.freeze({enabled:false, policyVersion:null, send:null});
}
