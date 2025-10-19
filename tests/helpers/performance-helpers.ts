/**
 * Performance Test Helpers
 * Utilities for measuring Core Web Vitals and validating performance targets
 */

import type { Page } from '@playwright/test'

/**
 * Core Web Vitals metrics
 */
export interface CoreWebVitals {
  /**
   * Largest Contentful Paint (LCP) in milliseconds
   * Target: < 2500ms
   */
  lcp: number | null

  /**
   * First Input Delay (FID) in milliseconds
   * Target: < 100ms
   */
  fid: number | null

  /**
   * Cumulative Layout Shift (CLS) score
   * Target: < 0.1
   */
  cls: number | null

  /**
   * Time to First Byte (TTFB) in milliseconds
   * Target: < 400ms
   */
  ttfb: number | null

  /**
   * Interaction to Next Paint (INP) in milliseconds
   * Target: < 200ms
   */
  inp: number | null
}

/**
 * Extended performance metrics
 */
export interface PerformanceMetrics extends CoreWebVitals {
  /**
   * Page load time in milliseconds
   * Target: < 2000ms (desktop), < 3000ms (mobile)
   */
  pageLoad: number

  /**
   * DOM Content Loaded time in milliseconds
   */
  domContentLoaded: number

  /**
   * First Contentful Paint (FCP) in milliseconds
   */
  fcp: number | null

  /**
   * Time to Interactive (TTI) in milliseconds
   */
  tti: number | null
}

/**
 * Performance targets (from spec.md)
 */
export const PERFORMANCE_TARGETS = {
  lcp: 2500,
  fid: 100,
  cls: 0.1,
  ttfb: 400,
  inp: 200,
  pageLoadDesktop: 2000,
  pageLoadMobile: 3000,
  canvasLoadMobile: 2000,
  apiResponse: 500,
}

/**
 * Measure Core Web Vitals using Web Vitals library
 */
export async function measureCoreWebVitals(page: Page): Promise<CoreWebVitals> {
  // Inject web-vitals library
  await page.addScriptTag({
    url: 'https://unpkg.com/web-vitals@3/dist/web-vitals.iife.js',
  })

  // Collect metrics
  const metrics = await page.evaluate(() => {
    return new Promise<CoreWebVitals>((resolve) => {
      const metrics: CoreWebVitals = {
        lcp: null,
        fid: null,
        cls: null,
        ttfb: null,
        inp: null,
      }

      let metricsCollected = 0
      const totalMetrics = 5

      // @ts-ignore - web-vitals library
      window.webVitals.onLCP((metric) => {
        metrics.lcp = metric.value
        if (++metricsCollected === totalMetrics) resolve(metrics)
      })

      // @ts-ignore
      window.webVitals.onFID((metric) => {
        metrics.fid = metric.value
        if (++metricsCollected === totalMetrics) resolve(metrics)
      })

      // @ts-ignore
      window.webVitals.onCLS((metric) => {
        metrics.cls = metric.value
        if (++metricsCollected === totalMetrics) resolve(metrics)
      })

      // @ts-ignore
      window.webVitals.onTTFB((metric) => {
        metrics.ttfb = metric.value
        if (++metricsCollected === totalMetrics) resolve(metrics)
      })

      // @ts-ignore
      window.webVitals.onINP((metric) => {
        metrics.inp = metric.value
        if (++metricsCollected === totalMetrics) resolve(metrics)
      })

      // Timeout after 10 seconds if metrics not collected
      setTimeout(() => resolve(metrics), 10000)
    })
  })

  return metrics
}

/**
 * Measure extended performance metrics using Navigation Timing API
 */
export async function measurePerformance(page: Page): Promise<PerformanceMetrics> {
  const coreWebVitals = await measureCoreWebVitals(page)

  const extendedMetrics = await page.evaluate(() => {
    const perfData = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming

    if (!perfData) {
      return {
        pageLoad: 0,
        domContentLoaded: 0,
        fcp: null,
        tti: null,
      }
    }

    return {
      pageLoad: perfData.loadEventEnd - perfData.fetchStart,
      domContentLoaded: perfData.domContentLoadedEventEnd - perfData.fetchStart,
      fcp: perfData.responseEnd - perfData.fetchStart,
      tti: perfData.domInteractive - perfData.fetchStart,
    }
  })

  return {
    ...coreWebVitals,
    ...extendedMetrics,
  }
}

/**
 * Validate performance targets
 * Checks if metrics meet specified targets
 */
