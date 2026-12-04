/**
 * Runs inside the preview frame (sandboxed, no network): forwards console output and errors,
 * replaces alert/confirm/prompt with a small message in the page, stops wa.me / tel: links from
 * leaving, and answers the parent's checks. Serialised with toString(), so it must not use
 * anything from outside the function.
 */
/* eslint-disable @typescript-eslint/no-explicit-any */
function harness() {
  const post = (m: any) => parent.postMessage(m, '*');
  const errors: string[] = [];
  const logs: string[] = [];
  const fmt = (a: any[]) => a.map((x) => (typeof x === 'string' ? x : (() => { try { return JSON.stringify(x); } catch { return String(x); } })())).join(' ');
  // Page lines in the call stack; the editor works out which file and line they belong to.
  const where = () => ((new Error().stack ?? '').match(/about:srcdoc:\d+/g) ?? []).map((x) => Number(x.slice(13)));
  (['log', 'info', 'warn', 'error'] as const).forEach((level) => {
    const orig = (console as any)[level].bind(console);
    (console as any)[level] = (...a: any[]) => {
      const text = fmt(a);
      if (level === 'error') errors.push(text);
      logs.push(text);
      post({ type: 'jua-console', level, text, lines: where() });
      orig(...a);
    };
  });
  window.addEventListener('error', (e) => {
    const text = `${e.message}${e.lineno ? ` (line ${e.lineno})` : ''}`;
    errors.push(text);
    post({ type: 'jua-console', level: 'error', text: e.message, lines: e.lineno ? [e.lineno] : [] });
  });
  // The console's input line: run what the learner typed in this page, and show the answer.
  const show = (v: any): string => {
    if (v === undefined) return 'undefined';
    if (typeof v === 'string') return JSON.stringify(v);
    if (typeof v === 'function') return `function ${v.name || ''}() { … }`;
    if (v instanceof Element) return v.outerHTML.length > 240 ? `${v.outerHTML.slice(0, 240)}…` : v.outerHTML;
    if (v instanceof NodeList || v instanceof HTMLCollection) return `${v.constructor.name}(${v.length}) [${Array.from(v).slice(0, 5).map((x) => `<${(x as Element).tagName?.toLowerCase()}>`).join(', ')}${v.length > 5 ? ', …' : ''}]`;
    try {
      return JSON.stringify(v) ?? String(v);
    } catch {
      return String(v);
    }
  };
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.type !== 'jua-eval') return;
    try {
      post({ type: 'jua-console', level: 'result', text: show((0, eval)(d.code)) });
    } catch (err: any) {
      post({ type: 'jua-console', level: 'error', text: err && err.name ? `${err.name}: ${err.message}` : String(err) });
    }
  });
  const note = (text: string) => {
    const d = document.createElement('div');
    d.textContent = text;
    d.setAttribute('style', 'position:fixed;left:8px;right:8px;bottom:8px;z-index:99999;background:#17140F;color:#fff;font:14px sans-serif;padding:10px 12px;border-radius:10px');
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 2500);
  };
  (window as any).alert = (m: any) => note(`Message: ${m}`);
  (window as any).confirm = (m: any) => (note(`Question: ${m} (OK)`), true);
  (window as any).prompt = (m: any) => (note(`Question: ${m}`), '');
  document.addEventListener(
    'click',
    (e) => {
      const a = (e.target as Element)?.closest?.('a');
      if (!a) return;
      const href = a.getAttribute('href') ?? '';
      if (href.startsWith('#')) return;
      e.preventDefault();
      if (/wa\.me|whatsapp/i.test(href)) note('This would open WhatsApp.');
      else if (href.startsWith('tel:')) note('This would open the phone app.');
      else note(`This link goes to ${href}`);
    },
    true,
  );

  // ------------------------------------------------------------ checks
  // Lessons write a[href^=#]; CSS needs the value in quotes.
  const fix = (s: string) => s.replace(/\[([\w-]+)([\^$*|~]?=)([^\]"']+)\]/g, '[$1$2"$3"]');
  const q = (s: string) => {
    try {
      return Array.from(document.querySelectorAll(fix(s)));
    } catch {
      return [];
    }
  };
  const rgb = (c: string) => (c.match(/[\d.]+/g) ?? []).map(Number);
  const lum = (c: number[]) => {
    const f = (v: number) => {
      const x = v / 255;
      return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]);
  };
  const bgOf = (el: Element | null): number[] => {
    for (let e = el; e; e = e.parentElement) {
      const c = rgb(getComputedStyle(e).backgroundColor);
      if (c.length >= 3 && (c.length < 4 || c[3] > 0.5)) return c;
    }
    return [255, 255, 255];
  };
  const contrastOk = (sel: string) => {
    const els = q(sel);
    if (!els.length) return false;
    // The element itself, and the text inside it.
    const targets = [els[0], ...Array.from(els[0].querySelectorAll('p, li, h1, h2, h3, span, td, a, label')).slice(0, 30)];
    return targets.every((el) => {
      if (!(el.textContent ?? '').trim() && el !== els[0]) return true;
      const fg = rgb(getComputedStyle(el).color);
      const bg = bgOf(el);
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x);
      return (a + 0.05) / (b + 0.05) >= 4.5;
    });
  };
  const headingsInOrder = () => {
    const hs = q('h1, h2, h3, h4, h5, h6').map((h) => Number(h.tagName[1]));
    if (!hs.length || hs[0] !== 1 || hs.filter((h) => h === 1).length !== 1) return false;
    return hs.every((h, i) => i === 0 || h <= hs[i - 1] + 1);
  };
  const attr = (el: Element, name: string) => el.getAttribute(`data-jua-${name}`) ?? el.getAttribute(name);
  const attrCheck = (spec: string) => {
    const base = spec.split('[')[0] || '*';
    const conds = [...spec.matchAll(/\[([^\]]+)\]/g)].map((m) => m[1]);
    return q(base).some((el) =>
      conds.every((c) => {
        const words = /^([\w-]+)>=(\d+)words$/.exec(c);
        if (words) return ((attr(el, words[1]) ?? '').trim().split(/\s+/).filter(Boolean).length) >= Number(words[2]);
        const pre = /^([\w-]+)\^=(.*)$/.exec(c);
        if (pre) return pre[2].split('|').some((p) => (attr(el, pre[1]) ?? '').startsWith(p));
        const eq = /^([\w-]+)=(.*)$/.exec(c);
        if (eq) return attr(el, eq[1]) === eq[2].replace(/^["']|["']$/g, '');
        return el.hasAttribute(c);
      }),
    );
  };
  const textSnap = () => q('body *').filter((e) => !e.children.length || ['P', 'OUTPUT', 'SPAN', 'DIV', 'H2', 'H3', 'STRONG'].includes(e.tagName)).map((e) => [e, e.textContent ?? ''] as const);
  const clickChange = (spec: string) => {
    const [a, b] = spec.split('->');
    const btn = document.querySelector(a) as HTMLElement | null;
    const out = document.querySelector(b);
    if (!btn || !out) return false;
    const before = out.textContent ?? '';
    btn.click();
    const after = out.textContent ?? '';
    return after.trim() !== '' && after !== before;
  };
  const clickToggle = (spec: string) => {
    const [a, b] = spec.split('->');
    const [sel, cls] = [b.slice(0, b.lastIndexOf('.')), b.slice(b.lastIndexOf('.') + 1)];
    const btn = document.querySelector(a) as HTMLElement | null;
    const el = document.querySelector(sel);
    if (!btn || !el) return false;
    const had = el.classList.contains(cls);
    btn.click();
    const once = el.classList.contains(cls);
    btn.click();
    return once !== had && el.classList.contains(cls) === had;
  };
  const calcTest = (spec: string) => {
    const [input, expected] = spec.split('->');
    const box = document.querySelector('input[type=number], input') as HTMLInputElement | null;
    const btn = document.querySelector('button') as HTMLElement | null;
    if (!box || !btn) return false;
    const snap = textSnap();
    box.value = input === 'empty' ? '' : input;
    box.dispatchEvent(new Event('input', { bubbles: true }));
    btn.click();
    const changed = snap.filter(([e, t]) => (e.textContent ?? '') !== t).map(([e]) => (e.textContent ?? '').trim());
    const after = changed.length ? changed : q('#result, #total, output, .result, .total').map((e) => (e.textContent ?? '').trim());
    // An empty box must show a message (some words), not a total.
    if (expected === 'message') return after.some((t) => t.length > 2 && !/\d/.test(t));
    return after.some((t) => t.replace(/[,\s]/g, '').includes(expected));
  };
  const jsVar = (spec: string) =>
    spec.split(',').every((p) => {
      const [name, value] = p.split('=');
      try {
        const v = new Function(`return typeof ${name} === 'undefined' ? undefined : ${name}`)();
        return String(v) === value;
      } catch {
        return false;
      }
    });
  // The page as written (sent with the checks): a script that changes the page when it loads
  // (an "Open now" badge, today's date) is a working feature too, not only one that reacts to a click.
  let source = '';
  const loadChanged = () => {
    if (!source) return false;
    const before = new DOMParser().parseFromString(source, 'text/html').body;
    const read = (root: HTMLElement) => {
      const copy = root.cloneNode(true) as HTMLElement;
      copy.querySelectorAll('script, style').forEach((x) => x.remove());
      const attrs = Array.from(copy.querySelectorAll('*')).map((e) => `${e.getAttribute('class') ?? ''}/${e.getAttribute('style') ?? ''}/${e.hasAttribute('hidden')}`).join('|');
      return `${(copy.textContent ?? '').replace(/s+/g, ' ').trim()}#${attrs}`;
    };
    return read(before) !== read(document.body);
  };
  const featureWorks = () => {
    const atLoad = loadChanged();
    const snap = textSnap();
    const classes = q('*').map((e) => [e, e.className] as const);
    for (const b of q('button, [onclick], a[href^="#"]')) (b as HTMLElement).click();
    const changed = snap.some(([e, t]) => (e.textContent ?? '') !== t) || classes.some(([e, c]) => e.className !== c);
    return (changed || atLoad) && !errors.length;
  };
  const run = (c: string): boolean => {
    // "name:arg", or "name>=N" with no colon (labels_match_inputs>=2).
    const ge = !c.includes(':') && /^([\w]+)(>=.*)$/.exec(c);
    const [name, ...rest] = ge ? [ge[1], ge[2]] : c.split(':');
    const arg = rest.join(':');
    switch (name) {
      case 'html_has':
        return arg.split(',').every((s) => q(s.trim()).length > 0);
      case 'html_count': {
        const m = /^(.*?)(>=|=)(\d+)$/.exec(arg);
        if (!m) return false;
        const n = q(m[1].trim()).length;
        return m[2] === '=' ? n === Number(m[3]) : n >= Number(m[3]);
      }
      case 'html_text': {
        const [sel, not] = arg.split('!=');
        const el = q(sel)[0];
        return !!el && (el.textContent ?? '').trim() !== '' && (el.textContent ?? '').trim() !== not;
      }
      case 'html_not_text': {
        const [sel, t] = arg.split('=');
        return !q(sel).some((e) => (e.textContent ?? '').toLowerCase().includes(t.toLowerCase()));
      }
      case 'html_attr':
        return attrCheck(arg);
      case 'labels_match_inputs': {
        const n = Number(arg.replace(/\D/g, ''));
        return q('input[id], select[id], textarea[id]').filter((i) => document.querySelector(`label[for="${i.id}"]`)).length >= n;
      }
      case 'jump_links_work': {
        const links = q('nav a[href^="#"]');
        return links.length > 0 && links.every((a) => {
          const id = (a.getAttribute('href') ?? '').slice(1);
          return !!id && !!document.getElementById(id);
        });
      }
      case 'headings_in_order':
        return headingsInOrder();
      case 'contrast_ok':
        return contrastOk(arg);
      case 'layout_stacks_at': {
        const cards = q('.card').length ? q('.card') : q('.cards > *');
        if (cards.length < 2) return false;
        const tops = cards.map((c) => Math.round(c.getBoundingClientRect().top));
        return tops.every((t, i) => i === 0 || t > tops[i - 1]);
      }
      case 'no_horizontal_scroll':
        return document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1;
      case 'js_var':
        return jsVar(arg);
      case 'console_contains':
        return logs.some((l) => l.includes(arg));
      case 'no_console_errors':
        return errors.length === 0;
      case 'click_changes_text':
        return clickChange(arg);
      case 'click_toggles_class':
        return clickToggle(arg);
      case 'calc_test':
        return calcTest(arg);
      case 'js_feature_works':
        return featureWorks();
      case 'accessibility_basic_pass':
        return !!document.documentElement.getAttribute('lang') && q('img').every((i) => (i.getAttribute('alt') ?? '').trim().length > 0) && headingsInOrder() && contrastOk('body');
      default:
        return false;
    }
  };
  window.addEventListener('message', (e) => {
    const d = e.data;
    if (!d || d.type !== 'jua-check') return;
    if (typeof d.source === 'string') source = d.source;
    const results: Record<string, boolean> = {};
    // Checks that click things come last, so they do not change what the others see.
    const order = [...d.checks].sort((a: string, b: string) => Number(/^(click|calc|js_feature|no_console)/.test(a)) - Number(/^(click|calc|js_feature|no_console)/.test(b)));
    for (const c of order) {
      try {
        results[c] = run(c);
      } catch {
        results[c] = false;
      }
    }
    post({ type: 'jua-result', id: d.id, results });
  });
  window.addEventListener('load', () => post({ type: 'jua-ready' }));
}

export const HARNESS = `<script>(${harness.toString()})();</script>`;
