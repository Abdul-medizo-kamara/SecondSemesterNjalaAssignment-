import { desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments, students } from "@/db/schema";
import { ensureSeeded } from "@/db/records";

export const dynamic = "force-dynamic";

/** GET /api/stats — registrar summary figures for the overview sheet. */
export async function GET() {
  await ensureSeeded();

  const [headcount] = await db
    .select({
      active: sql<number>`count(*) filter (where ${students.status} = 'Active')::int`,
      total: sql<number>`count(*)::int`,
      programs: sql<number>`count(distinct ${students.program})::int`,
      avgGpa: sql<number>`round(avg(${students.gpa})::numeric, 2)`,
    })
    .from(students);

  const [sections] = await db
    .select({
      sections: sql<number>`count(*)::int`,
      seats: sql<number>`coalesce(sum(${courses.capacity}), 0)::int`,
    })
    .from(courses);

  const [load] = await db
    .select({
      enrollments: sql<number>`count(*) filter (where ${enrollments.status} = 'Enrolled')::int`,
      creditHours: sql<number>`coalesce(sum(${courses.credits}), 0)::int`,
      attendance: sql<number>`round(avg(${enrollments.attendance})::int)`,
    })
    .from(enrollments)
    .innerJoin(courses, eq(enrollments.courseId, courses.id));

  const seatCounts = await db
    .select({
      id: courses.id,
      code: courses.code,
      title: courses.title,
      capacity: courses.capacity,
      enrolled: sql<number>`count(${enrollments.id})::int`,
    })
    .from(courses)
    .leftJoin(
      enrollments,
      sql`${enrollments.courseId} = ${courses.id} and ${enrollments.status} = 'Enrolled'`,
    )
    .groupBy(courses.id, courses.code, courses.title, courses.capacity)
    .orderBy(desc(sql`count(${enrollments.id})`));

  const recent = await db
    .select({
      id: enrollments.id,
      recordedOn: enrollments.recordedOn,
      grade: enrollments.grade,
      status: enrollments.status,
      studentNo: students.studentNo,
      name: sql<string>`concat(${students.firstName}, ' ', ${students.lastName})`,
      code: courses.code,
      title: courses.title,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .orderBy(desc(enrollments.id))
    .limit(9);

  const totalSeats = Number(sections.seats) || 1;

  return Response.json({
    activeStudents: Number(headcount.active),
    totalStudents: Number(headcount.total),
    programs: Number(headcount.programs),
    avgGpa: Number(headcount.avgGpa ?? 0),
    sections: Number(sections.sections),
    seats: Number(sections.seats),
    seatsFilled: Number(load.enrollments),
    seatsPercent: Math.round((Number(load.enrollments) / totalSeats) * 100),
    enrollments: Number(load.enrollments),
    creditHours: Number(load.creditHours),
    attendance: Number(load.attendance ?? 0),
    capacity: seatCounts
      .map((s) => ({ ...s, enrolled: Number(s.enrolled) }))
      .slice(0, 5),
    recent,
  });
}
