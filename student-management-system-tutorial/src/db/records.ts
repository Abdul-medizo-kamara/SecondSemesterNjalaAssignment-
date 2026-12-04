import { eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments, students } from "@/db/schema";

export const GRADE_POINTS: Record<string, number> = {
  "A+": 4.0,
  A: 4.0,
  "A-": 3.7,
  "B+": 3.3,
  B: 3.0,
  "B-": 2.7,
  "C+": 2.3,
  C: 2.0,
  "C-": 1.7,
  D: 1.0,
  F: 0.0,
};

/* ------------------------------------------------------------------ seed -- */

const PROGRAMS = [
  "B.Sc. Computer Science",
  "B.A. History",
  "B.Eng. Electrical Eng.",
  "B.Sc. Biology",
  "B.A. Economics",
  "B.F.A. Studio Art",
  "B.Sc. Mathematics",
];

const ADVISORS = [
  "Dr. A. Okafor",
  "Prof. M. Hale",
  "Dr. L. Vogt",
  "Dr. R. Menon",
  "Prof. D. Achebe",
  "Prof. Y. Tanaka",
  "Dr. C. Vogel",
];

const NAMES: Array<[string, string]> = [
  ["Amara", "Nwachukwu"], ["Jonas", "Lindqvist"], ["Priya", "Raghunathan"],
  ["Mateo", "Alvarez"], ["Nadia", "Haddad"], ["Elias", "Whitfield"],
  ["Yuki", "Mori"], ["Kwame", "Boateng"], ["Sofia", "Petrova"],
  ["Daniel", "Okonjo"], ["Ingrid", "Sørensen"], ["Hana", "Al-Mansour"],
  ["Theo", "Baptiste"], ["Leila", "Rahimi"], ["Marcus", "Delacroix"],
  ["Anya", "Volkova"], ["Samir", "Chaudhary"], ["Clara", "Eriksen"],
  ["Oscar", "Ferreira"], ["Zainab", "Yusuf"], ["Henrik", "Larsen"],
  ["Camille", "Rousseau"], ["Dmitri", "Kovacs"], ["Ruth", "Adeyemi"],
  ["Lorenzo", "Bianchi"], ["Mei", "Tanaka"], ["Idris", "Bello"],
  ["Freya", "Andersen"], ["Nikolai", "Petrov"], ["Isabel", "Cruz"],
];

const SEED_COURSES: Array<{
  code: string; title: string; department: string; credits: number;
  instructor: string; room: string; schedule: string; capacity: number;
}> = [
  { code: "CS-340", title: "Database Systems", department: "Computer Science", credits: 4, instructor: "Dr. Amara Okafor", room: "Hall B 214", schedule: "MWF 09:10", capacity: 36 },
  { code: "CS-210", title: "Data Structures & Algorithms", department: "Computer Science", credits: 4, instructor: "Dr. Jonas Reyes", room: "Hall B 118", schedule: "TTh 11:00", capacity: 32 },
  { code: "CS-415", title: "Machine Learning", department: "Computer Science", credits: 3, instructor: "Dr. Amara Okafor", room: "Hall C 302", schedule: "TTh 14:00", capacity: 24 },
  { code: "HIST-208", title: "Cities & Empire", department: "History", credits: 3, instructor: "Prof. Miriam Hale", room: "Old Hall 7", schedule: "MWF 13:00", capacity: 30 },
  { code: "HIST-116", title: "Archival Methods", department: "History", credits: 2, instructor: "Prof. Miriam Hale", room: "Old Hall 3", schedule: "W 15:00", capacity: 18 },
  { code: "EE-305", title: "Signals & Systems", department: "Electrical Eng.", credits: 4, instructor: "Dr. Petros Nikos", room: "Eng. 120", schedule: "TTh 08:30", capacity: 26 },
  { code: "EE-220", title: "Circuits I", department: "Electrical Eng.", credits: 4, instructor: "Dr. Lena Vogt", room: "Eng. 104", schedule: "MWF 10:00", capacity: 34 },
  { code: "BIO-250", title: "Genetics", department: "Biology", credits: 4, instructor: "Dr. Rahul Menon", room: "Sci. Lab 3", schedule: "TTh 09:45", capacity: 28 },
  { code: "BIO-110", title: "Cell Biology", department: "Biology", credits: 3, instructor: "Dr. Sofia Duarte", room: "Sci. Lab 1", schedule: "MWF 11:15", capacity: 40 },
  { code: "ECON-301", title: "Econometrics", department: "Economics", credits: 3, instructor: "Prof. Daniel Achebe", room: "Mason 220", schedule: "TTh 13:15", capacity: 34 },
  { code: "ART-190", title: "Drawing I", department: "Studio Art", credits: 2, instructor: "Prof. Yuki Tanaka", room: "Annex 4", schedule: "MW 14:00", capacity: 16 },
  { code: "MATH-260", title: "Linear Algebra", department: "Mathematics", credits: 4, instructor: "Dr. Clara Vogel", room: "Hall A 110", schedule: "MWF 08:00", capacity: 36 },
];

