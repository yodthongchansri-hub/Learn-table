import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Search, X, Save, CheckCircle2 } from 'lucide-react';

function buildEntityConfigs({ departments, teachers }) {
  return {
    teachers: {
      title: 'ข้อมูลครูผู้สอน',
      subtitle: 'จัดการรายชื่อครู ตำแหน่ง และเกณฑ์ภาระงานสอน (18–50 คาบ/สัปดาห์)',
      fields: [
        { key: 'code', label: 'รหัสครู', required: true, placeholder: '901011' },
        { key: 'fullName', label: 'ชื่อ-สกุล', required: true, placeholder: 'นายตัวอย่าง ทดสอบ' },
        { key: 'shortName', label: 'ชื่อย่อ/ชื่อเล่น', placeholder: 'อ.ตัวอย่าง' },
        { key: 'degree', label: 'วุฒิการศึกษา', placeholder: 'วิทยาศาสตรบัณฑิต' },
        { key: 'rolePosition', label: 'ตำแหน่ง', placeholder: 'ครูผู้สอน' },
        {
          key: 'departmentId',
          label: 'แผนกวิชา',
          type: 'select',
          options: departments.map((d) => ({ value: d.id, label: `${d.code} - ${d.name}` })),
        },
        { key: 'minHours', label: 'คาบขั้นต่ำ/สัปดาห์', type: 'number', defaultValue: 18 },
        { key: 'maxHours', label: 'คาบสูงสุด/สัปดาห์', type: 'number', defaultValue: 50 },
      ],
      columns: [
        { key: 'code', label: 'รหัส' },
        { key: 'fullName', label: 'ชื่อ-สกุล' },
        { key: 'shortName', label: 'ชื่อย่อ' },
        { key: 'degree', label: 'วุฒิการศึกษา' },
        { key: 'rolePosition', label: 'ตำแหน่ง' },
      ],
    },
    subjects: {
      title: 'ข้อมูลรายวิชา',
      subtitle: 'รหัสวิชา ชื่อรายวิชา ท.-ป.-น. และจำนวนคาบสอนต่อสัปดาห์',
      fields: [
        { key: 'code', label: 'รหัสวิชา', required: true, placeholder: '21901-2001' },
        { key: 'name', label: 'ชื่อรายวิชา', required: true, placeholder: 'ชื่อวิชา' },
        { key: 'theoryHours', label: 'ท. (ทฤษฎี)', type: 'number', required: true, defaultValue: 1 },
        { key: 'practiceHours', label: 'ป. (ปฏิบัติ)', type: 'number', required: true, defaultValue: 2 },
        { key: 'credits', label: 'น. (หน่วยกิต)', type: 'number', required: true, defaultValue: 2 },
        { key: 'periodsPerWeek', label: 'ชม./สัปดาห์', type: 'number', required: true, defaultValue: 3 },
        {
          key: 'level',
          label: 'ระดับชั้น',
          type: 'select',
          options: [
            { value: 'ปวช.', label: 'ปวช.' },
            { value: 'ปวส.', label: 'ปวส.' },
          ],
        },
        {
          key: 'defaultRoomType',
          label: 'ประเภทห้อง',
          type: 'select',
          options: [
            { value: 'ปฏิบัติการ', label: 'ปฏิบัติการ' },
            { value: 'ทฤษฎี', label: 'ทฤษฎี' },
            { value: 'สถานประกอบการ', label: 'สถานประกอบการ' },
          ],
        },
      ],
      columns: [
        { key: 'code', label: 'รหัสวิชา' },
        { key: 'name', label: 'ชื่อวิชา' },
        { key: 'theoryHours', label: 'ท.' },
        { key: 'practiceHours', label: 'ป.' },
        { key: 'credits', label: 'น.' },
        { key: 'periodsPerWeek', label: 'ชม.' },
        { key: 'level', label: 'ระดับ' },
      ],
    },
    studentGroups: {
      title: 'ข้อมูลกลุ่มเรียน',
      subtitle: 'กลุ่มเรียนระดับ ปวช. และ ปวส. พร้อมชื่อย่อและจำนวนนักศึกษา',
      fields: [
        { key: 'code', label: 'รหัสกลุ่มเรียน', required: true, placeholder: '692190101' },
        { key: 'name', label: 'ชื่อกลุ่มเรียน', required: true, placeholder: 'เทคโนโลยีสารสนเทศ 1/1' },
        { key: 'shortName', label: 'ชื่อย่อกลุ่มเรียน', required: true, placeholder: 'IT.1/1' },
        {
          key: 'level',
          label: 'ระดับชั้น',
          type: 'select',
          required: true,
          options: ['ปวช. 1', 'ปวช. 2', 'ปวช. 3', 'ปวส. 1', 'ปวส. 2'].map((v) => ({ value: v, label: v })),
        },
        { key: 'studentCount', label: 'จำนวนนักศึกษา', type: 'number', defaultValue: 30 },
        {
          key: 'departmentId',
          label: 'แผนกวิชา',
          type: 'select',
          options: departments.map((d) => ({ value: d.id, label: `${d.code} - ${d.name}` })),
        },
        {
          key: 'advisorTeacherId',
          label: 'ครูที่ปรึกษา',
          type: 'select',
          options: [{ value: '', label: '- ไม่ระบุ -' }, ...teachers.map((t) => ({ value: t.id, label: t.fullName }))],
        },
      ],
      columns: [
        { key: 'code', label: 'รหัสกลุ่ม' },
        { key: 'name', label: 'ชื่อกลุ่มเรียน' },
        { key: 'shortName', label: 'ชื่อย่อ' },
        { key: 'level', label: 'ระดับชั้น' },
        { key: 'studentCount', label: 'จำนวน นศ.' },
      ],
    },
    departments: {
      title: 'ข้อมูลแผนกวิชา',
      subtitle: 'รหัสและชื่อแผนกวิชาภายในสถานศึกษา',
      fields: [
        { key: 'code', label: 'รหัสแผนกวิชา', required: true, placeholder: '901' },
        { key: 'name', label: 'ชื่อแผนกวิชา', required: true, placeholder: 'เทคโนโลยีสารสนเทศและการสื่อสาร' },
        { key: 'shortName', label: 'ชื่อย่อ', placeholder: 'IT' },
      ],
      columns: [
        { key: 'code', label: 'รหัสแผนก' },
        { key: 'name', label: 'ชื่อแผนกวิชา' },
        { key: 'shortName', label: 'ชื่อย่อ' },
      ],
    },
    classrooms: {
      title: 'ข้อมูลห้องเรียน',
      subtitle: 'จัดการห้องเรียน ห้องปฏิบัติการ และสถานที่ฝึกงาน (สถานประกอบการอนุญาตให้จัดซ้อนได้)',
      fields: [
        { key: 'code', label: 'รหัสห้องเรียน', required: true, placeholder: 'IT4' },
        { key: 'name', label: 'ชื่อห้องเรียน', required: true, placeholder: 'ห้องปฏิบัติการคอมพิวเตอร์ 4' },
        {
          key: 'roomType',
          label: 'ประเภทห้อง',
          type: 'select',
          required: true,
          options: [
            { value: 'ปฏิบัติการ', label: 'ปฏิบัติการ' },
            { value: 'ทฤษฎี', label: 'ทฤษฎี' },
            { value: 'สถานประกอบการ', label: 'สถานประกอบการ' },
          ],
        },
        { key: 'capacity', label: 'ความจุ (คน)', type: 'number', defaultValue: 45 },
        { key: 'allowShared', label: 'อนุญาตให้จัดหลายกลุ่มพร้อมกันในคาบเดียว', type: 'checkbox', defaultValue: false },
      ],
      columns: [
        { key: 'code', label: 'รหัสห้อง' },
        { key: 'name', label: 'ชื่อห้องเรียน' },
        { key: 'roomType', label: 'ประเภท' },
        { key: 'capacity', label: 'ความจุ' },
        { key: 'allowShared', label: 'เรียนพร้อมกันได้', render: (v) => (v ? 'ได้' : 'ไม่ได้') },
      ],
    },
    semesters: {
      title: 'ข้อมูลภาคเรียน',
      subtitle: 'กำหนดภาคเรียนและปีการศึกษาที่เปิดใช้งาน',
      fields: [
        { key: 'term', label: 'ภาคเรียนที่', required: true, placeholder: '1 หรือ 2' },
        { key: 'academicYear', label: 'ปีการศึกษา (พ.ศ.)', required: true, placeholder: '2569' },
        { key: 'name', label: 'ชื่อแสดงผล', placeholder: 'ภาคเรียนที่ 2/2569' },
        { key: 'isActive', label: 'ตั้งเป็นภาคเรียนที่ใช้งานอยู่', type: 'checkbox', defaultValue: false },
      ],
      columns: [
        { key: 'term', label: 'ภาคเรียนที่' },
        { key: 'academicYear', label: 'ปีการศึกษา' },
        { key: 'name', label: 'ชื่อแสดงผล' },
        {
          key: 'isActive',
          label: 'สถานะ',
          render: (v) => (v ? 'ใช้งานอยู่ (Active)' : 'ไม่ได้ใช้งาน'),
        },
      ],
    },
  };
}

