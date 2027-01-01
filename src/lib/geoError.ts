// Consistent, graceful messaging for browser geolocation failures. Every
// message points to the fallback (search by city) so "Near me" degrades
// gracefully when the user blocks the prompt or it times out.

export const GEO_UNSUPPORTED =
  "Your browser can't share your location — search by city instead.";

export function geoErrorMessage(err: GeolocationPositionError): string {
  switch (err.code) {
    case err.PERMISSION_DENIED:
      return "Location access is blocked. Allow it in your browser settings, or search by city instead.";
    case err.TIMEOUT:
      return "That took too long — try again, or search by city instead.";
    default:
      return "We couldn't get your location. Try again, or search by city instead.";
  }
}
