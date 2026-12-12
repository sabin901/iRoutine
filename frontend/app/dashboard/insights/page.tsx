'use client'

import { lazy, Suspense } from 'react'
import { BarChart3 } from 'lucide-react'
import { PageHeader } from '@/components/dashboard/section-shell'

// Lazy load components for better performance
const InsightSection = lazy(() => import('@/components/dashboard/insight-section').then(m => ({ default: m.InsightSection })))
const CrossDomainInsights = lazy(() => import('@/components/dashboard/cross-domain-insights').then(m => ({ default: m.CrossDomainInsights })))
const SmartRecommendations = lazy(() => import('@/components/dashboard/smart-recommendations').then(m => ({ default: m.SmartRecommendations })))
const WhatChangedThisWeek = lazy(() => import('@/components/dashboard/what-changed-panel').then(m => ({ default: m.WhatChangedThisWeek })))
const PatternDetector = lazy(() => import('@/components/dashboard/pattern-detector').then(m => ({ default: m.PatternDetector })))
const ProductivityCurve = lazy(() => import('@/components/dashboard/productivity-curve').then(m => ({ default: m.ProductivityCurve })))
const FocusHeatmap = lazy(() => import('@/components/dashboard/focus-heatmap').then(m => ({ default: m.FocusHeatmap })))
const InterruptionHeatmap = lazy(() => import('@/components/dashboard/interruption-heatmap').then(m => ({ default: m.InterruptionHeatmap })))
const WeeklyInsights = lazy(() => import('@/components/dashboard/weekly-insights').then(m => ({ default: m.WeeklyInsights })))
const CategoryBreakdown = lazy(() => import('@/components/dashboard/category-breakdown').then(m => ({ default: m.CategoryBreakdown })))
const InsightsPanel = lazy(() => import('@/components/dashboard/insights-panel').then(m => ({ default: m.InsightsPanel })))
const LocalLlmInsights = lazy(() => import('@/components/dashboard/local-llm-insights').then(m => ({ default: m.LocalLlmInsights })))

function LoadingSkeleton() {
  return (
    <div className="card p-6 animate-pulse">
      <div className="flex items-center gap-4 mb-6">
        <div className="h-12 w-12 rounded-xl bg-slate-200" />
        <div className="flex-1 space-y-2">
          <div className="h-6 bg-slate-200 rounded w-1/3" />
          <div className="h-4 bg-slate-200 rounded w-1/2" />
        </div>
      </div>
      <div className="h-64 bg-slate-100 rounded-xl" />
    </div>
  )
}

function LoadingSkeletonDark() {
  return (
    <div className="card p-8 animate-pulse">
      <div className="h-5 bg-slate-200 rounded w-32 mb-6" />
      <div className="grid grid-cols-2 gap-6">
        <div className="h-48 bg-slate-100 rounded-xl" />
        <div className="h-48 bg-slate-100 rounded-xl" />
      </div>
    </div>
  )
}

export default function InsightsPage() {
  return (
    <div className="space-y-8 animate-fade-in pb-12">
      <PageHeader
        icon={BarChart3}
        section="Insights"
        title="Your insights"
        description="Look back, notice a pattern, and decide what to try next."
      />

      {/* Insight section – EVENTS + NEWS style (dark, modern) */}
      <div className="animate-slide-up">
        <Suspense fallback={<LoadingSkeletonDark />}>
          <InsightSection />
        </Suspense>
      </div>

      {/* Smart Recommendations */}
      <div className="animate-slide-up">
        <Suspense fallback={<LoadingSkeleton />}>
          <SmartRecommendations />
        </Suspense>
      </div>

      <details className="card p-5">
        <summary className="font-medium text-slate-700">Explore trends & detailed charts</summary>
        <div className="mt-6 space-y-6">
          <Suspense fallback={<LoadingSkeleton />}>
            <CrossDomainInsights />
          </Suspense>
          <Suspense fallback={<LoadingSkeleton />}>
            <LocalLlmInsights />
          </Suspense>
          {/* What Changed This Week */}
          <div className="animate-slide-up">
            <Suspense fallback={<LoadingSkeleton />}>
              <WhatChangedThisWeek />
            </Suspense>
          </div>

          {/* Pattern detection */}
          <div className="animate-slide-up">
            <Suspense fallback={<LoadingSkeleton />}>
              <PatternDetector />
            </Suspense>
          </div>

          {/* Productivity Curve */}
          <div className="animate-slide-up">
            <Suspense fallback={<LoadingSkeleton />}>
              <ProductivityCurve />
            </Suspense>
          </div>

          {/* Heatmaps Section */}
          <div className="space-y-6 animate-slide-up">
            <div className="grid gap-6 lg:grid-cols-2">
              <Suspense fallback={<LoadingSkeleton />}>
                <FocusHeatmap />
              </Suspense>
              <Suspense fallback={<LoadingSkeleton />}>
                <InterruptionHeatmap />
              </Suspense>
            </div>
          </div>

          {/* Main Grid */}
          <div className="grid gap-6 lg:grid-cols-3 animate-slide-up">
            <div className="lg:col-span-2 space-y-6">
              <Suspense fallback={<LoadingSkeleton />}>
                <WeeklyInsights />
              </Suspense>
              <Suspense fallback={<LoadingSkeleton />}>
                <CategoryBreakdown />
              </Suspense>
            </div>
            <div>
              <Suspense fallback={<LoadingSkeleton />}>
                <InsightsPanel />
              </Suspense>
            </div>
          </div>
        </div>
      </details>
    </div>
  )
}
