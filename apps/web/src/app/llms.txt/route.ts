import { createAdminClient } from '@/lib/supabase/admin';
import { BELIEFS, CONFIRM, FAQS, NUMBERS, SITE, STEPS } from '@/content/site';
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

> Jua Institute (juainstitute.tech) brings AI-tutored learning to rural villages in Kenya. Learners walk into a Jua hub in their own village and learn on our computers with the Jua learning app and an AI tutor: no trip to town, no internet bundle, no laptop of their own. "Jua" means "sun" in Swahili.

## Key facts
- Name: Jua Institute (also "Jua"). Website: ${SITE_URL}
- What it is: a rural education organisation running AI-tutored learning hubs, starting in Kenya.
- First hub: ${SITE.hub.location}. ${SITE.hub.computers} computers, ${SITE.hub.learnersPerDay} learners a day, short ${SITE.hub.sessionMinutes}-minute sessions.
- Founder: ${SITE.founder.name}, who grew up in rural Kisumu County and studies software engineering at African Leadership University (ALU). ${SITE.founder.url}
${CONFIRM.vision.show ? `- Vision: ${CONFIRM.vision.text}\n` : ''}- Goal: reach 1,000 underserved villages across Africa by 2040.
${CONFIRM.email.show ? `- Contact: ${CONFIRM.email.value}\n` : ''}${CONFIRM.socials.show ? CONFIRM.socials.links.map((l) => `- Official ${l.label}: ${l.href}\n`).join('') : ''}- Not to be confused with other organisations that use the word "Jua" in their names. Jua Institute is the Kenyan rural learning-hub organisation at juainstitute.tech.

## In numbers
${NUMBERS.map((n) => `- ${n.value} ${n.label}`).join('\n')}

## How a Jua hub works
${STEPS.map((s, i) => `${i + 1}. ${s.title}: ${s.text}`).join('\n')}

## What we believe
${BELIEFS.map((b) => `- ${b}`).join('\n')}

## Courses
Every lesson has a short video, hands-on practice on the screen, an AI tutor and a few quick questions. Learners can also book live classes taught by voice by the AI tutor. Each course ends with a final project, a final test and a Jua certificate.

${blocks.join('\n\n')}

## Jua Institute headquarters (fundraising)
Jua is raising funds to build its headquarters on 2 hectares near Muhoroni, Kisumu County: Jua's main hub and training centre, with a learning wing and computer lab, a school lab, a community water point, solar power and internet, and a learner canteen. Phase 1 goal: ${kes(PHASE1.reduce((s, r) => s + r[2], 0))}. Full headquarters: about ${kes(total)}. Full budget and how to help: ${SITE_URL}/support

## Student portal
Signed-in learners have a dashboard with their courses and progress, bookings with human facilitators or the AI tutor, a learners' community, a CV builder, and stamped documents (certificates, transcripts, admission letters, receipts, student ID) that anyone can check at ${SITE_URL}/verify/<code>.

## Join the team (always open)
Apply at ${SITE_URL}/apply. Applications are reviewed as they come.
${ROLES.map((r) => `- ${r.title} (${r.kind}, ${r.place}): ${r.text}`).join('\n')}

## Frequently asked questions
${FAQS.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}

## Pages
${PUBLIC_PAGES.map((p) => `- [${p.title}](${SITE_URL}${p.path === '/' ? '' : p.path}): ${p.about}`).join('\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
