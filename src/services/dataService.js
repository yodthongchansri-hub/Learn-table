import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  serverTimestamp,
  setDoc,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import { db, isFirebaseConfigured } from '../firebase.js';
import { createInitialSeedData } from '../data/seedData.js';

const LOCAL_STORAGE_KEY = 'learn_timetable_db_v1';
const LOCAL_VIEW_KEY = 'learn_timetable_active_view_v1';

export const COLLECTION_MAP = {
  departments: 'departments',
  semesters: 'semesters',
  teachers: 'teachers',
  studentGroups: 'student_groups',
  classrooms: 'classrooms',
  subjects: 'subjects',
  teachingAssignments: 'teaching_assignments',
};

export function loadLocalStore() {
  try {
    const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
    if (raw) return JSON.parse(raw);
  } catch {
    // ignore corrupt local storage
  }
  const initial = createInitialSeedData();
  saveLocalStore(initial);
  return initial;
}

export function saveLocalStore(data) {
  localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
}

export function resetLocalStore() {
  const initial = createInitialSeedData();
  saveLocalStore(initial);
  return initial;
}

export function getSavedPersona() {
  try {
    const raw = localStorage.getItem(LOCAL_VIEW_KEY);
    return raw ? JSON.parse(raw) : { role: 'admin', teacherId: '' };
  } catch {
    return { role: 'admin', teacherId: '' };
  }
}

export function setSavedPersona(persona) {
  localStorage.setItem(LOCAL_VIEW_KEY, JSON.stringify(persona));
}

export async function loadFirestoreBundle() {
  if (!isFirebaseConfigured || !db) {
    throw new Error('Firebase ยังไม่ได้ตั้งค่า');
  }

  const [
    instSnap,
    deptSnap,
    semSnap,
    teacherSnap,
    groupSnap,
    roomSnap,
    subjSnap,
    assignSnap,
    ttSnap,
  ] = await Promise.all([
    getDoc(doc(db, 'institution_settings', 'default')),
    getDocs(collection(db, 'departments')),
    getDocs(collection(db, 'semesters')),
    getDocs(collection(db, 'teachers')),
    getDocs(collection(db, 'student_groups')),
    getDocs(collection(db, 'classrooms')),
    getDocs(collection(db, 'subjects')),
    getDocs(collection(db, 'teaching_assignments')),
    getDocs(collection(db, 'timetables')),
  ]);

  const seed = createInitialSeedData();
  const toList = (snap) => snap.docs.map((d) => ({ id: d.id, ...d.data() }));

  const timetables = {};
  ttSnap.docs.forEach((d) => {
    timetables[d.id] = d.data();
  });

  return {
    institutionSettings: instSnap.exists() ? { id: instSnap.id, ...instSnap.data() } : seed.institutionSettings,
    departments: toList(deptSnap),
    semesters: toList(semSnap),
    teachers: toList(teacherSnap),
    studentGroups: toList(groupSnap),
    classrooms: toList(roomSnap),
    subjects: toList(subjSnap),
    teachingAssignments: toList(assignSnap),
    timetables,
    isEmpty: teacherSnap.empty && subjSnap.empty && groupSnap.empty,
  };
}

export async function seedFirestoreData(seed = createInitialSeedData()) {
  if (!db) throw new Error('Firestore not initialized');
  const batch = writeBatch(db);

  batch.set(doc(db, 'institution_settings', 'default'), {
    ...seed.institutionSettings,
    updatedAt: serverTimestamp(),
  });

  for (const [stateKey, colName] of Object.entries(COLLECTION_MAP)) {
    for (const item of seed[stateKey]) {
      batch.set(doc(db, colName, item.id), {
        ...item,
        updatedAt: serverTimestamp(),
      });
    }
  }

  await batch.commit();
  return seed;
}

export async function saveFirestoreEntity(stateKey, item) {
  const colName = COLLECTION_MAP[stateKey];
  if (!colName) throw new Error(`Unknown collection key: ${stateKey}`);
  await setDoc(
    doc(db, colName, item.id),
    { ...item, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function deleteFirestoreEntity(stateKey, id) {
  const colName = COLLECTION_MAP[stateKey];
  if (!colName) throw new Error(`Unknown collection key: ${stateKey}`);
  await deleteDoc(doc(db, colName, id));
}

export async function saveFirestoreInstitution(settings) {
  await setDoc(
    doc(db, 'institution_settings', 'default'),
    { ...settings, updatedAt: serverTimestamp() },
    { merge: true }
  );
}

export async function updateFirestoreTeacherPreferences(teacherId, { unavailableSlots, homeroomSlot }) {
  await updateDoc(doc(db, 'teachers', teacherId), {
    unavailableSlots,
    homeroomSlot,
    updatedAt: serverTimestamp(),
  });
}

export async function saveFirestoreTimetable(semesterId, timetableData) {
  await setDoc(
    doc(db, 'timetables', semesterId),
    { ...timetableData, updatedAt: serverTimestamp() },
    { merge: true }
  );
}
