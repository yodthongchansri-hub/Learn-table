import { DAYS, PERIODS } from '../data/seedData.js';

export const ACTIVITY_SLOTS = [
  { day: 'Wed', period: 8 },
  { day: 'Wed', period: 9 },
];

export function isActivitySlot(day, period) {
  return day === 'Wed' && (period === 8 || period === 9);
}

export function getSuggestedBlocks(periodsPerWeek) {
  const n = Number(periodsPerWeek) || 0;
  if (n <= 0) return [];
  if (n === 1) return [1];
  if (n === 2) return [2];
  if (n === 3) return [3];
  if (n === 4) return [2, 2];
  if (n === 5) return [3, 2];
  if (n === 6) return [3, 3];
  const blocks = [];
  let rem = n;
  while (rem > 0) {
    const take = Math.min(3, rem);
    blocks.push(take);
    rem -= take;
  }
  return blocks;
}

export function computeTeacherWorkloads({ teachers, assignments, entries = [] }) {
  const scheduledMap = new Map();
  const assignedMap = new Map();
  const roomHoursMap = new Map();

  for (const t of teachers) {
    scheduledMap.set(t.id, 0);
    assignedMap.set(t.id, 0);
    roomHoursMap.set(t.id, 0);
  }

  for (const a of assignments) {
    const p = Number(a.periodsPerWeek) || 0;
    const gCount = Array.isArray(a.groupIds) ? a.groupIds.length : 1;
    assignedMap.set(a.teacherId, (assignedMap.get(a.teacherId) || 0) + p);
    roomHoursMap.set(a.teacherId, (roomHoursMap.get(a.teacherId) || 0) + p * gCount);
  }

  for (const e of entries) {
    if (e.entryType === 'TEACHING' && e.teacherId) {
      scheduledMap.set(e.teacherId, (scheduledMap.get(e.teacherId) || 0) + 1);
    }
  }

  return teachers.map((t) => {
    const assignedPeriods = assignedMap.get(t.id) || 0;
    const scheduledPeriods = entries.length > 0 ? scheduledMap.get(t.id) || 0 : assignedPeriods;
    const roomWeightedHours = roomHoursMap.get(t.id) || 0;
    const min = Number(t.minHours ?? 18);
    const max = Number(t.maxHours ?? 50);

    let status = 'OK';
    let warning = null;
    if (assignedPeriods < min) {
      status = 'UNDER_MIN';
      warning = `คาบสอน ${assignedPeriods} คาบ/สัปดาห์ ต่ำกว่าเกณฑ์ขั้นต่ำ (${min} คาบ)`;
    } else if (assignedPeriods > max) {
      status = 'OVER_MAX';
      warning = `คาบสอน ${assignedPeriods} คาบ/สัปดาห์ เกินเกณฑ์สูงสุด (${max} คาบ)`;
    }

    return {
      teacherId: t.id,
      teacherName: t.fullName,
      shortName: t.shortName,
      rolePosition: t.rolePosition,
      assignedPeriods,
      scheduledPeriods,
      roomWeightedHours,
      minHours: min,
      maxHours: max,
      status,
      warning,
    };
  });
}

function buildOccupancy(entries, classroomsMap) {
  const teacherBusy = new Set();
  const groupBusy = new Set();
  const roomBusy = new Set();

  for (const e of entries) {
    if (e.entryType === 'ACTIVITY') continue;
    const slotKey = `${e.day}|${e.period}`;
    if (e.teacherId) {
      teacherBusy.add(`${e.teacherId}|${slotKey}`);
    }
    for (const gid of e.groupIds || []) {
      groupBusy.add(`${gid}|${slotKey}`);
    }
    if (e.classroomId) {
      const room = classroomsMap.get(e.classroomId);
      if (!room?.allowShared) {
        roomBusy.add(`${e.classroomId}|${slotKey}`);
      }
    }
  }

  return { teacherBusy, groupBusy, roomBusy };
}

function canPlaceSingleSlot({
  day,
  period,
  teacherId,
  groupIds,
  classroomId,
  occupancy,
  classroomsMap,
  allowUnavailable = false,
  unavailableSet = new Set(),
}) {
  if (isActivitySlot(day, period)) return false;

  const slotKey = `${day}|${period}`;
  if (!allowUnavailable && unavailableSet.has(slotKey)) {
    return false;
  }

  if (teacherId && occupancy.teacherBusy.has(`${teacherId}|${slotKey}`)) {
    return false;
  }

  const room = classroomId ? classroomsMap.get(classroomId) : null;
  if (classroomId && !room?.allowShared && occupancy.roomBusy.has(`${classroomId}|${slotKey}`)) {
    return false;
  }

  for (const gid of groupIds) {
    if (occupancy.groupBusy.has(`${gid}|${slotKey}`)) {
      return false;
    }
    // Hard Constraint #4: group MUST keep at least one of period 4 or period 5 free for lunch break
    if (period === 4 && occupancy.groupBusy.has(`${gid}|${day}|5`)) {
      return false;
    }
    if (period === 5 && occupancy.groupBusy.has(`${gid}|${day}|4`)) {
      return false;
    }
  }

  return true;
}