const GRADE_LADDER = ["A+", "A", "A-", "B+", "B", "B-", "C+", "C", "C-", "D", "F"];
const GRADE_WEIGHTS = [0.06, 0.13, 0.13, 0.15, 0.16, 0.1, 0.1, 0.08, 0.04, 0.03, 0.02];

let seedState = 20260921;
function rnd() {
  seedState = (seedState * 1664525 + 1013904223) % 4294967296;
  return seedState / 4294967296;
}
function weightedGrade() {
  const r = rnd();
  let acc = 0;
  for (let i = 0; i < GRADE_LADDER.length; i++) {
    acc += GRADE_WEIGHTS[i];
    if (r <= acc) return GRADE_LADDER[i];
  }
  return "B";
}

export async function recomputeStudentRecord(studentId: number) {
  const rows = await db
    .select({ grade: enrollments.grade, credits: courses.credits })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(eq(enrollments.studentId, studentId));

  const graded = rows.filter((r) => r.grade && GRADE_POINTS[r.grade] !== undefined);
  if (graded.length === 0) return;

  const gpa =
    graded.reduce((sum, r) => sum + GRADE_POINTS[r.grade as string], 0) / graded.length;
  const credits = graded
    .filter((r) => r.grade !== "F")
    .reduce((sum, r) => sum + (r.credits ?? 0), 0);

  await db
    .update(students)
    .set({ gpa: Math.round(gpa * 100) / 100, credits })
    .where(eq(students.id, studentId));
}

let seeding: Promise<void> | null = null;

/** Idempotent — only runs when the students table is empty. */
export function ensureSeeded(): Promise<void> {
  if (!seeding) {
    seeding = runSeed().catch((err) => {
      seeding = null;
      throw err;
    });
  }
  return seeding;
}

async function runSeed() {
  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(students);
  if (Number(n) > 0) return;

  const studentRows = NAMES.map(([first, last], i) => {
    const program = PROGRAMS[i % PROGRAMS.length];
    const year = (i % 4) + 1;
    const status =
      i % 11 === 0 ? "On Leave" : i % 13 === 0 ? "Probation" : "Active";
    return {
      studentNo: `MSU-${String(240100 + i * 7).padStart(6, "0")}`,
      firstName: first,
      lastName: last,
      email: `${first.toLowerCase()}.${last.toLowerCase().replace(/[^a-z]/g, "")}@meridian.edu`,
      program,
      year,
      status,
      advisor: ADVISORS[i % ADVISORS.length],
      gpa: 0,
      credits: 0,
      enrolledOn: `202${4 + (i % 3)}-0${(i % 9) + 1}-1${i % 9}`,
    };
  });

  await db.insert(students).values(studentRows).onConflictDoNothing();

  await db
    .insert(courses)
    .values(
      SEED_COURSES.map((c) => ({ ...c, term: "Fall 2026" })),
    )
    .onConflictDoNothing();

  const allStudents = await db.select().from(students);
  const allCourses = await db.select().from(courses);

  const seen = new Set<string>();
  const filled = new Map<number, number>();
  const enrollRows: Array<{
    studentId: number; courseId: number; term: string; status: string;
    grade: string | null; attendance: number;
  }> = [];

  for (const s of allStudents) {
    const load = 4 + Math.floor(rnd() * 3);
    const shuffled = [...allCourses].sort(() => rnd() - 0.5).slice(0, load);
    for (const c of shuffled) {
      const key = `${s.id}-${c.id}-Fall 2026`;
      if (seen.has(key)) continue;
      if ((filled.get(c.id) ?? 0) >= c.capacity) continue;
      seen.add(key);
      filled.set(c.id, (filled.get(c.id) ?? 0) + 1);
      const graded = rnd() < 0.55;
      enrollRows.push({
        studentId: s.id,
        courseId: c.id,
        term: "Fall 2026",
        status: "Enrolled",
        grade: graded ? weightedGrade() : null,
        attendance: 68 + Math.floor(rnd() * 33),
      });
    }
  }

  await db.insert(enrollments).values(enrollRows).onConflictDoNothing();

  for (const s of allStudents) await recomputeStudentRecord(s.id);
}
