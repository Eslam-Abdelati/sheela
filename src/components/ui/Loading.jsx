import React from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { LogoIconOnly } from '@/components/Logo'

/**
 * Unified Loading component across the Shuhnety platform.
 * Variants: default (page), section (inside cards/lists), fullScreen (overlay), minimal (buttons).
 */
export const Loading = ({
    text = null,
    fullScreen = false,
    section = false,
    minimal = false,
    className
}) => {
    const cleanText = typeof text === 'string' ? text.replace(/\.{2,}$/, '').trim() : text

    if (minimal) {
        return (
            <span className={cn('inline-flex items-center justify-center gap-2 font-cairo', className)}>
                <Loader2 className="h-4 w-4 animate-spin shrink-0" strokeWidth={2} />
                {cleanText && <span className="text-sm font-medium">{cleanText}</span>}
            </span>
        )
    }

    const BrandSpinner = ({ size = 'md' }) => {
        const isCompact = size === 'sm'
        return (
            <div
                className={cn(
                    'relative flex items-center justify-center shrink-0',
                    isCompact ? 'h-12 w-12' : 'h-14 w-14'
                )}
            >
                {/* Static subtle neutral track */}
                <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-zinc-200/90 dark:border-zinc-800"
                />
                {/* Smooth rotating brand arc */}
                <span
                    aria-hidden="true"
                    className="absolute inset-0 rounded-full border-2 border-transparent border-t-brand-primary animate-spin"
                    style={{ animationDuration: '0.85s' }}
                />
                {/* Centered static brand emblem */}
                <span
                    className={cn(
                        'rounded-full bg-white dark:bg-zinc-900 flex items-center justify-center shadow-[0_1px_2px_rgba(0,0,0,0.04)] dark:shadow-none',
                        isCompact ? 'h-8 w-8' : 'h-10 w-10'
                    )}
                >
                    <LogoIconOnly className={isCompact ? 'h-4 w-4' : 'h-5 w-5'} />
                </span>
            </div>
        )
    }

    if (fullScreen) {
        return (
            <div
                role="status"
                aria-live="polite"
                className={cn(
                    'fixed inset-0 z-[1000] flex flex-col items-center justify-center gap-4 bg-white/90 dark:bg-zinc-950/90 backdrop-blur-sm font-cairo',
                    className
                )}
            >
                <BrandSpinner size="md" />
                {cleanText && (
                    <p className="text-sm font-medium text-zinc-700 dark:text-zinc-300">
                        {cleanText}
                    </p>
                )}
            </div>
        )
    }

    if (section) {
        return (
            <div
                role="status"
                aria-live="polite"
                className={cn(
                    'flex flex-col items-center justify-center gap-3.5 py-12 px-6 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-200/80 dark:border-zinc-800 font-cairo',
                    className
                )}
            >
                <BrandSpinner size="sm" />
                {cleanText && (
                    <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                        {cleanText}
                    </p>
                )}
            </div>
        )
    }

    // Default page-level loader
    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'flex flex-col items-center justify-center gap-4 min-h-[300px] py-16 px-6 font-cairo',
                className
            )}
        >
            <BrandSpinner size="md" />
            {cleanText && (
                <p className="text-sm font-medium text-zinc-600 dark:text-zinc-400">
                    {cleanText}
                </p>
            )}
        </div>
    )
}