export function InstitutionSettingsView({ settings, onSave }) {
  const [form, setForm] = useState({
    schoolName: settings?.schoolName || '',
    departmentName: settings?.departmentName || '',
    departmentHeadName: settings?.signatories?.departmentHeadName || '',
    departmentHeadTitle: settings?.signatories?.departmentHeadTitle || 'หัวหน้าแผนกวิชา',
    curriculumHeadName: settings?.signatories?.curriculumHeadName || '',
    curriculumHeadTitle: settings?.signatories?.curriculumHeadTitle || 'หัวหน้างานพัฒนาหลักสูตรฯ',
    deputyDirectorName: settings?.signatories?.deputyDirectorName || '',
    deputyDirectorTitle: settings?.signatories?.deputyDirectorTitle || 'รองผู้อำนวยการฝ่ายวิชาการ',
    directorName: settings?.signatories?.directorName || '',
    directorTitle: settings?.signatories?.directorTitle || 'ผู้อำนวยการ',
    activitySubjectCode: settings?.signatories?.activitySubjectCode || '30000-2002',
    activitySubjectName: settings?.signatories?.activitySubjectName || 'กิจกรรมองค์การวิชาชีพ 1',
    includeFlagCeremony: settings?.signatories?.includeFlagCeremony ?? true,
    includePlcRow: settings?.signatories?.includePlcRow ?? true,
  });
  const [saved, setSaved] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    await onSave({
      schoolName: form.schoolName.trim(),
      departmentName: form.departmentName.trim(),
      workingDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
      periodsPerDay: 11,
      signatories: {
        departmentHeadName: form.departmentHeadName.trim(),
        departmentHeadTitle: form.departmentHeadTitle.trim(),
        curriculumHeadName: form.curriculumHeadName.trim(),
        curriculumHeadTitle: form.curriculumHeadTitle.trim(),
        deputyDirectorName: form.deputyDirectorName.trim(),
        deputyDirectorTitle: form.deputyDirectorTitle.trim(),
        directorName: form.directorName.trim(),
        directorTitle: form.directorTitle.trim(),
        activitySubjectCode: form.activitySubjectCode.trim(),
        activitySubjectName: form.activitySubjectName.trim(),
        includeFlagCeremony: Boolean(form.includeFlagCeremony),
        includePlcRow: Boolean(form.includePlcRow),
      },
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
  };

  return (
    <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm max-w-4xl">
      <div className="mb-6">
        <h2 className="text-xl font-bold text-slate-900">ข้อมูลชื่อสถานศึกษา &amp; แบบฟอร์มตารางสอน</h2>
        <p className="text-sm text-slate-500">
          กำหนดชื่อสถานศึกษา แผนก คาบกิจกรรม และรายชื่อผู้ลงนามท้ายตารางสอน 4 ตำแหน่ง
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อสถานศึกษา</label>
            <input
              type="text"
              required
              value={form.schoolName}
              onChange={(e) => setForm({ ...form, schoolName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อแผนกวิชาหลัก</label>
            <input
              type="text"
              value={form.departmentName}
              onChange={(e) => setForm({ ...form, departmentName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">รหัสวิชากิจกรรม (พุธ คาบ 8–9)</label>
            <input
              type="text"
              value={form.activitySubjectCode}
              onChange={(e) => setForm({ ...form, activitySubjectCode: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">ชื่อวิชากิจกรรม</label>
            <input
              type="text"
              value={form.activitySubjectName}
              onChange={(e) => setForm({ ...form, activitySubjectName: e.target.value })}
              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.includeFlagCeremony}
              onChange={(e) => setForm({ ...form, includeFlagCeremony: e.target.checked })}
              className="rounded border-slate-300"
            />
            แสดงคอลัมน์กิจกรรมหน้าเสาธง (08:00–08:30) ในตารางพิมพ์
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={form.includePlcRow}
              onChange={(e) => setForm({ ...form, includePlcRow: e.target.checked })}
              className="rounded border-slate-300"
            />
            แสดงแถว PLC ในตารางสรุปรายวิชา
          </label>
        </div>

        <div>
          <h3 className="text-sm font-bold text-slate-800 mb-3">รายชื่อผู้ลงนามท้ายตารางสอน (4 ตำแหน่ง)</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {[
              ['departmentHeadName', 'departmentHeadTitle', 'ตำแหน่งที่ 1 (หัวหน้าแผนก)'],
              ['curriculumHeadName', 'curriculumHeadTitle', 'ตำแหน่งที่ 2 (พัฒนาหลักสูตรฯ)'],
              ['deputyDirectorName', 'deputyDirectorTitle', 'ตำแหน่งที่ 3 (รองฯ ฝ่ายวิชาการ)'],
              ['directorName', 'directorTitle', 'ตำแหน่งที่ 4 (ผู้อำนวยการ)'],
            ].map(([nameKey, titleKey, label]) => (
              <div key={nameKey} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="text-xs font-semibold text-slate-500">{label}</div>
                <input
                  type="text"
                  value={form[nameKey]}
                  onChange={(e) => setForm({ ...form, [nameKey]: e.target.value })}
                  placeholder="ชื่อ-สกุล"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm bg-white"
                />
                <input
                  type="text"
                  value={form[titleKey]}
                  onChange={(e) => setForm({ ...form, [titleKey]: e.target.value })}
                  placeholder="ชื่อตำแหน่ง"
                  className="w-full rounded-lg border border-slate-300 px-2.5 py-1.5 text-xs bg-white"
                />
              </div>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Save className="w-4 h-4" />
            บันทึกการตั้งค่า
          </button>
          {saved && (
            <span className="inline-flex items-center gap-1 text-sm font-semibold text-emerald-600">
              <CheckCircle2 className="w-4 h-4" />
              บันทึกเรียบร้อย
            </span>
          )}
        </div>
      </form>
    </div>
  );
}

export default function MasterCrudView({
  entityKey,
  items,
  departments,
  teachers,
  onSaveItem,
  onDeleteItem,
}) {
  const configs = useMemo(
    () => buildEntityConfigs({ departments, teachers }),
    [departments, teachers]
  );
  const config = configs[entityKey];

  const [query, setQuery] = useState('');
  const [editingItem, setEditingItem] = useState(null);
  const [formData, setFormData] = useState({});

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter((item) =>
      Object.values(item).some((v) => String(v ?? '').toLowerCase().includes(q))
    );
  }, [items, query]);

  const openCreate = () => {
    const defaults = {};
    for (const f of config.fields) {
      if (f.defaultValue !== undefined) defaults[f.key] = f.defaultValue;
      else if (f.type === 'select') defaults[f.key] = f.options?.[0]?.value ?? '';
      else if (f.type === 'checkbox') defaults[f.key] = false;
      else defaults[f.key] = '';
    }
    setEditingItem({ isNew: true });
    setFormData(defaults);
  };

  const openEdit = (item) => {
    setEditingItem(item);
    setFormData({ ...item });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { ...formData };
    for (const f of config.fields) {
      if (f.type === 'number') payload[f.key] = Number(payload[f.key] ?? 0);
      if (f.type === 'checkbox') payload[f.key] = Boolean(payload[f.key]);
    }
    if (!payload.id) {
      payload.id = payload.code ? String(payload.code).trim() : `${entityKey}-${Date.now()}`;
    }
    if (entityKey === 'teachers') {
      payload.unavailableSlots = payload.unavailableSlots || [];
      payload.homeroomSlot = payload.homeroomSlot ?? null;
    }
    if (entityKey === 'subjects') {
      payload.isActivity = Boolean(payload.isActivity);
      payload.departmentId = payload.departmentId || departments[0]?.id || '901';
    }
    await onSaveItem(entityKey, payload);
    setEditingItem(null);
  };

  if (!config) return null;

  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
      <div className="p-6 border-b border-slate-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">{config.title}</h2>
          <p className="text-sm text-slate-500">{config.subtitle}</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ค้นหา..."
              className="pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-sm w-48 sm:w-60 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
          >
            <Plus className="w-4 h-4" />
            เพิ่มข้อมูล
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm text-left">
          <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
            <tr>
              <th className="px-4 py-3 font-semibold w-12">#</th>
              {config.columns.map((col) => (
                <th key={col.key} className="px-4 py-3 font-semibold">
                  {col.label}
                </th>
              ))}
              <th className="px-4 py-3 font-semibold text-right w-28">จัดการ</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={config.columns.length + 2} className="px-4 py-8 text-center text-slate-400">
                  ไม่พบข้อมูล
                </td>
              </tr>
            ) : (
              filtered.map((item, idx) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-3 text-slate-400">{idx + 1}</td>
                  {config.columns.map((col) => (
                    <td key={col.key} className="px-4 py-3 text-slate-800">
                      {col.render ? col.render(item[col.key], item) : item[col.key] ?? '-'}
                    </td>
                  ))}
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <button
                      type="button"
                      onClick={() => openEdit(item)}
                      className="p-1.5 text-slate-500 hover:text-indigo-600 rounded-lg hover:bg-indigo-50"
                      title="แก้ไข"
                    >
                      <Pencil className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (window.confirm('ยืนยันการลบข้อมูลรายการนี้?')) {
                          onDeleteItem(entityKey, item.id);
                        }
                      }}
                      className="p-1.5 text-slate-500 hover:text-rose-600 rounded-lg hover:bg-rose-50 ml-1"
                      title="ลบ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {editingItem && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-900">
                {editingItem.isNew ? `เพิ่ม${config.title}` : `แก้ไข${config.title}`}
              </h3>
              <button
                type="button"
                onClick={() => setEditingItem(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-500"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              {config.fields.map((f) => (
                <div key={f.key}>
                  {f.type === 'checkbox' ? (
                    <label className="inline-flex items-center gap-2 text-sm font-medium text-slate-700">
                      <input
                        type="checkbox"
                        checked={Boolean(formData[f.key])}
                        onChange={(e) => setFormData({ ...formData, [f.key]: e.target.checked })}
                        className="rounded border-slate-300"
                      />
                      {f.label}
                    </label>
                  ) : (
                    <>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        {f.label} {f.required && <span className="text-rose-500">*</span>}
                      </label>
                      {f.type === 'select' ? (
                        <select
                          required={f.required}
                          value={formData[f.key] ?? ''}
                          onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
                        >
                          {f.options.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <input
                          type={f.type || 'text'}
                          required={f.required}
                          value={formData[f.key] ?? ''}
                          placeholder={f.placeholder}
                          onChange={(e) => setFormData({ ...formData, [f.key]: e.target.value })}
                          className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                        />
                      )}
                    </>
                  )}
                </div>
              ))}
              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setEditingItem(null)}
                  className="px-4 py-2 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  ยกเลิก
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold"
                >
                  บันทึกข้อมูล
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
