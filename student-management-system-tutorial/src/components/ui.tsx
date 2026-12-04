import type { ReactNode } from "react";

/* ----------------------------------------------------------------- types -- */

export type Student = {
  id: number;
  studentNo: string;
  firstName: string;
  lastName: string;
  email: string;
  program: string;
  year: number;
  status: string;
  advisor: string;
  gpa: number;
  credits: number;
  stampedOn: string | null;
  enrolledOn: string;
};

export type Course = {
  id: number;
  code: string;
  title: string;
  department: string;
  credits: number;
  instructor: string;
  term: string;
  room: string;
  schedule: string;
  capacity: number;
  enrolled?: number;
  seatsLeft?: number;
};

export type EnrollRow = {
  id: number;
  studentId: number;
  courseId: number;
  term: string;
  status: string;
  grade: string | null;
  attendance: number;
  recordedOn: string;
  studentNo: string;
  firstName: string;
  lastName: string;
  program: string;
  year: number;
  gpa: number;
  code: string;
  title: string;
  instructor: string;
  credits: number;
  capacity: number;
  schedule: string;
  room: string;
};

export type Stats = {
  activeStudents: number;
  totalStudents: number;
  programs: number;
  avgGpa: number;
  sections: number;
  seats: number;
  seatsFilled: number;
  seatsPercent: number;
  enrollments: number;
  creditHours: number;
  attendance: number;
  capacity: Array<{ id: number; code: string; title: string; capacity: number; enrolled: number }>;
  recent: Array<{
    id: number;
    recordedOn: string;
    grade: string | null;
    status: string;
    studentNo: string;
    name: string;
    code: string;
    title: string;
  }>;
};

export const GRADE_OPTIONS = [
  "A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F",
];

export const PROGRAMS = [
  "B.Sc. Computer Science",
  "B.A. History",
  "B.Eng. Electrical Eng.",
  "B.Sc. Biology",
  "B.A. Economics",
  "B.F.A. Studio Art",
  "B.Sc. Mathematics",
  "Undeclared",
];

/* --------------------------------------------------------------- helpers -- */

export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  const data = (await res.json().catch(() => ({}))) as { error?: string };
  if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
  return data as T;
}

export function fmtDate(iso: string | null | undefined) {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return `${String(d.getDate()).padStart(2, "0")} ${d.toLocaleString("en-GB", { month: "short" })}`;
}

/* -------------------------------------------------------------- elements -- */

export function Chip({ value }: { value: string }) {
  const tone: Record<string, string> = {
    Active: "border-indigo text-indigo",
    Enrolled: "border-indigo text-indigo",
    Probation: "border-stamp text-stamp",
    Dropped: "border-stamp text-stamp",
    "On Leave": "border-muted text-muted border-dashed",
    Completed: "border-ledger text-ledger",
    Graduated: "border-ledger text-ledger",
  };
  return (
    <span
      className={`caps inline-flex items-center rounded-[2px] border px-1.5 py-[3px] ${
        tone[value] ?? "border-rule text-muted"
      }`}
    >
      {value}
    </span>
  );
}

export function SectionHead({
  index,
  title,
  note,
  action,
}: {
  index: string;
  title: string;
  note?: string;
  action?: ReactNode;
}) {
  return (
    <div className="mb-4 flex items-end justify-between gap-4 border-b-2 border-ink pb-2">
      <div className="flex items-baseline gap-3">
        <span className="font-mono text-[11px] font-medium tracking-widest text-stamp tnum">
          {index}
        </span>
        <h2 className="font-display text-[1.55rem] font-semibold leading-none tracking-tight text-ink">
          {title}
        </h2>
        {note ? <span className="caps hidden text-muted sm:inline">{note}</span> : null}
      </div>
      {action}
    </div>
  );
}

export function Empty({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center gap-3 border border-dashed border-rule px-6 py-14 text-center">
      <span className="font-display text-2xl italic text-muted">Nothing on file</span>
      <p className="caps max-w-xs text-muted">{message}</p>
    </div>
  );
}

export function Loading({ rows = 5 }: { rows?: number }) {
  return (
    <div className="animate-pulse space-y-3 py-4" aria-busy="true" aria-label="Loading records">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <div className="h-3 w-24 bg-band" />
          <div className="h-3 flex-1 bg-band/70" />
          <div className="h-3 w-16 bg-band" />
        </div>
      ))}
    </div>
  );
}

export function Notice({ tone, children }: { tone: "error" | "ok"; children: ReactNode }) {
  return (
    <p
      className={`caps border px-3 py-2 ${
        tone === "error"
          ? "border-stamp bg-stamp/5 text-stamp"
          : "border-ledger bg-ledger/5 text-ledger"
      }`}
      role="status"
    >
      {children}
    </p>
  );
}
