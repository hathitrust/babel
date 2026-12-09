import AxeBuilder from '@axe-core/playwright';
import { expect } from '@playwright/test';

// Accessibility scan: logs every violation, but only fails the test on WCAG violations.
// Best-practice findings (e.g. landmark regions) are reported without failing.
export async function scanWithAxe(page, label) {
  const { violations } = await new AxeBuilder({ page }).analyze();

  const isWcag = (v) => v.tags.some((tag) => tag.startsWith('wcag'));
  const wcagViolations = violations.filter(isWcag);

  const lines = violations.map(
    (v) =>
      `  [${v.impact}] [${isWcag(v) ? 'WCAG' : 'best-practice'}] ${v.id}: ${v.help} (${v.nodes.length} elements) ${v.helpUrl}`
  );

  console.log([`axe: ${violations.length} violation(s) on ${label}`, ...lines].join('\n'));

  // GitHub Actions turns this line into a warning annotation.
  if (violations.length > 0) {
    const wcagCount = wcagViolations.length;
    console.log(
      `::warning title=axe: ${label}::axe ${label}: ${violations.length} violation(s) (${wcagCount} WCAG, ${violations.length - wcagCount} best-practice)`
    );
  }

  expect(
    wcagViolations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    `WCAG violations on ${label}`
  ).toEqual([]);
}
