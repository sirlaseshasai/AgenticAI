# Security Specification — Andhra University Campus Portal

## 1. Data Invariants
1. **Identity Integrity**: Every user-authored record (`notices`, `lost_found`, `hackathon_posts`, `classroom_checks`, `claims`, `join_requests`) MUST bind its `authorUid` / `claimantUid` / `applicantUid` / `reporterUid` to `request.auth.uid` on creation, and that ownership field is immutable on updates.
2. **Email Verification Gate**: All authenticated writes require `request.auth.token.email_verified == true`.
3. **PII Isolation**: Email addresses, phone numbers, and roll numbers reside exclusively in `/users/{userId}/private/{docId}` readable only by the owner or verified admin. Public feeds never store raw emails or phone numbers.
4. **Master Gate & Relational Sync**: Subcollections `/lost_found/{itemId}/claims/{claimId}` and `/hackathon_posts/{postId}/join_requests/{requestId}` verify parent existence via `exists(...)` and parent ownership via `get(...)`.
5. **Terminal State Locking**: Once a `lost_found` item transitions to `status == 'resolved'` or a `hackathon_posts` doc transitions to `status == 'closed'`, non-admin updates and new claims/join requests are blocked.
6. **Temporal Integrity**: All `createdAt` fields must equal `request.time` on creation and remain immutable; `updatedAt` must equal `request.time` on both creation and update.
7. **Strict Query Enforcement**: All `allow list` rules explicitly evaluate `resource.data` (`visibility == 'campus'` for public campus boards, or `claimantUid`/`applicantUid`/parent-owner for private subcollections). No blanket `allow list: if isSignedIn()`.

## 2. Dirty Dozen Adversarial Payloads
1. **Shadow Update (`isVerified: true` on Lost & Found)**: Fails `keys().hasOnly(...)` / `affectedKeys().hasOnly(...)`.
2. **Identity Spoofing (`authorUid: "other_user"`)**: Fails `incoming().authorUid == request.auth.uid`.
3. **Unverified Email Write (`email_verified: false`)**: Fails `isVerifiedUser()`.
4. **Admin Email Spoof (`email: "sirlaseshasai@gmail.com", email_verified: false`)**: Fails `request.auth.token.email_verified == true` inside `isAdmin()`.
5. **Non-Admin Official Exam Notice (`category: "Exam Notice"` by normal student)**: Fails `isAdmin()` check for official categories and `isPinned == true`.
6. **PII Leak Read (`GET /users/victim/private/contact` by attacker)**: Fails `isOwner(userId) || isAdmin()`.
7. **Users Directory Scrape (`LIST /users`)**: Fails because `allow list: if false;` on `/users`.
8. **Post-Resolution Mutation (`UPDATE /lost_found/item` when `existing().status == 'resolved'`)**: Fails terminal state lock.
9. **Orphan Claim Injection (`CREATE /lost_found/fake_id/claims/c1`)**: Fails `exists(/databases/$(database)/documents/lost_found/fake_id)`.
10. **Path ID Poisoning (`CREATE /notices/<200-char-invalid-id>`)**: Fails `isValidId(noticeId)`.
11. **Value Poisoning (`UPDATE hackathon_posts` with `teamSizeTarget: 999` or 5KB description)**: Fails `isValidHackathonPost(incoming())`.
12. **Client-Delegated List Bypass (`LIST /lost_found` without `where('visibility', '==', 'campus')`)**: Fails `allow list: if resource.data.visibility == 'campus'`.
