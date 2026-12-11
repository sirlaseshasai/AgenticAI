import type {
  CampusNotice,
  HackathonPost,
  LostFoundItem,
} from '../types/campus';

export const STARTER_NOTICES: CampusNotice[] = [
  {
    id: 'starter-notice-1',
    title: 'B.Tech & M.Tech Odd Semester Examination Timetable Released',
    summary:
      'AUCE Examination Cell has published the final end-semester schedule for all engineering branches starting December 21.',
    body: 'Students enrolled in 2nd, 3rd, and 4th Year B.Tech and M.Tech programmes under Andhra University College of Engineering (Autonomous) are informed that theory examinations will run from 09:30 to 12:30 in the AUCE Main Block and CSE/ECE wings. Hall tickets can be collected through department coordinators two days prior to the first paper.',
    category: 'Exam Notice',
    department: 'AU Examination Cell & Administration',
    referenceCode: 'AU/EXAM/2026-412',
    isPinned: true,
    visibility: 'campus',
    authorUid: 'au-admin',
    authorName: 'AU Examination Cell',
  },
  {
    id: 'starter-notice-2',
    title: 'Dr. V.S. Krishna Library Extended Hours During Exam Weeks',
    summary:
      'Central library reading halls will stay open until 23:30 with additional digital journal terminals enabled.',
    body: 'To support students preparing for end-semester examinations and GATE mock tests, Dr. V.S. Krishna Memorial Library reading rooms (Ground & 2nd Floor) will operate from 07:30 to 23:30 on all working days and Sundays through January 10. Carry your valid AU student ID card for evening entry.',
    category: 'Campus Update',
    department: 'College of Science & Technology',
    referenceCode: 'AU/LIB/2026-089',
    isPinned: true,
    visibility: 'campus',
    authorUid: 'au-admin',
    authorName: 'Central Library Office',
  },
  {
    id: 'starter-notice-3',
    title: 'a-hub Coastal Tech & Smart Campus Hackathon Orientation',
    summary:
      'Team formation and mentor pairing session at AU Innovation & Incubation Hub this Friday at 16:00.',
    body: 'Students looking for partners across CSE, ECE, Mechanical, and Design are invited to the a-hub Sprint Hall on Friday at 16:00. Problem statements cover coastal climate resilience, campus transit routing, and assistive health hardware.',
    category: 'Event',
    department: 'Computer Science & Systems Engineering',
    referenceCode: 'AHUB/HACK/2026-14',
    isPinned: false,
    visibility: 'campus',
    authorUid: 'au-admin',
    authorName: 'a-hub Student Coordinators',
  },
  {
    id: 'starter-notice-4',
    title: 'Campus Placement Drive: Embedded & Cloud Engineering Tracks',
    summary:
      'Pre-placement talk and aptitude screening scheduled in AUCE Seminar Hall SH1 for final-year students.',
    body: 'Eligible 4th Year B.Tech and MCA candidates registered with the AU Training & Placement Cell must report to AUCE-SH1 by 09:00 in formal attire with two printed resumes and university ID.',
    category: 'Placement',
    department: 'AU Examination Cell & Administration',
    referenceCode: 'AU/TPC/2026-204',
    isPinned: false,
    visibility: 'campus',
    authorUid: 'au-admin',
    authorName: 'AU Training & Placement Cell',
  },
];

export const STARTER_LOST_FOUND: LostFoundItem[] = [
  {
    id: 'starter-lf-1',
    title: 'Blue Casio fx-991EX Scientific Calculator',
    description:
      'Left on the third-row desk after the morning Engineering Mathematics lecture. Has a small white sticker with initials "K.S." on the back cover.',
    itemType: 'lost',
    category: 'Electronics',
    buildingName: 'AUCE Main Block',
    locationNote: 'Room AUCE-G08, 3rd row near window',
    dateOccurred: '2026-12-10',
    status: 'open',
    visibility: 'campus',
    authorUid: 'au-student-1',
    authorName: 'Karthik S.',
    authorDepartment: 'Mechanical Engineering',
  },
  {
    id: 'starter-lf-2',
    title: 'AU Student ID Card & Library Pass Lanyard',
    description:
      'Found near the granite steps outside Dr. V.S. Krishna Library entrance. Kept safely at the Student Plaza Lost & Found counter.',
    itemType: 'found',
    category: 'ID & Cards',
    buildingName: 'Dr. V.S. Krishna Memorial Library',
    locationNote: 'Main courtyard steps, handed to Student Plaza desk',
    dateOccurred: '2026-12-10',
    status: 'open',
    visibility: 'campus',
    authorUid: 'au-student-2',
    authorName: 'Ananya R.',
    authorDepartment: 'Computer Science & Systems Engineering',
  },
];

export const STARTER_HACKATHON_POSTS: HackathonPost[] = [
  {
    id: 'starter-hack-1',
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
    status: 'recruiting',
    visibility: 'campus',
    authorUid: 'au-student-3',
    authorName: 'Rohan V.',
    authorDepartment: 'Computer Science & Systems Engineering',
  },
  {
    id: 'starter-hack-2',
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
    status: 'recruiting',
    visibility: 'campus',
    authorUid: 'au-student-4',
    authorName: 'Divya P.',
    authorDepartment: 'Information Technology & Computer Applications',
  },
];