export function validatePerformanceTargets(
  metrics: PerformanceMetrics,
  isMobile = false
): {
  valid: boolean
  failures: string[]
  summary: string
} {
  const failures: string[] = []

  // Check LCP
  if (metrics.lcp !== null && metrics.lcp > PERFORMANCE_TARGETS.lcp) {
    failures.push(
      `LCP exceeds target: ${metrics.lcp.toFixed(0)}ms > ${PERFORMANCE_TARGETS.lcp}ms`
    )
  }

  // Check FID
  if (metrics.fid !== null && metrics.fid > PERFORMANCE_TARGETS.fid) {
    failures.push(
      `FID exceeds target: ${metrics.fid.toFixed(0)}ms > ${PERFORMANCE_TARGETS.fid}ms`
    )
  }

  // Check CLS
  if (metrics.cls !== null && metrics.cls > PERFORMANCE_TARGETS.cls) {
    failures.push(
      `CLS exceeds target: ${metrics.cls.toFixed(3)} > ${PERFORMANCE_TARGETS.cls}`
    )
  }

  // Check TTFB
  if (metrics.ttfb !== null && metrics.ttfb > PERFORMANCE_TARGETS.ttfb) {
    failures.push(
      `TTFB exceeds target: ${metrics.ttfb.toFixed(0)}ms > ${PERFORMANCE_TARGETS.ttfb}ms`
    )
  }

  // Check INP
  if (metrics.inp !== null && metrics.inp > PERFORMANCE_TARGETS.inp) {
    failures.push(
      `INP exceeds target: ${metrics.inp.toFixed(0)}ms > ${PERFORMANCE_TARGETS.inp}ms`
    )
  }

  // Check page load time
  const pageLoadTarget = isMobile
    ? PERFORMANCE_TARGETS.pageLoadMobile
    : PERFORMANCE_TARGETS.pageLoadDesktop

  if (metrics.pageLoad > pageLoadTarget) {
    failures.push(
      `Page load exceeds target: ${metrics.pageLoad.toFixed(0)}ms > ${pageLoadTarget}ms`
    )
  }

  const summary = failures.length === 0
    ? 'All performance targets met ✓'
    : `${failures.length} performance target(s) failed`

  return {
    valid: failures.length === 0,
    failures,
    summary,
  }
}

/**
 * Measure API response time
 */
export async function measureAPIResponse(
  page: Page,
  apiEndpoint: string
): Promise<number> {
  const startTime = Date.now()

  await page.evaluate(async (endpoint) => {
    await fetch(endpoint)
  }, apiEndpoint)

  return Date.now() - startTime
}

/**
 * Measure canvas load time
 */
export async function measureCanvasLoad(page: Page): Promise<number> {
  const startTime = Date.now()

  await page.waitForSelector('canvas', { timeout: 10000 })

  // Wait for canvas to be fully rendered
  await page.waitForFunction(
    () => {
      // @ts-ignore
      const canvas = window.__fabricCanvas
      return canvas && canvas.getObjects().length > 0
    },
    { timeout: 10000 }
  )

  return Date.now() - startTime
}

/**
 * Validate canvas performance
 */
export async function validateCanvasPerformance(
  page: Page,
  isMobile = false
): Promise<{
  valid: boolean
  loadTime: number
  failures: string[]
}> {
  const loadTime = await measureCanvasLoad(page)
  const failures: string[] = []

  if (isMobile && loadTime > PERFORMANCE_TARGETS.canvasLoadMobile) {
    failures.push(
      `Canvas load time exceeds mobile target: ${loadTime}ms > ${PERFORMANCE_TARGETS.canvasLoadMobile}ms`
    )
  }

  return {
    valid: failures.length === 0,
    loadTime,
    failures,
  }
}

/**
 * Generate performance report
 */
export function generatePerformanceReport(
  metrics: PerformanceMetrics,
  validation: ReturnType<typeof validatePerformanceTargets>
): string {
  const lines = [
    '=== Performance Report ===',
    '',
    '-- Core Web Vitals --',
    `LCP: ${metrics.lcp !== null ? `${metrics.lcp.toFixed(0)}ms` : 'N/A'} (target: ${PERFORMANCE_TARGETS.lcp}ms)`,
    `FID: ${metrics.fid !== null ? `${metrics.fid.toFixed(0)}ms` : 'N/A'} (target: ${PERFORMANCE_TARGETS.fid}ms)`,
    `CLS: ${metrics.cls !== null ? metrics.cls.toFixed(3) : 'N/A'} (target: ${PERFORMANCE_TARGETS.cls})`,
    `TTFB: ${metrics.ttfb !== null ? `${metrics.ttfb.toFixed(0)}ms` : 'N/A'} (target: ${PERFORMANCE_TARGETS.ttfb}ms)`,
    `INP: ${metrics.inp !== null ? `${metrics.inp.toFixed(0)}ms` : 'N/A'} (target: ${PERFORMANCE_TARGETS.inp}ms)`,
    '',
    '-- Extended Metrics --',
    `Page Load: ${metrics.pageLoad.toFixed(0)}ms`,
    `DOM Content Loaded: ${metrics.domContentLoaded.toFixed(0)}ms`,
    `FCP: ${metrics.fcp !== null ? `${metrics.fcp.toFixed(0)}ms` : 'N/A'}`,
    `TTI: ${metrics.tti !== null ? `${metrics.tti.toFixed(0)}ms` : 'N/A'}`,
    '',
    `Status: ${validation.valid ? '✓ PASS' : '✗ FAIL'}`,
  ]

  if (validation.failures.length > 0) {
    lines.push('', '-- Failures --')
    validation.failures.forEach(failure => lines.push(`  • ${failure}`))
  }

  return lines.join('\n')
}

/**
 * Export performance helpers
 */
export const performanceHelpers = {
  measureCoreWebVitals,
  measurePerformance,
  validateTargets: validatePerformanceTargets,
  measureAPIResponse,
  measureCanvasLoad,
  validateCanvasPerformance,
  generateReport: generatePerformanceReport,
  targets: PERFORMANCE_TARGETS,
}
