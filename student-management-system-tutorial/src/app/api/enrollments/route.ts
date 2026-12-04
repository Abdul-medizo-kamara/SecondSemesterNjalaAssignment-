import { and, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments, students } from "@/db/schema";
import { ensureSeeded, recomputeStudentRecord } from "@/db/records";

export const dynamic = "force-dynamic";

/** GET /api/enrollments?courseId= — gradebook roster joined against both tables. */
export async function GET(request: Request) {
  await ensureSeeded();
  const { searchParams } = new URL(request.url);
  const courseId = searchParams.get("courseId");

  const rows = await db
    .select({
      id: enrollments.id,
      studentId: enrollments.studentId,
      courseId: enrollments.courseId,
      term: enrollments.term,
      status: enrollments.status,
      grade: enrollments.grade,
      attendance: enrollments.attendance,
      recordedOn: enrollments.recordedOn,
      studentNo: students.studentNo,
      firstName: students.firstName,
      lastName: students.lastName,
      program: students.program,
      year: students.year,
      gpa: students.gpa,
      code: courses.code,
      title: courses.title,
      instructor: courses.instructor,
      credits: courses.credits,
      capacity: courses.capacity,
      schedule: courses.schedule,
      room: courses.room,
    })
    .from(enrollments)
    .innerJoin(students, eq(enrollments.studentId, students.id))
    .innerJoin(courses, eq(enrollments.courseId, courses.id))
    .where(courseId ? eq(enrollments.courseId, Number(courseId)) : undefined)
    .orderBy(desc(enrollments.recordedOn), students.lastName);

  return Response.json({ enrollments: rows, count: rows.length });
}

/** POST /api/enrollments — add a student to a section. */
export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json();
  const studentId = Number(body.studentId);
  const courseId = Number(body.courseId);
  if (!studentId || !courseId) {
    return Response.json({ error: "studentId and courseId are required." }, { status: 400 });
  }

  const [section] = await db.select().from(courses).where(eq(courses.id, courseId));
  if (!section) {
    return Response.json({ error: "Section not found." }, { status: 404 });
  }

  const [{ n }] = await db
    .select({ n: sql<number>`count(*)::int` })
    .from(enrollments)
    .where(and(eq(enrollments.courseId, courseId), eq(enrollments.status, "Enrolled")));

  if (Number(n) >= section.capacity) {
    return Response.json(
      { error: `${section.code} is at capacity (${section.capacity} seats).` },
      { status: 409 },
    );
  }

  const [created] = await db
    .insert(enrollments)
    .values({
      studentId,
      courseId,
      term: section.term,
      status: "Enrolled",
      attendance: 100,
    })
    .onConflictDoNothing()
    .returning();

  if (!created) {
    return Response.json(
      { error: "That student is already on this roster." },
      { status: 409 },
    );
  }
  return Response.json({ enrollment: created }, { status: 201 });
}

/** PATCH /api/enrollments — record a grade, attendance mark, or drop. */
export async function PATCH(request: Request) {
  await ensureSeeded();
  const body = await request.json();
  const id = Number(body.id);
  if (!id) return Response.json({ error: "id is required." }, { status: 400 });

  const allowed: Record<string, unknown> = {};
  if ("grade" in body) allowed.grade = body.grade === "" ? null : String(body.grade);
  if ("attendance" in body) allowed.attendance = Number(body.attendance);
  if ("status" in body) allowed.status = String(body.status);

  if (Object.keys(allowed).length === 0) {
    return Response.json({ error: "Nothing to update." }, { status: 400 });
  }

  const [updated] = await db
    .update(enrollments)
    .set(allowed)
    .where(eq(enrollments.id, id))
    .returning();

  if (!updated) {
    return Response.json({ error: "Enrolment not found." }, { status: 404 });
  }
  await recomputeStudentRecord(updated.studentId);

  return Response.json({ enrollment: updated });
}
