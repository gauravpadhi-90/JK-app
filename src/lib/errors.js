// Plain words for the errors a family is likely to meet while setting up.
export function errorHint(e) {
  const code = (e && (e.code || '')) + '';
  const msg = (e && e.message) || String(e || '');
  if (/admin-restricted-operation|operation-not-allowed/.test(code)) {
    return 'Anonymous sign-in is switched off in Firebase (Security › Authentication › Sign-in method › Anonymous).';
  }
  if (/permission-denied/.test(code) || /insufficient permissions/i.test(msg)) {
    return 'The Firestore safety rules are not published yet (Firestore › Rules › Publish).';
  }
  if (/does not exist|NOT_FOUND/i.test(msg) && /database/i.test(msg)) {
    return 'The Firestore database is not created yet (Databases › Firestore › Create database).';
  }
  if (/network-request-failed|unavailable/.test(code) || /network|offline|Failed to fetch/i.test(msg)) {
    return 'No internet connection.';
  }
  return code ? `Error: ${code}` : msg.slice(0, 120);
}
