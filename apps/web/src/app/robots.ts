import type { MetadataRoute } from 'next';
import { SITE_URL } from '@/lib/seo';

// Search engines and AI assistants (ChatGPT, Claude, Gemini, Perplexity…) are all welcome on the
// public pages. Learner and staff areas stay out of search.
const PRIVATE = ['/admin', '/api/', '/dashboard', '/learn/', '/session/', '/dev/', '/auth/', '/login', '/enroll', '/assess', '/tutor', '/certificate/', '/document/', '/verify/', '/facilitator', '/session-report/', '/team'];
const AI_BOTS = ['GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-SearchBot', 'Claude-User', 'anthropic-ai', 'Google-Extended', 'PerplexityBot', 'Perplexity-User', 'Applebot-Extended', 'Bingbot', 'meta-externalagent', 'CCBot'];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: '*', allow: '/', disallow: PRIVATE },
      { userAgent: AI_BOTS, allow: ['/', '/llms.txt'], disallow: PRIVATE },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
