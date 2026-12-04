import { asc, eq, sql } from "drizzle-orm";
import { db } from "@/db";
import { courses, enrollments } from "@/db/schema";
import { ensureSeeded } from "@/db/records";

export const dynamic = "force-dynamic";

/** GET /api/courses — course catalogue with live seat counts. */
export async function GET() {
  await ensureSeeded();
  const rows = await db.select().from(courses).orderBy(asc(courses.code));

  const counts = await db
    .select({
      courseId: enrollments.courseId,
      n: sql<number>`count(*)::int`,
    })
    .from(enrollments)
    .where(eq(enrollments.status, "Enrolled"))
    .groupBy(enrollments.courseId);

  const byId = new Map(counts.map((c) => [c.courseId, Number(c.n)]));

  return Response.json({
    courses: rows.map((c) => ({
      ...c,
      enrolled: byId.get(c.id) ?? 0,
      seatsLeft: Math.max(0, c.capacity - (byId.get(c.id) ?? 0)),
    })),
  });
}

/** POST /api/courses — publish a new section. */
export async function POST(request: Request) {
  await ensureSeeded();
  const body = await request.json();
  const code = String(body.code ?? "").trim().toUpperCase();
  const title = String(body.title ?? "").trim();
  if (!code || !title) {
    return Response.json({ error: "Course code and title are required." }, { status: 400 });
  }

  const [created] = await db
    .insert(courses)
    .values({
      code,
      title,
      department: body.department || "General",
      credits: Number(body.credits) || 3,
      instructor: body.instructor || "TBA",
      term: body.term || "Fall 2026",
      room: body.room || "TBA",
      schedule: body.schedule || "TBA",
      capacity: Number(body.capacity) || 30,
    })
    .onConflictDoNothing()
    .returning();

  if (!created) {
    return Response.json({ error: "That course code already exists." }, { status: 409 });
  }
  return Response.json({ course: created }, { status: 201 });
}
