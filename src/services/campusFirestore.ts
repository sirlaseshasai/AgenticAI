import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  FIELD_LIMITS,
  type ClassroomOccupancyStatus,
  type ClassroomStatusCheck,
  type HackathonJoinRequest,
  type HackathonMode,
  type HackathonPost,
  type LostFoundCategory,
  type LostFoundClaim,
  type LostFoundItem,
  type CampusNotice,
  type NoticeCategory,
} from '../types/campus';

function clamp(val: string, maxLen: number): string {
  return val.trim().slice(0, maxLen);
}

function sortByCreatedDesc<T extends { createdAt?: { toMillis?: () => number } }>(
  items: T[],
): T[] {
  return [...items].sort((a, b) => {
    const ta = a.createdAt?.toMillis ? a.createdAt.toMillis() : 0;
    const tb = b.createdAt?.toMillis ? b.createdAt.toMillis() : 0;
    return tb - ta;
  });
}

// ---------------------------------------------------------------------------
// Notices & Campus Updates
// ---------------------------------------------------------------------------
export async function fetchCampusNotices(): Promise<CampusNotice[]> {
  const path = 'notices';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<CampusNotice, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createCampusNotice(input: {
  title: string;
  summary: string;
  body: string;
  category: NoticeCategory;
  department: string;
  referenceCode?: string;
  isPinned: boolean;
  authorUid: string;
  authorName: string;
}): Promise<string> {
  const path = 'notices';
  const payload: Record<string, unknown> = {
    title: clamp(input.title, FIELD_LIMITS.noticeTitle.max),
    summary: clamp(input.summary, FIELD_LIMITS.noticeSummary.max),
    body: clamp(input.body, FIELD_LIMITS.noticeBody.max),
    category: input.category,
    department: clamp(input.department, FIELD_LIMITS.department.max),
    isPinned: input.isPinned,
    visibility: 'campus',
    authorUid: input.authorUid,
    authorName: clamp(input.authorName, FIELD_LIMITS.displayName.max),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (input.referenceCode && input.referenceCode.trim().length >= 2) {
    payload.referenceCode = clamp(
      input.referenceCode,
      FIELD_LIMITS.referenceCode.max,
    );
  }
  try {
    const ref = await addDoc(collection(db, path), payload);
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleNoticePin(
  noticeId: string,
  isPinned: boolean,
): Promise<void> {
  const path = `notices/${noticeId}`;
  try {
    await updateDoc(doc(db, 'notices', noticeId), {
      isPinned,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteCampusNotice(noticeId: string): Promise<void> {
  const path = `notices/${noticeId}`;
  try {
    await deleteDoc(doc(db, 'notices', noticeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// ---------------------------------------------------------------------------
// Lost & Found + Handover Claims
// ---------------------------------------------------------------------------
export async function fetchLostFoundItems(): Promise<LostFoundItem[]> {
  const path = 'lost_found';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LostFoundItem, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLostFoundItem(input: {
  title: string;
  description: string;
  itemType: 'lost' | 'found';
  category: LostFoundCategory;
  buildingName: string;
  locationNote: string;
  dateOccurred: string;
  authorUid: string;
  authorName: string;
  authorDepartment: string;
}): Promise<string> {
  const path = 'lost_found';
  try {
    const ref = await addDoc(collection(db, path), {
      title: clamp(input.title, FIELD_LIMITS.lostTitle.max),
      description: clamp(input.description, FIELD_LIMITS.lostDescription.max),
      itemType: input.itemType,
      category: input.category,
      buildingName: clamp(input.buildingName, FIELD_LIMITS.buildingName.max),
      locationNote: clamp(input.locationNote, FIELD_LIMITS.locationNote.max),
      dateOccurred: clamp(input.dateOccurred, FIELD_LIMITS.dateOccurred.max),
      status: 'open',
      visibility: 'campus',
      authorUid: input.authorUid,
      authorName: clamp(input.authorName, FIELD_LIMITS.displayName.max),
      authorDepartment: clamp(input.authorDepartment, FIELD_LIMITS.department.max),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function resolveLostFoundItem(itemId: string): Promise<void> {
  const path = `lost_found/${itemId}`;
  try {
    await updateDoc(doc(db, 'lost_found', itemId), {
      status: 'resolved',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteLostFoundItem(itemId: string): Promise<void> {
  const path = `lost_found/${itemId}`;
  try {
    await deleteDoc(doc(db, 'lost_found', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchClaimsForItem(
  itemId: string,
  currentUid: string,
  isItemOwner: boolean,
  isAdmin: boolean,
): Promise<LostFoundClaim[]> {
  const path = `lost_found/${itemId}/claims`;
  try {
    const colRef = collection(db, 'lost_found', itemId, 'claims');
    const q =
      isItemOwner || isAdmin
        ? query(colRef, orderBy('createdAt', 'desc'), limit(25))
        : query(colRef, where('claimantUid', '==', currentUid), limit(10));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<LostFoundClaim, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createLostFoundClaim(input: {
  itemId: string;
  claimantUid: string;
  claimantName: string;
  claimantDepartment: string;
  note: string;
  contactMethod: string;
}): Promise<string> {
  const path = `lost_found/${input.itemId}/claims`;
  try {
    const ref = await addDoc(
      collection(db, 'lost_found', input.itemId, 'claims'),
      {
        itemId: input.itemId,
        claimantUid: input.claimantUid,
        claimantName: clamp(input.claimantName, FIELD_LIMITS.displayName.max),
        claimantDepartment: clamp(
          input.claimantDepartment,
          FIELD_LIMITS.department.max,
        ),
        note: clamp(input.note, FIELD_LIMITS.claimNote.max),
        contactMethod: clamp(
          input.contactMethod,
          FIELD_LIMITS.contactMethod.max,
        ),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateClaimStatus(
  itemId: string,
  claimId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  const path = `lost_found/${itemId}/claims/${claimId}`;
  try {
    await updateDoc(doc(db, 'lost_found', itemId, 'claims', claimId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Hackathon Partner Finder
// ---------------------------------------------------------------------------
export async function fetchHackathonPosts(): Promise<HackathonPost[]> {
  const path = 'hackathon_posts';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'campus'),
      limit(40),
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HackathonPost, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHackathonPost(input: {
  title: string;
  hackathonName: string;
  hackathonDate: string;
  description: string;
  neededRoles: string[];
  techStack: string[];
  teamSizeTarget: number;
  currentMembers: number;
  mode: HackathonMode;
  authorUid: string;
  authorName: string;
  authorDepartment: string;
}): Promise<string> {
  const path = 'hackathon_posts';
  const target = Math.min(6, Math.max(2, Math.round(input.teamSizeTarget)));
  const current = Math.min(target, Math.max(1, Math.round(input.currentMembers)));
  const roles = input.neededRoles
    .map((r) => clamp(r, 48))
    .filter((r) => r.length >= 1)
    .slice(0, 6);
  const stack = input.techStack
    .map((s) => clamp(s, 36))
    .filter((s) => s.length >= 1)
    .slice(0, 8);

  try {
    const ref = await addDoc(collection(db, path), {
      title: clamp(input.title, FIELD_LIMITS.hackTitle.max),
      hackathonName: clamp(input.hackathonName, FIELD_LIMITS.hackathonName.max),
      hackathonDate: clamp(input.hackathonDate, FIELD_LIMITS.hackathonDate.max),
      description: clamp(input.description, FIELD_LIMITS.hackDescription.max),
      neededRoles: roles.length > 0 ? roles : ['Full-Stack Developer'],
      techStack: stack.length > 0 ? stack : ['TypeScript'],
      teamSizeTarget: target,
      currentMembers: current,
      mode: input.mode,
      status: 'recruiting',
      visibility: 'campus',
      authorUid: input.authorUid,
      authorName: clamp(input.authorName, FIELD_LIMITS.displayName.max),
      authorDepartment: clamp(input.authorDepartment, FIELD_LIMITS.department.max),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateHackathonPostStatus(
  postId: string,
  status: 'recruiting' | 'full' | 'closed',
  currentMembers: number,
): Promise<void> {
  const path = `hackathon_posts/${postId}`;
  try {
    await updateDoc(doc(db, 'hackathon_posts', postId), {
      status,
      currentMembers,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteHackathonPost(postId: string): Promise<void> {
  const path = `hackathon_posts/${postId}`;
  try {
    await deleteDoc(doc(db, 'hackathon_posts', postId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchJoinRequestsForPost(
  postId: string,
  currentUid: string,
  isPostOwner: boolean,
  isAdmin: boolean,
): Promise<HackathonJoinRequest[]> {
  const path = `hackathon_posts/${postId}/join_requests`;
  try {
    const colRef = collection(db, 'hackathon_posts', postId, 'join_requests');
    const q =
      isPostOwner || isAdmin
        ? query(colRef, orderBy('createdAt', 'desc'), limit(25))
        : query(colRef, where('applicantUid', '==', currentUid), limit(10));
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<HackathonJoinRequest, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createHackathonJoinRequest(input: {
  postId: string;
  applicantUid: string;
  applicantName: string;
  applicantDepartment: string;
  roleOffered: string;
  pitch: string;
  contactHandle: string;
}): Promise<string> {
  const path = `hackathon_posts/${input.postId}/join_requests`;
  try {
    const ref = await addDoc(
      collection(db, 'hackathon_posts', input.postId, 'join_requests'),
      {
        postId: input.postId,
        applicantUid: input.applicantUid,
        applicantName: clamp(input.applicantName, FIELD_LIMITS.displayName.max),
        applicantDepartment: clamp(
          input.applicantDepartment,
          FIELD_LIMITS.department.max,
        ),
        roleOffered: clamp(input.roleOffered, FIELD_LIMITS.roleOffered.max),
        pitch: clamp(input.pitch, FIELD_LIMITS.pitch.max),
        contactHandle: clamp(
          input.contactHandle,
          FIELD_LIMITS.contactMethod.max,
        ),
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
    );
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateJoinRequestStatus(
  postId: string,
  requestId: string,
  status: 'accepted' | 'declined',
): Promise<void> {
  const path = `hackathon_posts/${postId}/join_requests/${requestId}`;
  try {
    await updateDoc(
      doc(db, 'hackathon_posts', postId, 'join_requests', requestId),
      {
        status,
        updatedAt: serverTimestamp(),
      },
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// ---------------------------------------------------------------------------
// Classroom Live Occupancy Check-Ins
// ---------------------------------------------------------------------------
export async function fetchClassroomChecks(): Promise<ClassroomStatusCheck[]> {
  const path = 'classroom_checks';
  try {
    const q = query(
      collection(db, path),
      where('visibility', '==', 'campus'),
      limit(30),
    );
    const snap = await getDocs(q);
    return sortByCreatedDesc(
      snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ClassroomStatusCheck, 'id'>),
      })),
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createClassroomCheck(input: {
  roomCode: string;
  buildingName: string;
  occupancyStatus: ClassroomOccupancyStatus;
  note: string;
  reporterUid: string;
  reporterName: string;
}): Promise<string> {
  const path = 'classroom_checks';
  try {
    const ref = await addDoc(collection(db, path), {
      roomCode: clamp(input.roomCode, 32),
      buildingName: clamp(input.buildingName, FIELD_LIMITS.buildingName.max),
      occupancyStatus: input.occupancyStatus,
      note: clamp(input.note, FIELD_LIMITS.roomCheckNote.max),
      visibility: 'campus',
      reporterUid: input.reporterUid,
      reporterName: clamp(input.reporterName, FIELD_LIMITS.displayName.max),
      createdAt: serverTimestamp(),
    });
    return ref.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

// ---------------------------------------------------------------------------
// Explicit One-Time Starter Campus Board Seeding (Admin Only, <= 10 docs)
// ---------------------------------------------------------------------------
export async function seedStarterCampusBoard(
  adminUid: string,
  adminName: string,
): Promise<void> {
  await Promise.all([
    createCampusNotice({
      title: 'B.Tech & M.Tech Odd Semester Examination Timetable Released',
      summary:
        'AUCE Examination Cell has published the final end-semester schedule for all engineering branches starting December 21.',
      body: 'Students enrolled in 2nd, 3rd, and 4th Year B.Tech and M.Tech programmes under Andhra University College of Engineering (Autonomous) are informed that theory examinations will run from 09:30 to 12:30 in the AUCE Main Block and CSE/ECE wings. Hall tickets can be collected through department coordinators two days prior to the first paper.',
      category: 'Exam Notice',
      department: 'AU Examination Cell & Administration',
      referenceCode: 'AU/EXAM/2026-412',
      isPinned: true,
      authorUid: adminUid,
      authorName: adminName,
    }),
    createCampusNotice({
      title: 'Dr. V.S. Krishna Library Extended Hours During Exam Weeks',
      summary:
        'Central library reading halls will stay open until 23:30 with additional digital journal terminals enabled.',
      body: 'To support students preparing for end-semester examinations and GATE mock tests, Dr. V.S. Krishna Memorial Library reading rooms (Ground & 2nd Floor) will operate from 07:30 to 23:30 on all working days and Sundays through January 10. Carry your valid AU student ID card for evening entry.',
      category: 'Campus Update',
      department: 'College of Science & Technology',
      referenceCode: 'AU/LIB/2026-089',
      isPinned: true,
      authorUid: adminUid,
      authorName: adminName,
    }),
    createCampusNotice({
      title: 'a-hub Coastal Tech & Smart Campus Hackathon Orientation',
      summary:
        'Team formation and mentor pairing session at AU Innovation & Incubation Hub this Friday at 16:00.',
      body: 'Students looking for partners across CSE, ECE, Mechanical, and Design are invited to the a-hub Sprint Hall on Friday at 16:00. Problem statements cover coastal climate resilience, campus transit routing, and assistive health hardware.',
      category: 'Event',
      department: 'Computer Science & Systems Engineering',
      referenceCode: 'AHUB/HACK/2026-14',
      isPinned: false,
      authorUid: adminUid,
      authorName: adminName,
    }),
    createCampusNotice({
      title: 'Campus Placement Drive: Embedded & Cloud Engineering Tracks',
      summary:
        'Pre-placement talk and aptitude screening scheduled in AUCE Seminar Hall SH1 for final-year students.',
      body: 'Eligible 4th Year B.Tech and MCA candidates registered with the AU Training & Placement Cell must report to AUCE-SH1 by 09:00 in formal attire with two printed resumes and university ID.',
      category: 'Placement',
      department: 'AU Examination Cell & Administration',
      referenceCode: 'AU/TPC/2026-204',
      isPinned: false,
      authorUid: adminUid,
      authorName: adminName,
    }),
    createLostFoundItem({
      title: 'Blue Casio fx-991EX Scientific Calculator',
      description:
        'Left on the third-row desk after the morning Engineering Mathematics lecture. Has a small white sticker with initials "K.S." on the back cover.',
      itemType: 'lost',
      category: 'Electronics',
      buildingName: 'AUCE Main Block',
      locationNote: 'Room AUCE-G08, 3rd row near window',
      dateOccurred: '2026-12-10',
      authorUid: adminUid,
      authorName: adminName,
      authorDepartment: 'Mechanical Engineering',
    }),
    createLostFoundItem({
      title: 'AU Student ID Card & Library Pass Lanyard',
      description:
        'Found near the granite steps outside Dr. V.S. Krishna Library entrance. Kept safely at the Student Plaza Lost & Found counter.',
      itemType: 'found',
      category: 'ID & Cards',
      buildingName: 'Dr. V.S. Krishna Memorial Library',
      locationNote: 'Main courtyard steps, handed to Student Plaza desk',
      dateOccurred: '2026-12-10',
      authorUid: adminUid,
      authorName: adminName,
      authorDepartment: 'Computer Science & Systems Engineering',
    }),
    createHackathonPost({
      title: 'Need ML & Embedded Hardware Teammates for Smart Coast Track',
      hackathonName: 'AU Coastal Innovation Challenge 2026',
      hackathonDate: '2026-12-19',
      description:
        'Building an edge-AI buoy alert dashboard for Visakhapatnam fishermen using LoRaWAN telemetry and React/TypeScript mapping. Two CSE students already onboard; looking for an ECE hardware prototyper and a UI designer.',
      neededRoles: ['ECE / IoT Hardware', 'UI/UX Designer'],
      techStack: ['React', 'ESP32', 'LoRaWAN', 'Python'],
      teamSizeTarget: 4,
      currentMembers: 2,
      mode: 'On-Campus',
      authorUid: adminUid,
      authorName: adminName,
      authorDepartment: 'Computer Science & Systems Engineering',
    }),
    createHackathonPost({
      title: 'Seeking Backend & Flutter Developer for Campus Accessibility App',
      hackathonName: 'Smart India Hackathon Internal Prelims',
      hackathonDate: '2026-12-27',
      description:
        'Creating an indoor step-free routing and voice navigation companion for large university campuses like AU Waltair. Pitch deck and Figma wireframes are ready.',
      neededRoles: ['Backend Engineer', 'Mobile Developer'],
      techStack: ['Firebase', 'Flutter', 'Node.js', 'TypeScript'],
      teamSizeTarget: 5,
      currentMembers: 3,
      mode: 'Hybrid',
      authorUid: adminUid,
      authorName: adminName,
      authorDepartment: 'Information Technology & Computer Applications',
    }),
  ]);
}
