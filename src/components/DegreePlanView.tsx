import { useState } from 'react';
import {
  FileSpreadsheet,
  KeyRound,
  LayoutGrid,
  List,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  Trash2,
} from 'lucide-react';
import type { I18nDict } from '../data/i18n';
import type {
  AppState,
  CourseCategory,
  CourseStatus,
  PlanCourse,
  PlanFilter,
  PlanViewMode,
} from '../types/academic';
import { isCourseAvailable } from '../utils/academicEngine';

interface DegreePlanViewProps {
  state: AppState;
  dict: I18nDict;
  onSetFilter: (filter: PlanFilter) => void;
  onSetViewMode: (mode: PlanViewMode) => void;
  onChangeStatus: (code: string, status: CourseStatus) => void;
  onUndoCompleted: (code: string) => void;
  onOpenAddPlanCourse: () => void;
  onOpenEditPlanCourse: (course: PlanCourse) => void;
  onDeletePlanCourse: (code: string) => void;
  onOpenBulkImport: () => void;
}

export function DegreePlanView({
  state,
  dict,
  onSetFilter,
  onSetViewMode,
  onChangeStatus,
  onUndoCompleted,
  onOpenAddPlanCourse,
  onOpenEditPlanCourse,
  onDeletePlanCourse,
  onOpenBulkImport,
}: DegreePlanViewProps) {
  const isAr = state.lang === 'ar';
  const [search, setSearch] = useState('');
  const internCh = Number(state.config.internshipCh) || 75;

  const completedSet = new Set(
    state.plan.filter((p) => p.status === 'completed').map((p) => p.code.toUpperCase())
  );
  const completedCh = state.plan
    .filter((p) => p.status === 'completed')
    .reduce((sum, p) => sum + (Number(p.ch) || 0), 0);

  const counts: Record<PlanFilter, number> = {
    all: state.plan.length,
    available: state.plan.filter(
      (c) => isCourseAvailable(c, completedSet, completedCh, internCh) && c.status === 'remaining'
    ).length,
    current: state.plan.filter((c) => c.status === 'current').length,
    completed: state.plan.filter((c) => c.status === 'completed').length,
    gateway: state.plan.filter((c) => c.isGateway).length,
  };

  const filters: { key: PlanFilter; labelAr: string; labelEn: string }[] = [
    { key: 'all', labelAr: `الكل (${counts.all})`, labelEn: `All (${counts.all})` },
    {
      key: 'available',
      labelAr: `متاحة الآن (${counts.available})`,
      labelEn: `Available (${counts.available})`,
    },
    {
      key: 'current',
      labelAr: `قيد الدراسة (${counts.current})`,
      labelEn: `Current (${counts.current})`,
    },
    {
      key: 'completed',
      labelAr: `المكتملة (${counts.completed})`,
      labelEn: `Completed (${counts.completed})`,
    },
    {
      key: 'gateway',
      labelAr: `المفاتيح (${counts.gateway})`,
      labelEn: `Gateways (${counts.gateway})`,
    },
  ];

  const categories: { key: CourseCategory; titleAr: string; titleEn: string }[] = [
    { key: 'university', titleAr: 'متطلبات الجامعة', titleEn: 'University Requirements' },
    { key: 'college', titleAr: 'متطلبات الكلية', titleEn: 'College Requirements' },
    { key: 'major', titleAr: 'متطلبات التخصص الإجبارية', titleEn: 'Major Requirements' },
    {
      key: 'elective',
      titleAr: 'المقررات الاختيارية والتدريب الميداني',
      titleEn: 'Electives & Field Internship',
    },
  ];

  const query = search.trim().toLowerCase();

  const matchesFilter = (c: PlanCourse) => {
    const available = isCourseAvailable(c, completedSet, completedCh, internCh);
    if (state.planFilter === 'available' && !(available && c.status === 'remaining')) return false;
    if (state.planFilter === 'current' && c.status !== 'current') return false;
    if (state.planFilter === 'completed' && c.status !== 'completed') return false;
    if (state.planFilter === 'gateway' && !c.isGateway) return false;

    if (query) {
      return (
        c.code.toLowerCase().includes(query) ||
        (c.nameAr || '').toLowerCase().includes(query) ||
        (c.nameEn || '').toLowerCase().includes(query)
      );
    }
    return true;
  };

  const filteredSections = categories
    .map((cat) => ({
      ...cat,
      courses: state.plan.filter((c) => c.cat === cat.key && matchesFilter(c)),
    }))
    .filter((sec) => sec.courses.length > 0);

  const renderStatusText = (c: PlanCourse, available: boolean) => {
    if (c.status === 'completed') {
      return (
        <span className="text-emerald-600 dark:text-emerald-400 font-bold">
          {isAr ? 'مكتملة' : 'Completed'}
          {c.finalLetter ? ` (${c.finalLetter})` : ''}
        </span>
      );
    }
    if (c.status === 'current') {
      return (
        <span className="text-amber-600 dark:text-amber-400 font-bold">
          {isAr ? 'قيد الدراسة' : 'In Progress'}
        </span>
      );
    }
    if (c.status === 'withdrawn') {
      return (
        <span className="text-slate-500 dark:text-slate-400 font-semibold">
          {isAr ? 'منسحب (W)' : 'Withdrawn (W)'}
        </span>
      );
    }
    if (c.status === 'retake') {
      return (
        <span className="text-rose-600 dark:text-rose-400 font-bold">
          {isAr ? 'إعادة' : 'Retake'}
        </span>
      );
    }
    if (available) {
      return (
        <span className="text-sky-600 dark:text-sky-400 font-bold">
          {isAr ? 'متاحة للتسجيل' : 'Available'}
        </span>
      );
    }
    return (
      <span className="text-slate-400 dark:text-slate-500 inline-flex items-center gap-1 font-medium">
        <Lock className="w-3 h-3" />
        <span>{isAr ? 'مغلقة' : 'Locked'}</span>
      </span>
    );
  };

  const formatPrereqs = (c: PlanCourse) => {
    if (!c.prereqs || c.prereqs.length === 0) return isAr ? 'لا يوجد' : 'None';
    return c.prereqs
      .map((p) => (p === '75_CH' ? (isAr ? `${internCh} ساعة` : `${internCh} CH`) : p))
      .join(' + ');
  };

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {isAr
                ? `خريطة التخصص التفاعلية (${state.config.totalCh} ساعة)`
                : `Interactive Degree Plan (${state.config.totalCh} CH)`}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{dict.planSub}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenBulkImport}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-white/[0.06] hover:bg-slate-200 dark:hover:bg-white/[0.1] text-xs font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-sky-500" />
              <span>{dict.bulkImport}</span>
            </button>
            <button
              type="button"
              onClick={onOpenAddPlanCourse}
              className="px-3.5 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 text-xs font-extrabold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>{dict.newCourse}</span>
            </button>

            <div className="flex items-center bg-slate-100 dark:bg-[#0B0E14] p-1 rounded-xl border border-slate-200 dark:border-white/[0.08]">
              <button
                type="button"
                onClick={() => onSetViewMode('cards')}
                aria-label="Cards view"
                className={`p-1.5 rounded-lg transition-colors ${
                  state.planViewMode === 'cards'
                    ? 'bg-white dark:bg-[#12161F] text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onSetViewMode('table')}
                aria-label="Table view"
                className={`p-1.5 rounded-lg transition-colors ${
                  state.planViewMode === 'table'
                    ? 'bg-white dark:bg-[#12161F] text-amber-600 dark:text-amber-400 shadow-xs'
                    : 'text-slate-500 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Search & Segmented Filters */}
        <div className="flex flex-col lg:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={dict.searchPlaceholder}
              className="w-full bg-slate-50 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-xl ps-10 pe-4 py-2 text-xs text-slate-900 dark:text-white placeholder:text-slate-400 focus:border-amber-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-[#0B0E14] rounded-xl border border-slate-200 dark:border-white/[0.08] overflow-x-auto">
            {filters.map((f) => {
              const active = state.planFilter === f.key;
              return (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => onSetFilter(f.key)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors shrink-0 ${
                    active
                      ? 'bg-white dark:bg-[#181D29] text-slate-900 dark:text-amber-400 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {isAr ? f.labelAr : f.labelEn}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Filtered Plan Content */}
      {filteredSections.length === 0 ? (
        <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl p-10 text-center space-y-3">
          <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
            {isAr
              ? 'لا توجد مقررات مطابقة للبحث أو الفلتر الحالي.'
              : 'No courses match your search or selected filter.'}
          </p>
          {(state.planFilter !== 'all' || search) && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
                onSetFilter('all');
              }}
              className="px-4 py-2 rounded-xl bg-amber-500/15 text-amber-700 dark:text-amber-400 text-xs font-bold"
            >
              {isAr ? 'عرض جميع المقررات' : 'Show All Courses'}
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-6">
          {filteredSections.map((section) => {
            const catHours = section.courses.reduce((sum, c) => sum + (Number(c.ch) || 0), 0);
            return (
              <div key={section.key} className="space-y-3">
                <div className="flex items-center justify-between px-1">
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100">
                    {isAr
                      ? `${section.titleAr} · ${catHours} ساعة`
                      : `${section.titleEn} · ${catHours} CH`}
                  </h3>
                  <span className="text-xs text-slate-500 dark:text-slate-400 font-num">
                    {section.courses.length} {isAr ? 'مقررات' : 'Courses'}
                  </span>
                </div>

                {state.planViewMode === 'cards' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {section.courses.map((c) => {
                      const available = isCourseAvailable(c, completedSet, completedCh, internCh);
                      const title = isAr ? c.nameAr : c.nameEn || c.nameAr;

                      return (
                        <div
                          key={c.code}
                          className={`bg-white dark:bg-[#12161F] border rounded-2xl p-4 flex flex-col justify-between gap-3 transition-colors ${
                            c.status === 'completed'
                              ? 'border-emerald-500/35'
                              : c.status === 'current'
                                ? 'border-amber-500/40'
                                : 'border-slate-200 dark:border-white/[0.08]'
                          }`}
                        >
                          <div>
                            <div className="flex items-center justify-between gap-2 text-xs">
                              <div className="flex items-center gap-1.5 font-num">
                                <span className="font-extrabold text-amber-600 dark:text-amber-400">
                                  {c.code}
                                </span>
                                <span className="text-slate-400">·</span>
                                <span className="text-slate-500 dark:text-slate-400">
                                  {c.ch} {dict.chShort}
                                </span>
                                {c.isGateway && (
                                  <KeyRound
                                    className="w-3 h-3 text-amber-500"
                                    aria-label="Gateway course"
                                  />
                                )}
                              </div>
                              {renderStatusText(c, available)}
                            </div>

                            <h4 className="text-sm font-bold text-slate-900 dark:text-white mt-2 leading-snug">
                              {title}
                            </h4>
                          </div>

                          {c.status === 'completed' && (
                            <div className="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200/70 dark:border-white/[0.06]">
                              <span className="text-emerald-700 dark:text-emerald-400 font-num font-semibold">
                                {typeof c.finalScore === 'number'
                                  ? `${c.finalScore}% (${c.finalLetter || ''})`
                                  : isAr
                                    ? 'محتسبة في المنجز'
                                    : 'Counted in CH'}
                              </span>
                              <button
                                type="button"
                                onClick={() => onUndoCompleted(c.code)}
                                className="text-amber-600 dark:text-amber-400 hover:underline font-bold inline-flex items-center gap-1"
                              >
                                <RotateCcw className="w-3 h-3" />
                                <span>{dict.undoLabel}</span>
                              </button>
                            </div>
                          )}

                          <div className="pt-3 border-t border-slate-200/80 dark:border-white/[0.07] flex items-center justify-between gap-2">
                            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                              {isAr ? 'المتطلب: ' : 'Prereq: '}
                              <span className="font-semibold text-slate-700 dark:text-slate-200 font-num">
                                {formatPrereqs(c)}
                              </span>
                            </p>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => onOpenEditPlanCourse(c)}
                                title={dict.editLabel}
                                className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.07] text-slate-500 hover:text-sky-500 flex items-center justify-center transition-colors"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => onDeletePlanCourse(c.code)}
                                title={dict.deleteLabel}
                                className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 flex items-center justify-center transition-colors"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                              <select
                                value={c.status}
                                onChange={(e) =>
                                  onChangeStatus(c.code, e.target.value as CourseStatus)
                                }
                                aria-label={`Status for ${c.code}`}
                                className="bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-800 dark:text-white focus:border-amber-500 focus:outline-none"
                              >
                                <option value="remaining">{isAr ? 'متبقية' : 'Remaining'}</option>
                                <option value="current">{isAr ? 'مسجلة' : 'Current'}</option>
                                <option value="completed">{isAr ? 'مكتملة' : 'Completed'}</option>
                                <option value="withdrawn">{isAr ? 'منسحب W' : 'Withdrawn'}</option>
                                <option value="retake">{isAr ? 'إعادة' : 'Retake'}</option>
                              </select>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="bg-white dark:bg-[#12161F] border border-slate-200 dark:border-white/[0.08] rounded-2xl overflow-hidden">
                    <div className="overflow-x-auto">
                      <table className="w-full text-start text-xs">
                        <thead className="bg-slate-50 dark:bg-[#0B0E14] text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-white/[0.08]">
                          <tr>
                            <th className="py-3 px-4 font-bold">{isAr ? 'الرمز' : 'Code'}</th>
                            <th className="py-3 px-4 font-bold">{isAr ? 'المقرر' : 'Course'}</th>
                            <th className="py-3 px-4 font-bold text-center">
                              {isAr ? 'الساعات' : 'CH'}
                            </th>
                            <th className="py-3 px-4 font-bold">
                              {isAr ? 'المتطلب السابق' : 'Prerequisites'}
                            </th>
                            <th className="py-3 px-4 font-bold">{isAr ? 'الحالة' : 'Status'}</th>
                            <th className="py-3 px-4 font-bold text-end">
                              {isAr ? 'الإجراءات' : 'Actions'}
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200/70 dark:divide-white/[0.06]">
                          {section.courses.map((c) => {
                            const available = isCourseAvailable(
                              c,
                              completedSet,
                              completedCh,
                              internCh
                            );
                            const title = isAr ? c.nameAr : c.nameEn || c.nameAr;

                            return (
                              <tr
                                key={c.code}
                                className="hover:bg-slate-50/80 dark:hover:bg-white/[0.02]"
                              >
                                <td className="py-3 px-4 font-extrabold text-amber-600 dark:text-amber-400 font-num whitespace-nowrap">
                                  {c.code}
                                </td>
                                <td className="py-3 px-4 font-semibold text-slate-900 dark:text-white">
                                  {title}
                                </td>
                                <td className="py-3 px-4 text-center text-slate-600 dark:text-slate-300 font-num">
                                  {c.ch}
                                </td>
                                <td className="py-3 px-4 text-slate-500 dark:text-slate-400 font-num">
                                  {formatPrereqs(c)}
                                </td>
                                <td className="py-3 px-4 whitespace-nowrap">
                                  {renderStatusText(c, available)}
                                </td>
                                <td className="py-3 px-4 text-end whitespace-nowrap">
                                  <div className="inline-flex items-center gap-1.5">
                                    {c.status === 'completed' && (
                                      <button
                                        type="button"
                                        onClick={() => onUndoCompleted(c.code)}
                                        className="px-2 py-1 rounded-lg bg-amber-500/12 text-amber-700 dark:text-amber-400 text-[11px] font-bold"
                                      >
                                        {dict.undoLabel}
                                      </button>
                                    )}
                                    <button
                                      type="button"
                                      onClick={() => onOpenEditPlanCourse(c)}
                                      className="w-7 h-7 rounded-lg hover:bg-slate-100 dark:hover:bg-white/[0.07] text-slate-500 hover:text-sky-500 inline-flex items-center justify-center"
                                    >
                                      <Pencil className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => onDeletePlanCourse(c.code)}
                                      className="w-7 h-7 rounded-lg hover:bg-rose-500/10 text-slate-500 hover:text-rose-500 inline-flex items-center justify-center"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                    <select
                                      value={c.status}
                                      onChange={(e) =>
                                        onChangeStatus(c.code, e.target.value as CourseStatus)
                                      }
                                      className="bg-slate-100 dark:bg-[#0B0E14] border border-slate-200 dark:border-white/10 rounded-lg px-2 py-1 text-[11px] font-bold text-slate-800 dark:text-white"
                                    >
                                      <option value="remaining">
                                        {isAr ? 'متبقية' : 'Remaining'}
                                      </option>
                                      <option value="current">
                                        {isAr ? 'مسجلة' : 'Current'}
                                      </option>
                                      <option value="completed">
                                        {isAr ? 'مكتملة' : 'Completed'}
                                      </option>
                                      <option value="withdrawn">
                                        {isAr ? 'منسحب W' : 'Withdrawn'}
                                      </option>
                                      <option value="retake">{isAr ? 'إعادة' : 'Retake'}</option>
                                    </select>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
