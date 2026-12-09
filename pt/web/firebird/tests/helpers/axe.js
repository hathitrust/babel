import AxeBuilder from '@axe-core/playwright';

// Exploratory accessibility scan: logs violations but does not fail the test.
export async function logAxeViolations(page, label) {
  const { violations } = await new AxeBuilder({ page }).analyze();

  const isWcag = (v) => v.tags.some((tag) => tag.startsWith('wcag'));

  const lines = violations.map(
    (v) =>
      `  [${v.impact}] [${isWcag(v) ? 'WCAG' : 'best-practice'}] ${v.id}: ${v.help} (${v.nodes.length} elements) ${v.helpUrl}`
  );

  console.log([`axe: ${violations.length} violation(s) on ${label}`, ...lines].join('\n'));

  // GitHub Actions turns this line into a warning annotation; the check stays green.
  if (violations.length > 0) {
    const wcagCount = violations.filter(isWcag).length;
    console.log(
      `::warning title=axe: ${label}::axe ${label}: ${violations.length} violation(s) (${wcagCount} WCAG, ${violations.length - wcagCount} best-practice)`
    );
  }
}