function markSlot(occupancy, classroomsMap, { day, period, teacherId, groupIds, classroomId }) {
  const slotKey = `${day}|${period}`;
  if (teacherId) occupancy.teacherBusy.add(`${teacherId}|${slotKey}`);
  for (const gid of groupIds) {
    occupancy.groupBusy.add(`${gid}|${slotKey}`);
  }
  const room = classroomId ? classroomsMap.get(classroomId) : null;
  if (classroomId && !room?.allowShared) {
    occupancy.roomBusy.add(`${classroomId}|${slotKey}`);
  }
}

export function generateTimetable({
  semesterId,
  teachers,
  subjects,
  studentGroups,
  classrooms,
  assignments,
  institutionSettings,
}) {
  const semesterAssignments = assignments.filter((a) => a.semesterId === semesterId);
  const teachersMap = new Map(teachers.map((t) => [t.id, t]));
  const subjectsMap = new Map(subjects.map((s) => [s.id, s]));
  const groupsMap = new Map(studentGroups.map((g) => [g.id, g]));
  const classroomsMap = new Map(classrooms.map((c) => [c.id, c]));

  const entries = [];
  const softWarnings = [];
  const unplaced = [];

  // 1. Lock Hard Constraint #6: Wed periods 8-9 for Activity for all groups
  const activityCode = institutionSettings?.signatories?.activitySubjectCode || '30000-2002';
  const activityName = institutionSettings?.signatories?.activitySubjectName || 'กิจกรรมองค์การวิชาชีพ 1';
  for (const slot of ACTIVITY_SLOTS) {
    entries.push({
      id: `act-${slot.day}-${slot.period}`,
      day: slot.day,
      period: slot.period,
      entryType: 'ACTIVITY',
      assignmentId: null,
      subjectId: activityCode,
      subjectCode: activityCode,
      subjectName: activityName,
      teacherId: null,
      groupIds: studentGroups.map((g) => g.id),
      classroomId: null,
      isSoftViolation: false,
    });
  }

  const occupancy = buildOccupancy(entries, classroomsMap);

  // Build unavailable lookup per teacher
  const teacherUnavailableMap = new Map();
  for (const t of teachers) {
    const s = new Set((t.unavailableSlots || []).map((u) => `${u.day}|${u.period}`));
    teacherUnavailableMap.set(t.id, s);
  }

  // 2. Attempt Soft Constraint #2: Teacher Home Room (1 period)
  for (const t of teachers) {
    if (!t.homeroomSlot || !t.homeroomSlot.day || !t.homeroomSlot.period) continue;
    const { day, period, groupId, classroomId } = t.homeroomSlot;
    const gIds = groupId ? [groupId] : [];
    const unavailableSet = teacherUnavailableMap.get(t.id) || new Set();

    const fits = canPlaceSingleSlot({
      day,
      period: Number(period),
      teacherId: t.id,
      groupIds: gIds,
      classroomId: classroomId || null,
      occupancy,
      classroomsMap,
      allowUnavailable: false,
      unavailableSet,
    });

    if (fits) {
      const hrEntry = {
        id: `hr-${t.id}-${day}-${period}`,
        day,
        period: Number(period),
        entryType: 'HOMEROOM',
        assignmentId: null,
        subjectId: 'HOMEROOM',
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม (Home Room)',
        teacherId: t.id,
        groupIds: gIds,
        classroomId: classroomId || null,
        isSoftViolation: false,
      };
      entries.push(hrEntry);
      markSlot(occupancy, classroomsMap, hrEntry);
    } else {
      softWarnings.push({
        type: 'HOMEROOM_CONFLICT',
        teacherId: t.id,
        message: `ไม่สามารถจัดคาบ Home Room ของ ${t.fullName} (${day} คาบ ${period}) ได้เนื่องจากติดเงื่อนไขหลักหรือคาบชน`,
      });
    }
  }

  // 3. Sort assignments by most constrained first (co-taught / highest periods / unavailable constraints)
  const sortedAssignments = [...semesterAssignments].sort((a, b) => {
    const aUnavail = (teacherUnavailableMap.get(a.teacherId)?.size || 0);
    const bUnavail = (teacherUnavailableMap.get(b.teacherId)?.size || 0);
    const aScore = (a.groupIds?.length || 1) * 10 + (a.periodsPerWeek || 0) * 3 + aUnavail;
    const bScore = (b.groupIds?.length || 1) * 10 + (b.periodsPerWeek || 0) * 3 + bUnavail;
    return bScore - aScore;
  });

  // 4. Place each assignment in blocks, preferring normal daytime periods 1..9 before 10..11,
  //    spreading across distinct days, and respecting teacher unavailableSlots first.
  const preferredPeriods = [1, 2, 3, 6, 7, 4, 5, 8, 9, 10, 11];

  const tryPlaceBlock = (assignment, blockSize, usedDays, allowUnavailable) => {
    const unavailableSet = teacherUnavailableMap.get(assignment.teacherId) || new Set();
    const candidateDays = [
      ...DAYS.filter((d) => !usedDays.has(d.id)),
      ...DAYS.filter((d) => usedDays.has(d.id)),
    ];

    // Prefer contiguous starts where day load stays balanced
    for (const dayObj of candidateDays) {
      const day = dayObj.id;
      for (const startPeriod of preferredPeriods) {
        if (startPeriod + blockSize - 1 > 11) continue;

        let ok = true;
        // Simulate checking each period sequentially with temporary occupancy checks
        for (let offset = 0; offset < blockSize; offset++) {
          const p = startPeriod + offset;
          if (
            !canPlaceSingleSlot({
              day,
              period: p,
              teacherId: assignment.teacherId,
              groupIds: assignment.groupIds,
              classroomId: assignment.classroomId,
              occupancy,
              classroomsMap,
              allowUnavailable,
              unavailableSet,
            })
          ) {
            ok = false;
            break;
          }
          // Also ensure contiguous block doesn't occupy BOTH period 4 and 5
          if (offset > 0 && p === 5 && startPeriod <= 4) {
            ok = false;
            break;
          }
        }

        if (ok) {
          const subj = subjectsMap.get(assignment.subjectId);
          for (let offset = 0; offset < blockSize; offset++) {
            const p = startPeriod + offset;
            const hitUnavail = unavailableSet.has(`${day}|${p}`);
            const entry = {
              id: `e-${assignment.id}-${day}-${p}`,
              day,
              period: p,
              entryType: 'TEACHING',
              assignmentId: assignment.id,
              subjectId: assignment.subjectId,
              subjectCode: subj?.code || assignment.subjectId,
              subjectName: subj?.name || assignment.subjectId,
              teacherId: assignment.teacherId,
              groupIds: [...assignment.groupIds],
              classroomId: assignment.classroomId || null,
              isSoftViolation: hitUnavail,
            };
            entries.push(entry);
            markSlot(occupancy, classroomsMap, entry);
            if (hitUnavail) {
              const t = teachersMap.get(assignment.teacherId);
              softWarnings.push({
                type: 'TEACHER_UNAVAILABLE_USED',
                teacherId: assignment.teacherId,
                message: `จำเป็นต้องจัดสอน ${subj?.code || ''} ให้ ${t?.fullName || assignment.teacherId} ในช่วงไม่สะดวก (${day} คาบ ${p})`,
              });
            }
          }
          usedDays.add(day);
          return true;
        }
      }
    }
    return false;
  };

  for (const assignment of sortedAssignments) {
    const blocks = getSuggestedBlocks(assignment.periodsPerWeek);
    const usedDays = new Set();
    let remainingToPlace = 0;

    for (const blockSize of blocks) {
      const placedClean = tryPlaceBlock(assignment, blockSize, usedDays, false);
      if (!placedClean) {
        const placedWithSoft = tryPlaceBlock(assignment, blockSize, usedDays, true);
        if (!placedWithSoft) {
          remainingToPlace += blockSize;
        }
      }
    }

    // Fallback: split remaining periods into single 1-period blocks
    while (remainingToPlace > 0) {
      const placed1Clean = tryPlaceBlock(assignment, 1, usedDays, false);
      if (placed1Clean) {
        remainingToPlace -= 1;
        continue;
      }
      const placed1Soft = tryPlaceBlock(assignment, 1, usedDays, true);
      if (placed1Soft) {
        remainingToPlace -= 1;
        continue;
      }
      break;
    }

    if (remainingToPlace > 0) {
      const subj = subjectsMap.get(assignment.subjectId);
      const t = teachersMap.get(assignment.teacherId);
      const gNames = (assignment.groupIds || [])
        .map((gid) => groupsMap.get(gid)?.shortName || gid)
        .join(', ');
      unplaced.push({
        assignmentId: assignment.id,
        remainingPeriods: remainingToPlace,
        message: `ไม่สามารถจัดลงตารางได้ครบ: ${subj?.code || assignment.subjectId} (${gNames}) ครู ${t?.shortName || assignment.teacherId} เหลือ ${remainingToPlace} คาบ`,
      });
    }
  }

  const validation = validateTimetable({
    entries,
    teachers,
    studentGroups,
    classrooms,
    assignments: semesterAssignments,
  });

  return {
    semesterId,
    status: 'draft',
    entries,
    softWarnings,
    unplaced,
    conflicts: validation.hardConflicts,
    warnings: [
      ...validation.teacherLoadWarnings.map((w) => w.warning),
      ...softWarnings.map((w) => w.message),
      ...unplaced.map((u) => u.message),
    ],
    validation,
  };
}

