import React, { useMemo, useState } from 'react';
import {
  Wand2,
  Save,
  Printer,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Trash2,
  Plus,
  X,
} from 'lucide-react';
import { DAYS, PERIODS, FLAG_CEREMONY_SLOT } from '../data/seedData.js';
import {
  generateTimetable,
  isActivitySlot,
  validateTimetable,
} from '../engine/scheduler.js';

export default function TimetableGridView({
  isAdmin,
  lockedTeacherId,
  activeSemester,
  institutionSettings,
  departments,
  teachers,
  subjects,
  studentGroups,
  classrooms,
  assignments,
  timetable,
  onSaveTimetable,
}) {
  const semesterAssignments = useMemo(
    () => assignments.filter((a) => a.semesterId === activeSemester?.id),
    [assignments, activeSemester]
  );

  const [entries, setEntries] = useState(timetable?.entries || []);
  const [softWarnings, setSoftWarnings] = useState(timetable?.softWarnings || []);
  const [unplaced, setUnplaced] = useState(timetable?.unplaced || []);

  // Sync if semester changes
  React.useEffect(() => {
    setEntries(timetable?.entries || []);
    setSoftWarnings(timetable?.softWarnings || []);
    setUnplaced(timetable?.unplaced || []);
  }, [timetable, activeSemester?.id]);

  const [viewBy, setViewBy] = useState(lockedTeacherId ? 'teacher' : 'teacher');
  const [selectedId, setSelectedId] = useState(
    lockedTeacherId || teachers[0]?.id || ''
  );
  const [printMode, setPrintMode] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Manual slot edit modal state
  const [editSlot, setEditSlot] = useState(null); // { day, period }
  const [manualAssignmentId, setManualAssignmentId] = useState('');
  const [manualType, setManualType] = useState('ASSIGNMENT'); // 'ASSIGNMENT' | 'PLC' | 'HOMEROOM'
  const [manualRoomId, setManualRoomId] = useState('');

  const teachersMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectsMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const groupsMap = useMemo(() => new Map(studentGroups.map((g) => [g.id, g])), [studentGroups]);
  const roomsMap = useMemo(() => new Map(classrooms.map((c) => [c.id, c])), [classrooms]);

  const effectiveViewBy = lockedTeacherId ? 'teacher' : viewBy;
  const effectiveSelectedId = useMemo(() => {
    if (lockedTeacherId) return lockedTeacherId;
    if (effectiveViewBy === 'teacher') {
      return teachersMap.has(selectedId) ? selectedId : teachers[0]?.id || '';
    }
    if (effectiveViewBy === 'group') {
      return groupsMap.has(selectedId) ? selectedId : studentGroups[0]?.id || '';
    }
    return roomsMap.has(selectedId) ? selectedId : classrooms[0]?.id || '';
  }, [
    lockedTeacherId,
    effectiveViewBy,
    selectedId,
    teachers,
    studentGroups,
    classrooms,
    teachersMap,
    groupsMap,
    roomsMap,
  ]);

  const validation = useMemo(
    () =>
      validateTimetable({
        entries,
        teachers,
        studentGroups,
        classrooms,
        assignments: semesterAssignments,
      }),
    [entries, teachers, studentGroups, classrooms, semesterAssignments]
  );

  const handleAutoSchedule = () => {
    const result = generateTimetable({
      semesterId: activeSemester.id,
      teachers,
      subjects,
      studentGroups,
      classrooms,
      assignments: semesterAssignments,
      institutionSettings,
    });
    setEntries(result.entries);
    setSoftWarnings(result.softWarnings || []);
    setUnplaced(result.unplaced || []);
  };

  const handleSave = async () => {
    await onSaveTimetable(activeSemester.id, {
      id: activeSemester.id,
      semesterId: activeSemester.id,
      name: `ตารางสอน ${activeSemester.name || activeSemester.id}`,
      status: 'published',
      entries,
      conflicts: validation.hardConflicts,
      warnings: [
        ...validation.teacherLoadWarnings.map((w) => w.warning),
        ...softWarnings.map((w) => w.message),
      ],
    });
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  };

  const filteredEntriesForView = useMemo(() => {
    return entries.filter((e) => {
      if (e.entryType === 'ACTIVITY') return true;
      if (effectiveViewBy === 'teacher') return e.teacherId === effectiveSelectedId;
      if (effectiveViewBy === 'group') return (e.groupIds || []).includes(effectiveSelectedId);
      return e.classroomId === effectiveSelectedId;
    });
  }, [entries, effectiveViewBy, effectiveSelectedId]);

  const getCellEntries = (day, period) =>
    filteredEntriesForView.filter((e) => e.day === day && Number(e.period) === period);

  // Subject Summary for the selected Teacher/Group/Room (matches `ตัวอย่างตารางสอน`)
  const summaryRows = useMemo(() => {
    const map = new Map();
    for (const e of filteredEntriesForView) {
      if (e.entryType === 'ACTIVITY') {
        const key = `ACT|${e.subjectCode}`;
        const prev = map.get(key) || {
          code: e.subjectCode,
          name: e.subjectName,
          theoryHours: 0,
          practiceHours: 2,
          credits: 0,
          periods: 0,
        };
        prev.periods += 1;
        map.set(key, prev);
        continue;
      }
      const subj = subjectsMap.get(e.subjectId);
      const key = `${e.subjectCode}|${e.subjectName}`;
      const prev = map.get(key) || {
        code: e.subjectCode || subj?.code || '-',
        name: e.subjectName || subj?.name || '-',
        theoryHours: subj?.theoryHours ?? 0,
        practiceHours: subj?.practiceHours ?? 0,
        credits: subj?.credits ?? 0,
        periods: 0,
      };
      prev.periods += 1;
      map.set(key, prev);
    }
    return Array.from(map.values());
  }, [filteredEntriesForView, subjectsMap]);

  const summaryTotals = useMemo(
    () =>
      summaryRows.reduce(
        (acc, r) => ({
          theoryHours: acc.theoryHours + Number(r.theoryHours || 0),
          practiceHours: acc.practiceHours + Number(r.practiceHours || 0),
          credits: acc.credits + Number(r.credits || 0),
          periods: acc.periods + Number(r.periods || 0),
        }),
        { theoryHours: 0, practiceHours: 0, credits: 0, periods: 0 }
      ),
    [summaryRows]
  );

  const activeTeacher =
    effectiveViewBy === 'teacher' ? teachersMap.get(effectiveSelectedId) : null;
  const activeGroup =
    effectiveViewBy === 'group' ? groupsMap.get(effectiveSelectedId) : null;
  const activeRoom =
    effectiveViewBy === 'room' ? roomsMap.get(effectiveSelectedId) : null;
  const activeDept = departments[0];

  const openSlotModal = (day, period) => {
    if (!isAdmin || isActivitySlot(day, period)) return;
    setEditSlot({ day, period });
    setManualAssignmentId(semesterAssignments[0]?.id || '');
    setManualType('ASSIGNMENT');
    setManualRoomId(classrooms[0]?.id || '');
  };

  const handleAddManualEntry = () => {
    if (!editSlot) return;
    const { day, period } = editSlot;

    if (manualType === 'PLC') {
      const tId = effectiveViewBy === 'teacher' ? effectiveSelectedId : teachers[0]?.id;
      const newEntry = {
        id: `plc-${tId}-${day}-${period}-${Date.now()}`,
        day,
        period,
        entryType: 'PLC',
        assignmentId: null,
        subjectId: 'PLC',
        subjectCode: 'PLC',
        subjectName: 'ชุมชนการเรียนรู้ทางวิชาชีพ (PLC)',
        teacherId: tId || null,
        groupIds: [],
        classroomId: manualRoomId || null,
        isSoftViolation: false,
      };
      setEntries((prev) => [...prev, newEntry]);
      setEditSlot(null);
      return;
    }

    if (manualType === 'HOMEROOM') {
      const tId = effectiveViewBy === 'teacher' ? effectiveSelectedId : teachers[0]?.id;
      const gId = effectiveViewBy === 'group' ? effectiveSelectedId : studentGroups[0]?.id;
      const newEntry = {
        id: `hr-manual-${day}-${period}-${Date.now()}`,
        day,
        period,
        entryType: 'HOMEROOM',
        assignmentId: null,
        subjectId: 'HOMEROOM',
        subjectCode: 'HOMEROOM',
        subjectName: 'กิจกรรมโฮมรูม (Home Room)',
        teacherId: tId || null,
        groupIds: gId ? [gId] : [],
        classroomId: manualRoomId || null,
        isSoftViolation: false,
      };
      setEntries((prev) => [...prev, newEntry]);
      setEditSlot(null);
      return;
    }

    const assign = semesterAssignments.find((a) => a.id === manualAssignmentId);
    if (!assign) return;
    const subj = subjectsMap.get(assign.subjectId);
    const newEntry = {
      id: `manual-${assign.id}-${day}-${period}-${Date.now()}`,
      day,
      period,
      entryType: 'TEACHING',
      assignmentId: assign.id,
      subjectId: assign.subjectId,
      subjectCode: subj?.code || assign.subjectId,
      subjectName: subj?.name || assign.subjectId,
      teacherId: assign.teacherId,
      groupIds: [...(assign.groupIds || [])],
      classroomId: assign.classroomId || manualRoomId || null,
      isSoftViolation: false,
    };
    setEntries((prev) => [...prev, newEntry]);
    setEditSlot(null);
  };

  const handleRemoveEntry = (entryId) => {
    setEntries((prev) => prev.filter((e) => e.id !== entryId));
  };

  const formatSlotLabel = (e) => {
    if (e.entryType === 'ACTIVITY') {
      return {
        title: `${e.subjectCode}`,
        sub: 'กิจกรรม (พุธ 8-9)',
        extra: 'ทุกกลุ่มเรียน',
      };
    }
    const roomCode = roomsMap.get(e.classroomId)?.code || '';
    const groupTexts = (e.groupIds || []).map((gid) => {
      const g = groupsMap.get(gid);
      return g ? `${g.shortName} (${g.studentCount ?? '-'})` : gid;
    });
    const tName = teachersMap.get(e.teacherId)?.shortName || '';
    return {
      title: `${e.subjectCode}${roomCode ? ` ${roomCode}` : ''}`,
      sub: groupTexts.join(', ') || e.subjectName,
      extra: effectiveViewBy !== 'teacher' ? tName : '',
    };
  };

  const signatories = institutionSettings?.signatories || {};

  return (
    <div className="space-y-5">
      {/* Control Toolbar (hidden on print) */}
      <div className="no-print bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {!lockedTeacherId && (
              <div className="inline-flex rounded-xl bg-slate-100 p-1">
                {[
                  ['teacher', 'รายครูผู้สอน'],
                  ['group', 'รายกลุ่มเรียน'],
                  ['room', 'รายห้องเรียน'],
                ].map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setViewBy(key)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition ${
                      effectiveViewBy === key
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}

            {!lockedTeacherId && (
              <select
                value={effectiveSelectedId}
                onChange={(e) => setSelectedId(e.target.value)}
                className="rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white font-medium min-w-[240px]"
              >
                {effectiveViewBy === 'teacher' &&
                  teachers.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.code} — {t.fullName}
                    </option>
                  ))}
                {effectiveViewBy === 'group' &&
                  studentGroups.map((g) => (
                    <option key={g.id} value={g.id}>
                      {g.shortName} — {g.name}
                    </option>
                  ))}
                {effectiveViewBy === 'room' &&
                  classrooms.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.code} — {r.name}
                    </option>
                  ))}
              </select>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <>
                <button
                  type="button"
                  onClick={handleAutoSchedule}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold shadow-sm"
                >
                  <Wand2 className="w-4 h-4" />
                  จัดตารางอัตโนมัติ
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  บันทึกตารางสอน
                </button>
              </>
            )}

            <button
              type="button"
              onClick={() => setPrintMode((p) => !p)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-700 text-sm font-semibold"
            >
              {printMode ? 'โหมดแก้ไขตาราง' : 'มุมมองแบบฟอร์มพิมพ์'}
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold"
            >
              <Printer className="w-4 h-4" />
              พิมพ์ / PDF
            </button>
          </div>
        </div>

        {savedNotice && (
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4" />
            บันทึกตารางสอนภาคเรียน {activeSemester?.term}/{activeSemester?.academicYear} เรียบร้อยแล้ว
          </div>
        )}

        {/* Constraint Status Summary */}
        {entries.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <div
              className={`p-3 rounded-xl border ${
                validation.hardConflicts.length === 0 && unplaced.length === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-rose-50 border-rose-200 text-rose-900'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5 mb-1">
                {validation.hardConflicts.length === 0 && unplaced.length === 0 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                ) : (
                  <XCircle className="w-4 h-4 text-rose-600" />
                )}
                เงื่อนไขหลัก (Hard Constraints)
              </div>
              {validation.hardConflicts.length === 0 && unplaced.length === 0 ? (
                <p>ผ่านทั้งหมด (ไม่ชนซ้อน, พักคาบ 4/5 ครบ, พุธ 8–9 กิจกรรม)</p>
              ) : (
                <ul className="list-disc pl-4 space-y-0.5 max-h-24 overflow-y-auto">
                  {validation.hardConflicts.map((c, i) => (
                    <li key={i}>{c}</li>
                  ))}
                  {unplaced.map((u, i) => (
                    <li key={`u-${i}`}>{u.message}</li>
                  ))}
                </ul>
              )}
            </div>

            <div
              className={`p-3 rounded-xl border ${
                validation.teacherLoadWarnings.length === 0
                  ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                  : 'bg-amber-50 border-amber-200 text-amber-900'
              }`}
            >
              <div className="font-bold flex items-center gap-1.5 mb-1">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                เกณฑ์ภาระสอนครู (18–50 คาบ/สัปดาห์)
              </div>
              {validation.teacherLoadWarnings.length === 0 ? (
                <p>ครูทุกคนมีคาบสอนอยู่ในเกณฑ์ 18–50 คาบ</p>
              ) : (
                <ul className="list-disc pl-4 space-y-0.5 max-h-24 overflow-y-auto">
                  {validation.teacherLoadWarnings.map((w) => (
                    <li key={w.teacherId}>
                      {w.shortName}: {w.warning}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="p-3 rounded-xl border bg-slate-50 border-slate-200 text-slate-800">
              <div className="font-bold flex items-center gap-1.5 mb-1">
                เงื่อนไขรอง (Soft Constraints)
              </div>
              {softWarnings.length === 0 && validation.softViolations.length === 0 ? (
                <p className="text-emerald-700">จัดตามวันไม่สะดวกและ Home Room ได้ครบ</p>
              ) : (
                <ul className="list-disc pl-4 space-y-0.5 max-h-24 overflow-y-auto text-amber-800">
                  {softWarnings.map((s, i) => (
                    <li key={i}>{s.message}</li>
                  ))}
                  {validation.softViolations.map((s, i) => (
                    <li key={`sv-${i}`}>{s}</li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Printable Official Timetable Sheet (Matches `ตัวอย่างตารางสอน`) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm print:border-0 print:shadow-none print:p-0">
        {/* Top Header + Subject Summary Table */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 mb-4 items-start">
          <div className="lg:col-span-5 space-y-1 text-sm">
            <h2 className="text-lg font-bold text-slate-900">
              {institutionSettings?.schoolName || 'วิทยาลัยเทคนิคระยอง'}
            </h2>
            <p className="font-semibold text-slate-700">
              ภาคเรียน {activeSemester?.term}/{activeSemester?.academicYear}
            </p>
            {activeTeacher && (
              <>
                <p>
                  <span className="font-semibold">ผู้สอน:</span> {activeTeacher.fullName}
                </p>
                <p>
                  <span className="font-semibold">วุฒิการศึกษา:</span> {activeTeacher.degree || '-'}
                </p>
                <p>
                  <span className="font-semibold">แผนกวิชา:</span>{' '}
                  {activeDept?.name || institutionSettings?.departmentName}
                </p>
                <p>
                  <span className="font-semibold">หน้าที่พิเศษ:</span>{' '}
                  {activeTeacher.rolePosition || '-'}
                </p>
              </>
            )}
            {activeGroup && (
              <>
                <p>
                  <span className="font-semibold">กลุ่มเรียน:</span> {activeGroup.name} (
                  {activeGroup.shortName})
                </p>
                <p>
                  <span className="font-semibold">ระดับชั้น:</span> {activeGroup.level} | จำนวนนักศึกษา{' '}
                  {activeGroup.studentCount} คน
                </p>
                <p>
                  <span className="font-semibold">แผนกวิชา:</span> {activeDept?.name}
                </p>
              </>
            )}
            {activeRoom && (
              <>
                <p>
                  <span className="font-semibold">ห้องเรียน:</span> {activeRoom.code} — {activeRoom.name}
                </p>
                <p>
                  <span className="font-semibold">ประเภท:</span> {activeRoom.roomType} (ความจุ{' '}
                  {activeRoom.capacity} คน)
                </p>
              </>
            )}
          </div>

          <div className="lg:col-span-7 overflow-x-auto">
            <table className="w-full text-xs border border-slate-300 border-collapse">
              <thead>
                <tr className="bg-slate-100 text-slate-800">
                  <th className="border border-slate-300 px-2 py-1.5 text-left">รหัสวิชา</th>
                  <th className="border border-slate-300 px-2 py-1.5 text-left">ชื่อรายวิชา</th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-8">ท.</th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-8">ป.</th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-8">น.</th>
                  <th className="border border-slate-300 px-1.5 py-1.5 text-center w-10">ช.</th>
                </tr>
              </thead>
              <tbody>
                {summaryRows.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="border border-slate-300 px-2 py-3 text-center text-slate-400">
                      ยังไม่มีข้อมูลในตารางสอน (กด &quot;จัดตารางอัตโนมัติ&quot; เพื่อเริ่มต้น)
                    </td>
                  </tr>
                ) : (
                  summaryRows.map((r, i) => (
                    <tr key={i}>
                      <td className="border border-slate-300 px-2 py-1 font-mono">{r.code}</td>
                      <td className="border border-slate-300 px-2 py-1">{r.name}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center">{r.theoryHours}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center">{r.practiceHours}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center">{r.credits}</td>
                      <td className="border border-slate-300 px-1.5 py-1 text-center font-semibold">
                        {r.periods}
                      </td>
                    </tr>
                  ))
                )}
                {signatories.includePlcRow && !summaryRows.some((r) => r.code === 'PLC') && (
                  <tr className="text-slate-500">
                    <td className="border border-slate-300 px-2 py-1 font-mono">PLC</td>
                    <td className="border border-slate-300 px-2 py-1">
                      ชุมชนการเรียนรู้ทางวิชาชีพ (PLC)
                    </td>
                    <td className="border border-slate-300 px-1.5 py-1 text-center">-</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-center">-</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-center">-</td>
                    <td className="border border-slate-300 px-1.5 py-1 text-center">0</td>
                  </tr>
                )}
                <tr className="bg-slate-50 font-bold">
                  <td colSpan={2} className="border border-slate-300 px-2 py-1 text-right">
                    รวม
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center">
                    {summaryTotals.theoryHours}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center">
                    {summaryTotals.practiceHours}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center">
                    {summaryTotals.credits}
                  </td>
                  <td className="border border-slate-300 px-1.5 py-1 text-center">
                    {summaryTotals.periods}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Main 5x11 Timetable Matrix */}
        <div className="overflow-x-auto">
          <table className="w-full text-[11px] border border-slate-400 border-collapse">
            <thead>
              <tr className="bg-slate-100 text-slate-800">
                <th className="border border-slate-400 px-2 py-1.5 text-center w-20">เวลา / คาบ</th>
                {signatories.includeFlagCeremony && (
                  <th className="border border-slate-400 px-1.5 py-1.5 text-center w-14">
                    <div>{FLAG_CEREMONY_SLOT.time}</div>
                  </th>
                )}
                {PERIODS.map((p) => (
                  <th key={p.period} className="border border-slate-400 px-1 py-1.5 text-center min-w-[78px]">
                    <div className="text-[10px] font-normal text-slate-600">{p.time}</div>
                    <div className="font-bold text-xs">{p.period}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DAYS.map((d, dayIdx) => (
                <tr key={d.id}>
                  <td className="border border-slate-400 px-2 py-3 font-bold bg-slate-50 text-center">
                    {d.label}
                  </td>
                  {signatories.includeFlagCeremony && dayIdx === 0 && (
                    <td
                      rowSpan={DAYS.length}
                      className="border border-slate-400 px-1 py-2 text-center bg-slate-50 text-slate-600 font-semibold align-middle"
                    >
                      <span className="[writing-mode:vertical-rl] rotate-180 inline-block text-xs tracking-wide">
                        {FLAG_CEREMONY_SLOT.label}
                      </span>
                    </td>
                  )}
                  {PERIODS.map((p) => {
                    const cellItems = getCellEntries(d.id, p.period);
                    const act = isActivitySlot(d.id, p.period);
                    const isBreakWindow = p.period === 4 || p.period === 5;

                    return (
                      <td
                        key={p.period}
                        onClick={() => !printMode && openSlotModal(d.id, p.period)}
                        className={`border border-slate-400 p-1 align-top h-16 transition ${
                          act
                            ? 'bg-amber-50'
                            : isBreakWindow && cellItems.length === 0
                            ? 'bg-slate-50/70'
                            : 'bg-white'
                        } ${isAdmin && !printMode && !act ? 'cursor-pointer hover:bg-indigo-50/60' : ''}`}
                      >
                        {cellItems.length === 0 ? (
                          <div className="h-full flex items-center justify-center text-[10px] text-slate-300">
                            {isBreakWindow ? 'พัก' : isAdmin && !printMode ? '+' : ''}
                          </div>
                        ) : (
                          <div className="space-y-1">
                            {cellItems.map((item) => {
                              const info = formatSlotLabel(item);
                              return (
                                <div
                                  key={item.id}
                                  className={`rounded p-1 leading-tight relative group ${
                                    item.entryType === 'ACTIVITY'
                                      ? 'bg-amber-100 text-amber-900 border border-amber-300'
                                      : item.entryType === 'HOMEROOM'
                                      ? 'bg-emerald-100 text-emerald-900 border border-emerald-300'
                                      : item.entryType === 'PLC'
                                      ? 'bg-purple-100 text-purple-900 border border-purple-300'
                                      : item.isSoftViolation
                                      ? 'bg-rose-50 text-rose-900 border border-rose-300'
                                      : 'bg-indigo-50 text-indigo-950 border border-indigo-200'
                                  }`}
                                >
                                  <div className="font-bold truncate">{info.title}</div>
                                  <div className="text-[10px] truncate">{info.sub}</div>
                                  {info.extra && (
                                    <div className="text-[10px] text-slate-600 truncate">
                                      {info.extra}
                                    </div>
                                  )}
                                  {isAdmin && !printMode && item.entryType !== 'ACTIVITY' && (
                                    <button
                                      type="button"
                                      onClick={(ev) => {
                                        ev.stopPropagation();
                                        handleRemoveEntry(item.id);
                                      }}
                                      className="hidden group-hover:flex absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-rose-600 text-white items-center justify-center shadow"
                                      title="ลบคาบนี้"
                                    >
                                      <Trash2 className="w-2.5 h-2.5" />
                                    </button>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Bottom 4 Signatories */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8 pt-4 text-center text-xs text-slate-800 print-break-inside-avoid">
          {[
            [signatories.departmentHeadName, signatories.departmentHeadTitle || 'หัวหน้าแผนกวิชา'],
            [signatories.curriculumHeadName, signatories.curriculumHeadTitle || 'หัวหน้างานพัฒนาหลักสูตรฯ'],
            [signatories.deputyDirectorName, signatories.deputyDirectorTitle || 'รองผู้อำนวยการฝ่ายวิชาการ'],
            [signatories.directorName, signatories.directorTitle || 'ผู้อำนวยการ'],
          ].map(([name, title], idx) => (
            <div key={idx} className="space-y-1">
              <div className="pt-4">ลงชื่อ..................................................</div>
              <div className="font-semibold">({name || '........................................'})</div>
              <div className="text-slate-600">{title}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Manual Edit Modal */}
      {editSlot && (
        <div className="no-print fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-md p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                เพิ่มรายการลงตาราง ({DAYS.find((d) => d.id === editSlot.day)?.label} คาบ {editSlot.period})
              </h3>
              <button
                type="button"
                onClick={() => setEditSlot(null)}
                className="p-1 rounded-lg hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">ประเภทคาบ</label>
              <select
                value={manualType}
                onChange={(e) => setManualType(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                <option value="ASSIGNMENT">รายวิชาที่มอบหมายสอน</option>
                <option value="HOMEROOM">กิจกรรมโฮมรูม (Home Room)</option>
                <option value="PLC">ชุมชนการเรียนรู้ทางวิชาชีพ (PLC)</option>
              </select>
            </div>

            {manualType === 'ASSIGNMENT' ? (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  เลือกรายวิชา-ครู-กลุ่มเรียน
                </label>
                <select
                  value={manualAssignmentId}
                  onChange={(e) => setManualAssignmentId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {semesterAssignments.map((a) => {
                    const subj = subjectsMap.get(a.subjectId);
                    const t = teachersMap.get(a.teacherId);
                    const gNames = (a.groupIds || [])
                      .map((gid) => groupsMap.get(gid)?.shortName || gid)
                      .join('+');
                    return (
                      <option key={a.id} value={a.id}>
                        {subj?.code} ({gNames}) — {t?.shortName}
                      </option>
                    );
                  })}
                </select>
              </div>
            ) : (
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  ห้องเรียน (ถ้ามี)
                </label>
                <select
                  value={manualRoomId}
                  onChange={(e) => setManualRoomId(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  <option value="">- ไม่ระบุ -</option>
                  {classrooms.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.code}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEditSlot(null)}
                className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
              >
                ยกเลิก
              </button>
              <button
                type="button"
                onClick={handleAddManualEntry}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
              >
                <Plus className="w-4 h-4" />
                เพิ่มลงคาบนี้
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
