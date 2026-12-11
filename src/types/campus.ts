import type { Timestamp } from 'firebase/firestore';

export type PortalTab =
  | 'overview'
  | 'notices'
  | 'lost-found'
  | 'classrooms'
  | 'campus-map'
  | 'hackathons';

export const YEAR_OF_STUDY_OPTIONS = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'PG / PhD',
  'Faculty / Staff',
] as const;

export type YearOfStudy = (typeof YEAR_OF_STUDY_OPTIONS)[number];

export const NOTICE_CATEGORIES = [
  'Exam Notice',
  'Academic',
  'Campus Update',
  'Event',
  'Placement',
] as const;

export type NoticeCategory = (typeof NOTICE_CATEGORIES)[number];

export const LOST_FOUND_CATEGORIES = [
  'ID & Cards',
  'Electronics',
  'Books & Notes',
  'Keys & Accessories',
  'Other',
] as const;

export type LostFoundCategory = (typeof LOST_FOUND_CATEGORIES)[number];

export const HACKATHON_MODES = ['On-Campus', 'Online', 'Hybrid'] as const;
export type HackathonMode = (typeof HACKATHON_MODES)[number];

export const CLASSROOM_OCCUPANCY_STATUSES = [
  'Available',
  'In Session',
  'Lab Reserved',
  'Maintenance',
] as const;

export type ClassroomOccupancyStatus =
  (typeof CLASSROOM_OCCUPANCY_STATUSES)[number];

export const AU_DEPARTMENTS = [
  'Computer Science & Systems Engineering',
  'Electronics & Communication Engineering',
  'Electrical Engineering',
  'Mechanical Engineering',
  'Civil Engineering',
  'Chemical Engineering',
  'Information Technology & Computer Applications',
  'Marine Engineering & Naval Architecture',
  'College of Science & Technology',
  'College of Arts & Commerce',
  'Dr. B.R. Ambedkar College of Law',
  'AU Examination Cell & Administration',
] as const;

export const FIELD_LIMITS = {
  displayName: { min: 2, max: 80 },
  department: { min: 2, max: 80 },
  noticeTitle: { min: 4, max: 140 },
  noticeSummary: { min: 8, max: 280 },
  noticeBody: { min: 10, max: 2400 },
  referenceCode: { min: 2, max: 40 },
  lostTitle: { min: 3, max: 120 },
  lostDescription: { min: 8, max: 800 },
  buildingName: { min: 2, max: 80 },
  locationNote: { min: 2, max: 140 },
  dateOccurred: { min: 4, max: 24 },
  claimNote: { min: 6, max: 500 },
  contactMethod: { min: 3, max: 120 },
  hackTitle: { min: 4, max: 120 },
  hackathonName: { min: 3, max: 100 },
  hackathonDate: { min: 4, max: 32 },
  hackDescription: { min: 10, max: 800 },
  roleOffered: { min: 2, max: 60 },
  pitch: { min: 8, max: 500 },
  roomCheckNote: { min: 3, max: 160 },
} as const;

export interface UserProfile {
  uid: string;
  displayName: string;
  department: string;
  yearOfStudy: YearOfStudy;
  skills?: string[];
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface UserPrivateInfo {
  uid: string;
  email: string;
  rollNumber?: string;
  phone?: string;
  updatedAt?: Timestamp;
}

export interface CampusNotice {
  id: string;
  title: string;
  summary: string;
  body: string;
  category: NoticeCategory;
  department: string;
  referenceCode?: string;
  isPinned: boolean;
  visibility: 'campus';
  authorUid: string;
  authorName: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LostFoundItem {
  id: string;
  title: string;
  description: string;
  itemType: 'lost' | 'found';
  category: LostFoundCategory;
  buildingName: string;
  locationNote: string;
  dateOccurred: string;
  status: 'open' | 'resolved';
  visibility: 'campus';
  authorUid: string;
  authorName: string;
  authorDepartment: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface LostFoundClaim {
  id: string;
  itemId: string;
  claimantUid: string;
  claimantName: string;
  claimantDepartment: string;
  note: string;
  contactMethod: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HackathonPost {
  id: string;
  title: string;
  hackathonName: string;
  hackathonDate: string;
  description: string;
  neededRoles: string[];
  techStack: string[];
  teamSizeTarget: number;
  currentMembers: number;
  mode: HackathonMode;
  status: 'recruiting' | 'full' | 'closed';
  visibility: 'campus';
  authorUid: string;
  authorName: string;
  authorDepartment: string;
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface HackathonJoinRequest {
  id: string;
  postId: string;
  applicantUid: string;
  applicantName: string;
  applicantDepartment: string;
  roleOffered: string;
  pitch: string;
  contactHandle: string;
  status: 'pending' | 'accepted' | 'declined';
  createdAt?: Timestamp;
  updatedAt?: Timestamp;
}

export interface ClassroomStatusCheck {
  id: string;
  roomCode: string;
  buildingName: string;
  occupancyStatus: ClassroomOccupancyStatus;
  note: string;
  visibility: 'campus';
  reporterUid: string;
  reporterName: string;
  createdAt?: Timestamp;
}

export interface CampusBuilding {
  id: string;
  name: string;
  shortName: string;
  campusZone: 'Engineering Campus (South)' | 'Arts & Science (North)' | 'Student Life & Sports';
  established: string;
  description: string;
  facilities: string[];
  hours: string;
  walkMinutesFromGate: number;
  mapCoords: { x: number; y: number };
  landmarkTag: string;
}

export interface ClassroomDirectoryEntry {
  id: string;
  roomCode: string;
  buildingId: string;
  buildingName: string;
  floor: string;
  department: string;
  roomType: 'Lecture Hall' | 'Computer Lab' | 'Seminar Room' | 'Auditorium';
  capacity: number;
  facilities: string[];
  defaultStatus: ClassroomOccupancyStatus;
  scheduleNote: string;
}
