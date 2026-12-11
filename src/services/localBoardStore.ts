import type {
  CampusNotice,
  ClassroomStatusCheck,
  HackathonJoinRequest,
  HackathonPost,
  LostFoundClaim,
  LostFoundItem,
} from '../types/campus';

const KEYS = {
  notices: 'au_portal_local_notices',
  lostFound: 'au_portal_local_lost_found',
  lostFoundResolved: 'au_portal_local_lf_resolved',
  claims: 'au_portal_local_claims',
  hackathons: 'au_portal_local_hackathons',
  hackathonStatus: 'au_portal_local_hack_status',
  joinRequests: 'au_portal_local_join_requests',
  roomChecks: 'au_portal_local_room_checks',
} as const;

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, val: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(val));
  } catch {
    // ignore storage quota errors
  }
}

export function getLocalNotices(): CampusNotice[] {
  return readJson<CampusNotice[]>(KEYS.notices, []);
}

export function addLocalNotice(notice: CampusNotice): void {
  const existing = getLocalNotices();
  writeJson(KEYS.notices, [notice, ...existing]);
}

export function getLocalLostFound(): LostFoundItem[] {
  const items = readJson<LostFoundItem[]>(KEYS.lostFound, []);
  const resolvedIds = readJson<string[]>(KEYS.lostFoundResolved, []);
  return items.map((item) =>
    resolvedIds.includes(item.id) ? { ...item, status: 'resolved' } : item,
  );
}

export function getResolvedIds(): string[] {
  return readJson<string[]>(KEYS.lostFoundResolved, []);
}

export function addLocalLostFound(item: LostFoundItem): void {
  const existing = readJson<LostFoundItem[]>(KEYS.lostFound, []);
  writeJson(KEYS.lostFound, [item, ...existing]);
}

export function markLocalLostFoundResolved(itemId: string): void {
  const resolved = readJson<string[]>(KEYS.lostFoundResolved, []);
  if (!resolved.includes(itemId)) {
    writeJson(KEYS.lostFoundResolved, [...resolved, itemId]);
  }
}

export function getLocalClaims(itemId: string): LostFoundClaim[] {
  const all = readJson<Record<string, LostFoundClaim[]>>(KEYS.claims, {});
  return all[itemId] || [];
}

export function addLocalClaim(itemId: string, claim: LostFoundClaim): void {
  const all = readJson<Record<string, LostFoundClaim[]>>(KEYS.claims, {});
  all[itemId] = [claim, ...(all[itemId] || [])];
  writeJson(KEYS.claims, all);
}

export function getLocalHackathons(): HackathonPost[] {
  const posts = readJson<HackathonPost[]>(KEYS.hackathons, []);
  const overrides = readJson<
    Record<string, { status: HackathonPost['status']; currentMembers: number }>
  >(KEYS.hackathonStatus, {});
  return posts.map((p) => (overrides[p.id] ? { ...p, ...overrides[p.id] } : p));
}

export function getHackathonStatusOverrides(): Record<
  string,
  { status: HackathonPost['status']; currentMembers: number }
> {
  return readJson<
    Record<string, { status: HackathonPost['status']; currentMembers: number }>
  >(KEYS.hackathonStatus, {});
}

export function addLocalHackathon(post: HackathonPost): void {
  const existing = readJson<HackathonPost[]>(KEYS.hackathons, []);
  writeJson(KEYS.hackathons, [post, ...existing]);
}

export function setLocalHackathonStatus(
  postId: string,
  status: HackathonPost['status'],
  currentMembers: number,
): void {
  const overrides = getHackathonStatusOverrides();
  overrides[postId] = { status, currentMembers };
  writeJson(KEYS.hackathonStatus, overrides);
}

export function getLocalJoinRequests(postId: string): HackathonJoinRequest[] {
  const all = readJson<Record<string, HackathonJoinRequest[]>>(
    KEYS.joinRequests,
    {},
  );
  return all[postId] || [];
}

export function addLocalJoinRequest(
  postId: string,
  req: HackathonJoinRequest,
): void {
  const all = readJson<Record<string, HackathonJoinRequest[]>>(
    KEYS.joinRequests,
    {},
  );
  all[postId] = [req, ...(all[postId] || [])];
  writeJson(KEYS.joinRequests, all);
}

export function getLocalRoomChecks(): ClassroomStatusCheck[] {
  return readJson<ClassroomStatusCheck[]>(KEYS.roomChecks, []);
}

export function addLocalRoomCheck(check: ClassroomStatusCheck): void {
  const existing = getLocalRoomChecks();
  writeJson(KEYS.roomChecks, [check, ...existing]);
}