export function validateTimetable({
  entries,
  teachers,
  studentGroups,
  classrooms,
  assignments,
}) {
  const hardConflicts = [];
  const softViolations = [];
  const classroomsMap = new Map(classrooms.map((c) => [c.id, c]));
  const teachersMap = new Map(teachers.map((t) => [t.id, t]));
  const groupsMap = new Map(studentGroups.map((g) => [g.id, g]));

  const teacherSlotMap = new Map();
  const groupSlotMap = new Map();
  const roomSlotMap = new Map();

  for (const e of entries) {
    if (e.entryType === 'ACTIVITY') continue;

    // Hard Constraint #2: Mon-Fri, periods 1-11
    if (!DAYS.some((d) => d.id === e.day) || e.period < 1 || e.period > 11) {
      hardConflicts.push(`อยู่นอกช่วงวัน/คาบที่อนุญาต: ${e.day} คาบ ${e.period}`);
    }

    // Hard Constraint #6: Wed periods 8-9 reserved
    if (isActivitySlot(e.day, e.period)) {
      hardConflicts.push(`ลงคาบ ${e.subjectCode} ทับคาบกิจกรรมวันพุธ คาบ ${e.period}`);
    }

    const slotKey = `${e.day}|${e.period}`;

    if (e.teacherId) {
      const tk = `${e.teacherId}|${slotKey}`;
      if (teacherSlotMap.has(tk)) {
        const tName = teachersMap.get(e.teacherId)?.shortName || e.teacherId;
        hardConflicts.push(`ครูชนซ้อน: ${tName} (${e.day} คาบ ${e.period})`);
      } else {
        teacherSlotMap.set(tk, e);
      }

      const t = teachersMap.get(e.teacherId);
      const isUnavail = (t?.unavailableSlots || []).some(
        (u) => u.day === e.day && Number(u.period) === Number(e.period)
      );
      if (isUnavail) {
        softViolations.push(`ครู ${t?.shortName || e.teacherId} สอนในช่วงที่ไม่สะดวก (${e.day} คาบ ${e.period})`);
      }
    }

    for (const gid of e.groupIds || []) {
      const gk = `${gid}|${slotKey}`;
      if (groupSlotMap.has(gk)) {
        const gName = groupsMap.get(gid)?.shortName || gid;
        hardConflicts.push(`กลุ่มเรียนชนซ้อน: ${gName} (${e.day} คาบ ${e.period})`);
      } else {
        groupSlotMap.set(gk, e);
      }
    }

    if (e.classroomId) {
      const room = classroomsMap.get(e.classroomId);
      if (!room?.allowShared) {
        const rk = `${e.classroomId}|${slotKey}`;
        if (roomSlotMap.has(rk)) {
          hardConflicts.push(`ห้องเรียนชนซ้อน: ${room?.code || e.classroomId} (${e.day} คาบ ${e.period})`);
        } else {
          roomSlotMap.set(rk, e);
        }
      }
    }
  }

  // Hard Constraint #4: Every group has at least 1 break in period 4 or 5 each day
  for (const g of studentGroups) {
    for (const d of DAYS) {
      const p4 = groupSlotMap.has(`${g.id}|${d.id}|4`);
      const p5 = groupSlotMap.has(`${g.id}|${d.id}|5`);
      if (p4 && p5) {
        hardConflicts.push(`กลุ่ม ${g.shortName} ไม่มีคาบพักใน${d.label} (ติดทั้งคาบ 4 และ 5)`);
      }
    }
  }

  const teacherWorkloads = computeTeacherWorkloads({
    teachers,
    assignments,
    entries,
  });
  const teacherLoadWarnings = teacherWorkloads.filter((w) => w.status !== 'OK');

  return {
    hardConflicts,
    softViolations,
    teacherWorkloads,
    teacherLoadWarnings,
    isValidHard: hardConflicts.length === 0,
  };
}
