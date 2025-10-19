/**
 * Accessibility Test Helpers
 * Utilities for WCAG 2.2 Level AA compliance testing using axe-core
 */

import type { Page } from '@playwright/test'
import { injectAxe, checkA11y, getViolations, type AxeResults } from 'axe-playwright'

/**
 * WCAG level types
 */
export type WCAGLevel = 'A' | 'AA' | 'AAA'

/**
 * Accessibility violation severity
 */
export type ViolationSeverity = 'critical' | 'serious' | 'moderate' | 'minor'

/**
 * Accessibility check options
 */
export interface A11yCheckOptions {
  /**
   * WCAG level to test (default: AA)
   */
  wcagLevel?: WCAGLevel

  /**
   * Rules to include (if not specified, all rules for wcagLevel are included)
   */
  rules?: string[]

  /**
   * Rules to disable
   */
  disableRules?: string[]

  /**
   * Selectors to exclude from testing
   */
  exclude?: string[]

  /**
   * Selectors to include in testing (default: entire page)
   */
  include?: string[]
}

/**
 * Accessibility violation report
 */
export interface A11yViolation {
  id: string
  impact: ViolationSeverity
  description: string
  help: string
  helpUrl: string
  nodes: {
    target: string[]
    html: string
    failureSummary: string
  }[]
  wcagCriteria: string[]
}

/**
 * Inject axe-core into page
 * Must be called before running accessibility checks
 */
export async function injectA11y(page: Page): Promise<void> {
  await injectAxe(page)
}

/**
 * Check accessibility on entire page or specific element
 *
 * @param page - Playwright page object
 * @param options - Accessibility check options
 * @returns Promise that resolves when check completes
 *
 * @example
 * await injectA11y(page)
 * await checkAccessibility(page, { wcagLevel: 'AA' })
 */
export async function checkAccessibility(
  page: Page,
  options: A11yCheckOptions = {}
): Promise<void> {
  const {
    wcagLevel = 'AA',
    rules,
    disableRules,
    exclude,
    include,
  } = options

  // Build axe configuration
  const axeOptions: any = {
    runOnly: {
      type: 'tag',
      values: [`wcag${wcagLevel.toLowerCase()}`],
    },
  }

  if (rules) {
    axeOptions.runOnly = {
      type: 'rule',
      values: rules,
    }
  }

  if (disableRules) {
    axeOptions.rules = disableRules.reduce((acc, rule) => {
      acc[rule] = { enabled: false }
      return acc
    }, {} as Record<string, { enabled: boolean }>)
  }

  // Build context
  const context: any = {}
  if (include) context.include = include
  if (exclude) context.exclude = exclude

  await checkA11y(page, context, axeOptions, true, 'v2')
}

/**
 * Get accessibility violations
 * Returns violations without throwing (useful for reporting)
 */
export async function getA11yViolations(
  page: Page,
  options: A11yCheckOptions = {}
): Promise<A11yViolation[]> {
  const {
    wcagLevel = 'AA',
    rules,
    disableRules,
    exclude,
    include,
  } = options

  const axeOptions: any = {
    runOnly: {
      type: 'tag',
      values: [`wcag${wcagLevel.toLowerCase()}`],
    },
  }

  if (rules) {
    axeOptions.runOnly = {
      type: 'rule',
      values: rules,
    }
  }

  if (disableRules) {
    axeOptions.rules = disableRules.reduce((acc, rule) => {
      acc[rule] = { enabled: false }
      return acc
    }, {} as Record<string, { enabled: boolean }>)
  }

  const context: any = {}
  if (include) context.include = include
  if (exclude) context.exclude = exclude

  const results: AxeResults = await getViolations(page, context, axeOptions)

  return results.violations.map(violation => ({
    id: violation.id,
    impact: violation.impact as ViolationSeverity,
    description: violation.description,
    help: violation.help,
    helpUrl: violation.helpUrl,
    nodes: violation.nodes.map(node => ({
      target: node.target,
      html: node.html,
      failureSummary: node.failureSummary || '',
    })),
    wcagCriteria: violation.tags.filter(tag => tag.startsWith('wcag')),
  }))
}

