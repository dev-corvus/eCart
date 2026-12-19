# eCart Firestore Security Specification (Phase 0 TDD)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` holds `email` and is readable/writable strictly by `request.auth.uid == userId`. `/usernames/{usernameLower}` and `/emailHashes/{emailHash}` never contain email strings.
2. **Unique Ownership & Spoofing Prevention**: All `uid`, `ownerId`, `requesterId`, `addedByUid`, and `createdByUid` fields must match `request.auth.uid` on creation and remain immutable on updates.
3. **Master Gate Membership**: Subcollections (`/members`, `/categories`, `/items`, `/recipes`) verify membership on the parent `/spaces/{spaceId}` document via `get()` on `get`/`create`/`update`/`delete`, and enforce `request.auth.uid in resource.data.memberIds` directly on `list` without `get()`.
4. **Strict Keys & Schema Boundaries**: Every `create` checks `hasAll` + `hasOnly` and exact string size/regex constraints. Every `update` validates via `isValid[Entity]` and partitions allowed mutations with `affectedKeys().hasOnly(...)`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`, and `createdAt` is immutable on updates.

## 2. Adversarial "Dirty Dozen" Payloads (Must Return PERMISSION_DENIED)
1. **Unauthenticated read on `/users/{uid}`**: `request.auth == null` -> Denied by master catch-all & `isSignedIn()`.
2. **PII scrape by another signed-in user**: User B reads `/users/userA` -> Denied (`isOwner(userId)`).
3. **Shadow field injection on `/users/{uid}`**: `create` with extra field `isAdmin: true` -> Denied (`keys().hasOnly(...)`).
4. **Username hijacking**: User B overwrites `/usernames/ana` belonging to `uid: userA` -> Denied (`existing().uid == request.auth.uid`).
5. **Email hash listing/scraping**: User A runs `list` query on `/emailHashes` -> Denied (`allow list: if false;`).
6. **Self-friendship or forged requester**: User A creates `/friendships/a_b` with `requesterId: userB` -> Denied (`incoming().requesterId == request.auth.uid`).
7. **Auto-accepting own friend invite**: User A creates friendship with `status: 'accepted'` -> Denied (`incoming().status == 'pending'`).
8. **Requester forcing acceptance**: Requester updates friendship from `pending` to `accepted` -> Denied (only `recipientId` can transition `pending -> accepted`).
9. **Non-member reading space items**: Outsider User C queries `/spaces/space1/items` -> Denied (`request.auth.uid in resource.data.memberIds`).
10. **Member hijacking space ownership**: Non-owner friend updates `/spaces/space1` `ownerId` -> Denied (`incoming().ownerId == existing().ownerId`).
11. **Oversized string / ID poisoning**: Create item with 500-char `name` or invalid `itemId` with `/` or `..` -> Denied (`isValidId` and `.size() <= 80`).
12. **Client-forged timestamp**: Create item with `createdAt: "2020-01-01"` instead of `serverTimestamp()` -> Denied (`incoming().createdAt == request.time`).
