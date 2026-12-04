import { eq } from "drizzle-orm";
import { db } from "@/db";
import { enrollments, students } from "@/db/schema";

export const dynamic = "force-dynamic";

/** PATCH /api/students/:id — amend a record (stamp, status, advisor…). */
export async function PATCH(
  request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const body = await request.json();
  const allowed: Record<string, unknown> = {};
  for (const key of [
    "firstName", "lastName", "email", "program", "year",
    "status", "advisor", "gpa", "credits", "stampedOn",
  ]) {
    if (key in body) allowed[key] = body[key];
  }
  if (Object.keys(allowed).length === 0) {
    return Response.json({ error: "Nothing to update." }, { status: 400 });
  }

  const [updated] = await db
    .update(students)
    .set(allowed)
    .where(eq(students.id, Number(id)))
    .returning();

  if (!updated) {
    return Response.json({ error: "Record not found." }, { status: 404 });
  }
  return Response.json({ student: updated });
}

/** DELETE /api/students/:id — strike a record and its enrolments. */
export async function DELETE(
  _request: Request,
  ctx: { params: Promise<{ id: string }> },
) {
  const { id } = await ctx.params;
  const studentId = Number(id);

  await db.delete(enrollments).where(eq(enrollments.studentId, studentId));
  const deleted = await db
    .delete(students)
    .where(eq(students.id, studentId))
    .returning({ id: students.id });

  if (deleted.length === 0) {
    return Response.json({ error: "Record not found." }, { status: 404 });
  }
  return Response.json({ ok: true });
}
