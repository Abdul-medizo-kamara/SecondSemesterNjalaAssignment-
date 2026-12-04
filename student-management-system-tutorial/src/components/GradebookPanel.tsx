"use client";

import { motion } from "framer-motion";
import { UserPlus } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  GRADE_OPTIONS,
  Loading,
  Notice,
  SectionHead,
  api,
  type Course,
  type EnrollRow,
  type Student,
} from "./ui";

const POINTS: Record<string, number> = {
  "A+": 4, A: 4, "A-": 3.7, "B+": 3.3, B: 3, "B-": 2.7,
  "C+": 2.3, C: 2, "C-": 1.7, D: 1, F: 0,
};

export default function GradebookPanel() {
  const [courses, setCourses] = useState<Course[]>([]);
  const [activeId, setActiveId] = useState<number | null>(null);
  const [roster, setRoster] = useState<EnrollRow[]>([]);
  const [allStudents, setAllStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [addId, setAddId] = useState("");

  useEffect(() => {
    api<{ courses: Course[] }>("/api/courses")
      .then((d) => {
        setCourses(d.courses);
        if (d.courses.length) setActiveId((prev) => prev ?? d.courses[0].id);
      })
      .catch((e: Error) => setError(e.message));
    api<{ students: Student[] }>("/api/students")
      .then((d) => setAllStudents(d.students))
      .catch(() => undefined);
  }, []);

  const loadRoster = useCallback(async () => {
    if (activeId == null) return;
    setLoading(true);
    try {
      const d = await api<{ enrollments: EnrollRow[] }>(
        `/api/enrollments?courseId=${activeId}`,
      );
      setRoster(d.enrollments);
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, [activeId]);

  useEffect(() => {
    loadRoster();
  }, [loadRoster]);

  const course = useMemo(
    () => courses.find((c) => c.id === activeId) ?? null,
    [courses, activeId],
  );

  const graded = roster.filter((r) => r.grade && POINTS[r.grade] !== undefined);
  const meanPoints = graded.length
    ? graded.reduce((n, r) => n + POINTS[r.grade as string], 0) / graded.length
    : 0;
  const meanAttendance = roster.length
    ? Math.round(roster.reduce((n, r) => n + r.attendance, 0) / roster.length)
    : 0;

  async function save(row: EnrollRow, patch: Record<string, unknown>) {
    setError(null);
    try {
      await api("/api/enrollments", {
        method: "PATCH",
        body: JSON.stringify({ id: row.id, ...patch }),
      });
      setFlash(`${row.lastName} — record updated.`);
      await loadRoster();
    } catch (e) {
      setError((e as Error).message);
    }
  }

  async function addToRoster(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !addId) return;
    setError(null);
    try {
      await api("/api/enrollments", {
        method: "POST",
        body: JSON.stringify({ studentId: Number(addId), courseId: activeId }),
      });
      setFlash("Student added to the roster.");
      setAddId("");
      await loadRoster();
    } catch (err) {
      setError((err as Error).message);
    }
  }

  const rosterIds = new Set(roster.map((r) => r.studentId));
  const candidates = allStudents.filter((s) => !rosterIds.has(s.id));

  return (
    <div>
      <SectionHead
        index="01"
        title="Gradebook"
        note={course ? `${course.code} · ${course.term}` : undefined}
        action={
          <span className="caps hidden text-muted sm:inline">
            grades post to the student record immediately
          </span>
        }
      />

      {/* section tabs — small folder tabs */}
      <div className="-mx-1 mb-7 flex gap-1 overflow-x-auto pb-1">
        {courses.map((c) => {
          const active = c.id === activeId;
          return (
            <button
              key={c.id}
              onClick={() => setActiveId(c.id)}
              className={`tab-cut shrink-0 px-4 pt-2 pb-1.5 transition-colors ${
                active ? "bg-indigo text-[#f4f0e5]" : "bg-band/80 text-muted hover:text-ink"
              }`}
            >
              <span className="caps whitespace-nowrap">{c.code}</span>
            </button>
          );
        })}
        {!courses.length && <span className="caps text-muted">Loading sections…</span>}
      </div>

      {error && (
        <div className="mb-4">
          <Notice tone="error">{error}</Notice>
        </div>
      )}
      {flash && (
        <div className="mb-4">
          <Notice tone="ok">{flash}</Notice>
        </div>
      )}

      {course && (
        <div className="mb-7 grid grid-cols-2 gap-x-6 gap-y-4 border-y border-rule py-4 md:grid-cols-4">
          <Meta label="Section" value={`${course.code} — ${course.title}`} mono={false} />
          <Meta label="Instructor" value={course.instructor} mono={false} />
          <Meta label="Meets" value={`${course.schedule} · ${course.room}`} mono />
          <Meta
            label="Roster"
            value={`${roster.length} / ${course.capacity} seats`}
            mono
          />
          <Meta label="Mean grade point" value={meanPoints ? meanPoints.toFixed(2) : "—"} mono />
          <Meta label="Grades recorded" value={`${graded.length} of ${roster.length}`} mono />
          <Meta label="Mean attendance" value={`${meanAttendance}%`} mono />
          <Meta label="Credit hours" value={String(course.credits)} mono />
        </div>
      )}

      {loading && !roster.length ? (
        <Loading rows={6} />
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] border-collapse text-left">
            <thead>
              <tr className="border-b-2 border-ink">
                <th className="caps py-2 pr-3 text-muted">Student no.</th>
                <th className="caps py-2 pr-3 text-muted">Name</th>
                <th className="caps hidden py-2 pr-3 text-muted md:table-cell">Programme</th>
                <th className="caps py-2 pr-3 text-right text-muted">Attend.</th>
                <th className="caps py-2 pr-3 text-center text-muted">Grade</th>
                <th className="caps py-2 pr-3 text-right text-muted">Pts</th>
                <th className="caps hidden py-2 text-right text-muted sm:table-cell">Cum. GPA</th>
              </tr>
            </thead>
            <tbody>
              {roster.map((r, i) => (
                <motion.tr
                  key={r.id}
                  initial={{ opacity: 0, y: 5 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: Math.min(i * 0.02, 0.3), duration: 0.26 }}
                  className="ledger-row align-middle"
                >
                  <td className="py-2 pr-3 font-mono text-[12.5px] tnum text-muted">
                    {r.studentNo}
                  </td>
                  <td className="py-2 pr-3">
                    <span className="font-display text-[15.5px] font-semibold text-ink">
                      {r.lastName}, {r.firstName}
                    </span>
                  </td>
                  <td className="hidden py-2 pr-3 text-[13px] text-muted md:table-cell">
                    {r.program}
                  </td>
                  <td className="py-2 pr-3 text-right">
                    <input
                      type="number"
                      min={0}
                      max={100}
                      value={r.attendance}
                      onChange={(e) => save(r, { attendance: e.target.value })}
                      className="field w-16 py-1 text-right font-mono text-[13px] tnum"
                      aria-label={`Attendance for ${r.firstName} ${r.lastName}`}
                    />
                    <span className="ml-1 text-[12px] text-muted">%</span>
                  </td>
                  <td className="py-2 pr-3 text-center">
                    <select
                      value={r.grade ?? ""}
                      onChange={(e) => save(r, { grade: e.target.value })}
                      className="field w-20 py-1 text-center font-mono text-[13px] font-semibold"
                      aria-label={`Grade for ${r.firstName} ${r.lastName}`}
                    >
                      <option value="">—</option>
                      {GRADE_OPTIONS.map((g) => (
                        <option key={g} value={g}>
                          {g}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-2 pr-3 text-right font-mono text-sm tnum text-indigo">
                    {r.grade ? POINTS[r.grade]?.toFixed(1) ?? "—" : "—"}
                  </td>
                  <td className="hidden py-2 text-right font-mono text-sm tnum text-ink sm:table-cell">
                    {r.gpa.toFixed(2)}
                  </td>
                </motion.tr>
              ))}
              {roster.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-10 text-center">
                    <span className="font-display text-xl italic text-muted">
                      Nobody has registered for this section yet.
                    </span>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      <form
        onSubmit={addToRoster}
        className="mt-8 flex flex-wrap items-end gap-3 border-t-2 border-ink pt-5"
      >
        <label className="block min-w-[240px] flex-1">
          <span className="caps mb-1 block text-muted">Add a student to this roster</span>
          <select
            className="field"
            value={addId}
            onChange={(e) => setAddId(e.target.value)}
            disabled={!candidates.length}
          >
            <option value="">
              {candidates.length
                ? "Choose a record…"
                : "Every record is already on this roster"}
            </option>
            {candidates.map((s) => (
              <option key={s.id} value={s.id}>
                {s.studentNo} — {s.lastName}, {s.firstName}
              </option>
            ))}
          </select>
        </label>
        <button className="btn btn-ink" type="submit" disabled={!addId}>
          <UserPlus size={13} /> Enrol
        </button>
      </form>
    </div>
  );
}

function Meta({
  label,
  value,
  mono,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="caps text-muted">{label}</dt>
      <dd
        className={`mt-1 text-[14.5px] leading-tight text-ink ${
          mono ? "font-mono tnum" : "font-display font-semibold"
        }`}
      >
        {value}
      </dd>
    </div>
  );
}
