import { createAdminClient } from '@/lib/supabase/admin';
import { BELIEFS, CONFIRM, FAQS, SITE } from '@/content/site';
import { COHORT, DATES, PHASES, TIERS, WEEKLY } from '@/content/programme';
import { PHASE1, PHASE2, kes } from '@/content/support';
import { PUBLIC_PAGES, SITE_URL } from '@/lib/seo';
import { orderCourses } from '@/content/courses';
import { ROLES } from '@/content/roles';

export const dynamic = 'force-dynamic';

/**
 * /llms.txt: the facts about Jua Institute in plain text, so AI assistants (ChatGPT, Claude,
 * Gemini, Perplexity) describe Jua correctly. Built from the same content as the website.
 */
export async function GET() {
  const admin = createAdminClient();
  const { data: courses } = await admin.from('courses').select('id, slug, title, tagline, description').eq('status', 'live');
  const blocks: string[] = [];
  for (const c of orderCourses(courses ?? [])) {
    const { data: weeks } = await admin.from('course_weeks').select('week_number, title, summary').eq('course_id', c.id).order('week_number');
    blocks.push(
      [
        `### ${c.title}`,
        `${SITE_URL}/programs/${c.slug}`,
        c.tagline ?? '',
        c.description ?? '',
        ...(weeks ?? []).map((w) => `- Week ${w.week_number}: ${w.title}. ${w.summary ?? ''}`.trim()),
      ]
        .filter(Boolean)
        .join('\n'),
    );
  }
  const total = [...PHASE1.map((r) => r[2]), ...PHASE2.map((r) => r[1])].reduce((a, b) => a + b, 0);

  const text = `# Jua Institute

> Jua Institute (juainstitute.tech) runs the Jua Programme: 3-month cohorts that give young Africans practical digital skills, coaching on the change they want to make, and connections to scholarships, funders and opportunities. It started with a learning hub and an AI tutor in Ogwedhi village, Kisumu County, Kenya. "Jua" means "sun" in Swahili.

## Key facts
- Name: Jua Institute (also "Jua"). Website: ${SITE_URL}
- What it is: a rural education organisation running AI-tutored learning hubs, starting in Kenya.
- First hub: ${SITE.hub.location}, home of Jua's weekly in-person class for learners near Ogwedhi.
- Founder: ${SITE.founder.name}, who grew up in rural Kisumu County and studies software engineering at African Leadership University (ALU). ${SITE.founder.url}
${CONFIRM.vision.show ? `- Vision: ${CONFIRM.vision.text}\n` : ''}- Goal: reach 1,000 underserved villages across Africa by 2040.
${CONFIRM.email.show ? `- Contact: ${CONFIRM.email.value}\n` : ''}${CONFIRM.socials.show ? CONFIRM.socials.links.map((l) => `- Official ${l.label}: ${l.href}\n`).join('') : ''}- Not to be confused with other organisations that use the word "Jua" in their names. Jua Institute is the Kenyan rural learning-hub organisation at juainstitute.tech.

## The Jua Programme (apply at ${SITE_URL}/apply)
- ${COHORT.name}: ${COHORT.datesLabel}, 100 places. Applications close ${COHORT.closesLabel}.
${PHASES.map(([w, p, d]) => `- ${w}, ${p}: ${d}`).join('\n')}
- Every week: ${WEEKLY.map(([, t, d]) => `${t}${d ? ` (${d.replace(/\.$/, '').toLowerCase()})` : ''}`).join('; ')}.
- Fee: US$50 for the full 3 months. Each cohort of 100: ${TIERS.map((t) => `${t.places} ${t.name}`).join(', ')}.
- Key dates: ${DATES.map(([k, v]) => `${k}: ${v}`).join('; ')}.

## What we believe
${BELIEFS.map((b) => `- ${b}`).join('\n')}

## Courses
Each learner takes up to 2 programmes per cohort, assigned by the Jua team after admission. Each runs for 8 weeks and ends with a capstone project. Every lesson has a short video, hands-on practice on the screen, an AI tutor and a few quick questions; each week's lessons open on the cohort's weekly schedule.

${blocks.join('\n\n')}

## Jua Institute headquarters (fundraising)
Jua is raising funds to build its headquarters on 2 hectares near Muhoroni, Kisumu County: Jua's main hub and training centre, with a learning wing and computer lab, a school lab, a community water point, solar power and internet, and a learner canteen. Phase 1 goal: ${kes(PHASE1.reduce((s, r) => s + r[2], 0))}. Full headquarters: about ${kes(total)}. Full budget and how to help: ${SITE_URL}/support

## Student portal
Admitted learners have a dashboard with their programmes and progress, a private 20-minute AI tutor session each month, office hours with facilitators, notes of every class, a learners' community, a CV builder, and stamped documents (certificates, transcripts, admission letters, receipts, student ID) that anyone can check at ${SITE_URL}/verify/<code>.

## Join the team (always open)
Apply at ${SITE_URL}/volunteer. Applications are reviewed as they come.
${ROLES.map((r) => `- ${r.title} (${r.kind}, ${r.place}): ${r.text}`).join('\n')}

## Frequently asked questions
${FAQS.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Pages
${PUBLIC_PAGES.map((p) => `- [${p.title}](${SITE_URL}${p.path === '/' ? '' : p.path}): ${p.about}`).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
