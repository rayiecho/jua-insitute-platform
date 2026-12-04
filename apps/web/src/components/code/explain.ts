/**
 * What a lesson step's check looks for, in plain words, shown under the step in the editor so
 * learners know what "done" means. Checks are described in content/courses/web-basics/NEW_CHECKS.md.
 */
const words = (s: string) => s.replace(/\[([\w-]+)\^=([^\]]+)\]/g, ' whose $1 starts with $2').replace(/\[([\w-]+)\]/g, ' with $1').replace(/>/g, ' inside ').trim();

export function explainCheck(check: string): string {
  const i = check.indexOf(':');
  const name = /^[\w]+/.exec(check)?.[0] ?? check;
  const arg = i >= 0 ? check.slice(i + 1) : check.slice(name.length);
  switch (name) {
    case 'html_has':
      return `Checked in your page: it must have ${arg.split(',').map((s) => `<${words(s)}>`).join(', ')}.`;
    case 'html_count': {
      const m = /^(.*?)(>=|=)(\d+)$/.exec(arg);
      return m ? `Checked in your page: ${m[2] === '=' ? 'exactly' : 'at least'} ${m[3]} × <${words(m[1])}>.` : 'Checked in your page.';
    }
    case 'html_attr':
      return `Checked in your page: the tag <${words(arg.split('|')[0])}>${arg.includes('|') ? ' (or one of the other ways named in the step)' : ''}.`;
    case 'html_text':
      return 'Checked in your page: that part must have your own words in it.';
    case 'html_not_text':
      return `Checked in your page: the words "${arg.split('=')[1] ?? ''}" must be gone.`;
    case 'html_valid':
      return 'Checked in your HTML: every tag that opens also closes. See PROBLEMS below the editor.';
    case 'css_rule':
      return `Checked in your CSS: a rule like ${arg.replace(/>=/g, ': at least ').replace(/\{/, ' { ').replace(/\}/, ' }')}.`;
    case 'css_media':
      return 'Checked in your CSS: an @media (min-width: …) rule for bigger screens.';
    case 'css_applied':
      return 'Checked: your CSS file is linked from the HTML <head> and the rule works.';
    case 'js_var':
      return 'Checked by running your script: the variable has the right value.';
    case 'js_has':
      return `Checked in your script: it must use ${arg}.`;
    case 'js_has_comment':
      return 'Checked in your script: at least one comment that starts with //.';
    case 'js_feature_works':
      return 'Checked by running your page: something changes when it loads or when a button is clicked, and the CONSOLE shows no errors.';
    case 'click_changes_text':
    case 'click_toggles_class':
      return 'Checked by clicking the button in your page: something on the page must change.';
    case 'calc_test':
      return 'Checked by trying your calculator with test numbers.';
    case 'console_contains':
      return `Checked in the CONSOLE: it must show "${arg}".`;
    case 'no_console_errors':
      return 'Checked in the CONSOLE: no red errors.';
    case 'no_horizontal_scroll':
      return `Checked at ${arg || '360'} pixels wide (a phone): nothing sticks out sideways. Try the phone button above the preview.`;
    case 'layout_stacks_at':
      return 'Checked at phone width: the cards sit one under the other.';
    case 'no_broken_links':
      return 'Checked: every link and picture points to a file that exists (names and capital letters must match).';
    case 'contrast_ok':
      return 'Checked: the text colour is dark enough (or light enough) to read easily on its background.';
    case 'headings_in_order':
      return 'Checked: one <h1> first, then <h2>, then <h3>, with no level skipped.';
    case 'labels_match_inputs':
      return 'Checked: every box in the form has a <label for="…"> that matches its id.';
    case 'jump_links_work':
      return 'Checked: each menu link like href="#prices" has a section with id="prices".';
    case 'accessibility_basic_pass':
      return 'Checked: <html lang="…">, alt text on every picture, headings in order, and readable colours.';
    case 'file_exists':
      return `Checked: there is a file called ${arg}.`;
    default:
      return name.startsWith('answer_') ? 'Type or choose your answer in the box under the editor.' : '';
  }
}