/**
 * Validate WCAG compliance
 * Returns validation result with detailed report
 */
export async function validateWCAG(
  page: Page,
  options: A11yCheckOptions = {}
): Promise<{ valid: boolean; violations: A11yViolation[]; summary: string }> {
  await injectA11y(page)

  const violations = await getA11yViolations(page, options)

  const criticalCount = violations.filter(v => v.impact === 'critical').length
  const seriousCount = violations.filter(v => v.impact === 'serious').length
  const moderateCount = violations.filter(v => v.impact === 'moderate').length
  const minorCount = violations.filter(v => v.impact === 'minor').length

  const summary = `Found ${violations.length} violations: ${criticalCount} critical, ${seriousCount} serious, ${moderateCount} moderate, ${minorCount} minor`

  return {
    valid: violations.length === 0,
    violations,
    summary,
  }
}

/**
 * Check keyboard navigation
 * Verifies all interactive elements are keyboard accessible
 */
export async function checkKeyboardNav(page: Page): Promise<{
  valid: boolean
  errors: string[]
}> {
  const errors: string[] = []

  // Get all interactive elements
  const interactiveElements = await page.$$('button, a, input, select, textarea, [role="button"], [role="link"]')

  for (const element of interactiveElements) {
    const tabIndex = await element.getAttribute('tabindex')
    const isVisible = await element.isVisible()

    // Check if element is keyboard accessible
    if (isVisible && tabIndex === '-1') {
      const tagName = await element.evaluate(el => el.tagName)
      const id = await element.getAttribute('id')
      errors.push(`Element ${tagName}${id ? `#${id}` : ''} has tabindex="-1" and is not keyboard accessible`)
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Check color contrast
 * Verifies text has sufficient contrast ratio (WCAG AA: 4.5:1 for normal text, 3:1 for large text)
 */
export async function checkColorContrast(page: Page): Promise<{
  valid: boolean
  violations: A11yViolation[]
}> {
  await injectA11y(page)

  const violations = await getA11yViolations(page, {
    rules: ['color-contrast'],
  })

  return {
    valid: violations.length === 0,
    violations,
  }
}

/**
 * Check touch target sizes
 * Verifies touch targets are at least 44x44 pixels (WCAG 2.5.5)
 */
export async function checkTouchTargets(page: Page): Promise<{
  valid: boolean
  errors: string[]
}> {
  const errors: string[] = []

  const touchElements = await page.$$('button, a, input[type="checkbox"], input[type="radio"], [role="button"]')

  for (const element of touchElements) {
    const box = await element.boundingBox()

    if (box && (box.width < 44 || box.height < 44)) {
      const tagName = await element.evaluate(el => el.tagName)
      const id = await element.getAttribute('id')
      errors.push(
        `Touch target ${tagName}${id ? `#${id}` : ''} is too small: ${box.width}x${box.height}px (minimum: 44x44px)`
      )
    }
  }

  return {
    valid: errors.length === 0,
    errors,
  }
}

/**
 * Check ARIA attributes
 * Verifies ARIA attributes are valid and properly used
 */
export async function checkARIA(page: Page): Promise<{
  valid: boolean
  violations: A11yViolation[]
}> {
  await injectA11y(page)

  const violations = await getA11yViolations(page, {
    rules: [
      'aria-allowed-attr',
      'aria-required-attr',
      'aria-required-children',
      'aria-required-parent',
      'aria-roles',
      'aria-valid-attr',
      'aria-valid-attr-value',
    ],
  })

  return {
    valid: violations.length === 0,
    violations,
  }
}

/**
 * Export accessibility helpers
 */
export const a11yHelpers = {
  inject: injectA11y,
  check: checkAccessibility,
  getViolations: getA11yViolations,
  validate: validateWCAG,
  checkKeyboardNav,
  checkColorContrast,
  checkTouchTargets,
  checkARIA,
}
