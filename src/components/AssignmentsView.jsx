import React, { useMemo, useState } from 'react';
import { Plus, Trash2, AlertTriangle, CheckCircle2, Users, Pencil, X } from 'lucide-react';
import { computeTeacherWorkloads } from '../engine/scheduler.js';

export default function AssignmentsView({
  activeSemesterId,
  teachers,
  subjects,
  studentGroups,
  classrooms,
  assignments,
  onSaveAssignment,
  onDeleteAssignment,
}) {
  const semesterAssignments = useMemo(
    () => assignments.filter((a) => a.semesterId === activeSemesterId),
    [assignments, activeSemesterId]
  );

  const workloads = useMemo(
    () => computeTeacherWorkloads({ teachers, assignments: semesterAssignments }),
    [teachers, semesterAssignments]
  );

  const teachersMap = useMemo(() => new Map(teachers.map((t) => [t.id, t])), [teachers]);
  const subjectsMap = useMemo(() => new Map(subjects.map((s) => [s.id, s])), [subjects]);
  const groupsMap = useMemo(() => new Map(studentGroups.map((g) => [g.id, g])), [studentGroups]);
  const roomsMap = useMemo(() => new Map(classrooms.map((c) => [c.id, c])), [classrooms]);

  const [filterTeacher, setFilterTeacher] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({
    id: '',
    subjectId: subjects[0]?.id || '',
    teacherId: teachers[0]?.id || '',
    groupIds: studentGroups[0]?.id ? [studentGroups[0].id] : [],
    classroomId: classrooms[0]?.id || '',
    periodsPerWeek: 3,
    notes: '',
  });

  const openCreate = () => {
    const firstSubj = subjects[0];
    setForm({
      id: '',
      subjectId: firstSubj?.id || '',
      teacherId: teachers[0]?.id || '',
      groupIds: studentGroups[0]?.id ? [studentGroups[0].id] : [],
      classroomId: classrooms[0]?.id || '',
      periodsPerWeek: firstSubj?.periodsPerWeek || 3,
      notes: '',
    });
    setModalOpen(true);
  };

  const openEdit = (a) => {
    setForm({
      id: a.id,
      subjectId: a.subjectId,
      teacherId: a.teacherId,
      groupIds: [...(a.groupIds || [])],
      classroomId: a.classroomId || '',
      periodsPerWeek: a.periodsPerWeek,
      notes: a.notes || '',
    });
    setModalOpen(true);
  };

  const toggleGroup = (gid) => {
    setForm((prev) => {
      const exists = prev.groupIds.includes(gid);
      const next = exists ? prev.groupIds.filter((x) => x !== gid) : [...prev.groupIds, gid];
      return { ...prev, groupIds: next };
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.groupIds.length === 0) {
      alert('กรุณาเลือกกลุ่มเรียนอย่างน้อย 1 กลุ่ม');
      return;
    }
    await onSaveAssignment('teachingAssignments', {
      id: form.id || `assign-${Date.now()}`,
      semesterId: activeSemesterId,
      subjectId: form.subjectId,
      teacherId: form.teacherId,
      groupIds: form.groupIds,
      classroomId: form.classroomId || null,
      periodsPerWeek: Number(form.periodsPerWeek),
      notes: form.notes || (form.groupIds.length > 1 ? `เรียนรวม ${form.groupIds.length} กลุ่ม` : ''),
    });
    setModalOpen(false);
  };

  const visibleAssignments = filterTeacher
    ? semesterAssignments.filter((a) => a.teacherId === filterTeacher)
    : semesterAssignments;

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm">
        <h2 className="text-lg font-bold text-slate-900 mb-1">
          ตรวจสอบภาระงานสอนรายครู (เกณฑ์ 18–50 คาบ/สัปดาห์)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          ระบบแสดงเตือนทันทีหากครูมีคาบสอนน้อยกว่า 18 หรือมากกว่า 50 คาบ/สัปดาห์ แต่ยังสามารถสั่งจัดตารางสอนต่อได้
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3">
          {workloads.map((w) => {
            const isOk = w.status === 'OK';
            return (
              <button
                key={w.teacherId}
                type="button"
                onClick={() => setFilterTeacher((prev) => (prev === w.teacherId ? '' : w.teacherId))}
                className={`p-3 rounded-xl border text-left transition ${
                  filterTeacher === w.teacherId
                    ? 'ring-2 ring-indigo-500 border-indigo-400'
                    : ''
                } ${
                  isOk
                    ? 'bg-emerald-50/70 border-emerald-200'
                    : 'bg-amber-50 border-amber-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="font-bold text-sm text-slate-900 truncate">{w.shortName}</span>
                  {isOk ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                </div>
                <div className="text-xs text-slate-600 truncate">{w.teacherName}</div>
                <div className="mt-2 flex items-baseline justify-between">
                  <span className={`text-base font-bold ${isOk ? 'text-emerald-700' : 'text-amber-700'}`}>
                    {w.assignedPeriods} คาบ
                  </span>
                  <span className="text-[11px] text-slate-500">
                    ชม.*ห้อง: {w.roomWeightedHours}
                  </span>
                </div>
                {!isOk && (
                  <div className="mt-1 text-[11px] font-medium text-amber-800">
                    {w.status === 'UNDER_MIN' ? `ต่ำกว่า ${w.minHours} คาบ` : `เกิน ${w.maxHours} คาบ`}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-slate-900">
              รายการมอบหมายสอน ({visibleAssignments.length} รายการ)
            </h2>
            <p className="text-sm text-slate-500">
              เลือกกลุ่มเรียนได้มากกว่า 1 กลุ่มสำหรับวิชาเรียนรวม (ครู 1 คนสอน 2 กลุ่มพร้อมกันในคาบเดียว)
            </p>
          </div>
          <div className="flex items-center gap-2">
            {filterTeacher && (
              <button
                type="button"
                onClick={() => setFilterTeacher('')}
                className="px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                แสดงครูทั้งหมด
              </button>
            )}
            <button
              type="button"
              onClick={openCreate}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
            >
              <Plus className="w-4 h-4" />
              เพิ่มรายวิชาสอน
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
              <tr>
                <th className="px-4 py-3 font-semibold">รายวิชา</th>
                <th className="px-4 py-3 font-semibold">ครูผู้สอน</th>
                <th className="px-4 py-3 font-semibold">กลุ่มเรียน</th>
                <th className="px-4 py-3 font-semibold">ห้องเรียน</th>
                <th className="px-4 py-3 font-semibold text-center">คาบ/สัปดาห์</th>
                <th className="px-4 py-3 font-semibold text-right">จัดการ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleAssignments.map((a) => {
                const subj = subjectsMap.get(a.subjectId);
                const t = teachersMap.get(a.teacherId);
                const room = roomsMap.get(a.classroomId);
                const gLabels = (a.groupIds || []).map((gid) => groupsMap.get(gid)?.shortName || gid);
                return (
                  <tr key={a.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3">
                      <div className="font-semibold text-slate-900">{subj?.code || a.subjectId}</div>
                      <div className="text-xs text-slate-500">{subj?.name}</div>
                    </td>
                    <td className="px-4 py-3 text-slate-800">{t?.fullName || a.teacherId}</td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1 items-center">
                        {gLabels.map((lbl) => (
                          <span
                            key={lbl}
                            className="px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-xs font-semibold"
                          >
                            {lbl}
                          </span>
                        ))}
                        {gLabels.length > 1 && (
                          <span className="inline-flex items-center gap-1 text-[11px] text-emerald-700 font-semibold ml-1">
                            <Users className="w-3 h-3" /> เรียนรวม
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-slate-700">{room?.code || '-'}</td>
                    <td className="px-4 py-3 text-center font-bold text-slate-900">{a.periodsPerWeek}</td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(a)}
                        className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                      >
                        <Pencil className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAssignment('teachingAssignments', a.id)}
                        className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 ml-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-xl max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {form.id ? 'แก้ไขการมอบหมายสอน' : 'เพิ่มการมอบหมายสอน'}
              </h3>
              <button type="button" onClick={() => setModalOpen(false)} className="p-1 rounded-lg hover:bg-slate-100">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">รายวิชา</label>
                <select
                  value={form.subjectId}
                  onChange={(e) => {
                    const s = subjectsMap.get(e.target.value);
                    setForm({
                      ...form,
                      subjectId: e.target.value,
                      periodsPerWeek: s?.periodsPerWeek || form.periodsPerWeek,
                    });
                  }}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                >
                  {subjects.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.code} — {s.name} ({s.periodsPerWeek} ชม.)
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ครูผู้สอน</label>
                  <select
                    value={form.teacherId}
                    onChange={(e) => setForm({ ...form, teacherId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    {teachers.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.fullName}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">ห้องเรียน</label>
                  <select
                    value={form.classroomId}
                    onChange={(e) => setForm({ ...form, classroomId: e.target.value })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                  >
                    <option value="">- ไม่ล็อกห้อง -</option>
                    {classrooms.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.code} ({c.roomType})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  กลุ่มเรียน (เลือกหลายกลุ่มเพื่อเรียนรวม 1 ครูสอนพร้อมกัน)
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
                  {studentGroups.map((g) => {
                    const checked = form.groupIds.includes(g.id);
                    return (
                      <label
                        key={g.id}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                          checked
                            ? 'bg-indigo-50 border-indigo-300 text-indigo-800 font-semibold'
                            : 'bg-white border-slate-200 text-slate-700'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleGroup(g.id)}
                          className="rounded border-slate-300"
                        />
                        {g.shortName}
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">จำนวนคาบ/สัปดาห์</label>
                  <input
                    type="number"
                    min={1}
                    max={20}
                    required
                    value={form.periodsPerWeek}
                    onChange={(e) => setForm({ ...form, periodsPerWeek: Number(e.target.value) })}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">หมายเหตุ</label>
                  <input
                    type="text"
                    value={form.notes}
                    onChange={(e) => setForm({ ...form, notes: e.target.value })}
                    placeholder="เช่น เรียนรวม 2 กลุ่ม"
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  บันทึก
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
