// Security verification spec for Dirty Dozen adversarial payloads against firestore.rules.
// Intended for execution with @firebase/rules-unit-testing against Firestore Emulator.
export const dirtyDozenPayloads = [
  { name: '1. Unauthenticated create on pecas', collection: 'pecas', auth: null },
  { name: '2. Non-admin authenticated create on pecas', collection: 'pecas', auth: { uid: 'cust1', email: 'cliente@example.com', email_verified: true } },
  { name: '3. Unverified admin email spoof', collection: 'pecas', auth: { uid: 'spoof1', email: 'denisejesusdasilva1988@gmail.com', email_verified: false } },
  { name: '4. Self-assigned admin escalation', collection: 'admins', auth: { uid: 'attacker1', email: 'attacker@example.com', email_verified: true } },
  { name: '5. Shadow ghost field injection', collection: 'pecas', payloadExtra: { isFeaturedHack: true } },
  { name: '6. Invalid category enum', collection: 'pecas', payloadOverride: { category: 'eletronicos' } },
  { name: '7. Empty media array', collection: 'pecas', payloadOverride: { media: [] } },
  { name: '8. Oversized media array (>15)', collection: 'pecas', payloadOverride: { mediaCount: 16 } },
  { name: '9. Client-spoofed createdAt timestamp', collection: 'pecas', payloadOverride: { createdAt: '2020-01-01T00:00:00Z' } },
  { name: '10. Immutable ownerId tampering on update', collection: 'pecas', updateOverride: { ownerId: 'otherUid' } },
  { name: '11. Document ID poisoning', collection: 'pecas', docId: 'bad$id!@#' },
  { name: '12. Public read on admins collection', collection: 'admins', op: 'get', auth: null }
];
