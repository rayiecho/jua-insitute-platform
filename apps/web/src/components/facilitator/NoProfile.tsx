/** Shown to Learning & support staff on pages that belong to one facilitator (hours, profile). */
export function NoProfile() {
  return (
    <div className="rounded-3xl bg-white p-8 text-center">
      <h1 className="font-serif text-2xl font-semibold text-ink">This page belongs to a facilitator</h1>
      <p className="mt-2 text-ink/60">You are viewing as staff. To have your own office hours, add yourself in Admin → Live learning → Facilitators.</p>
    </div>
  );
}
