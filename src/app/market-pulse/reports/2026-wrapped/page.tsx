import type { Metadata } from "next";
import Link from "next/link";
import { nantucketMlsWrapped2026 } from "@/data/nantucket-mls-wrapped-2026";

export const metadata: Metadata = {
  title: "Nantucket Real Estate Wrapped 2026 | Nantucket Houses",
  description:
    "Watch 326 Nantucket MLS closings appear across the island from January through November 2026.",
  openGraph: {
    title: "Nantucket Real Estate Wrapped 2026",
    description:
      "326 MLS closings, mapped across Nantucket and compared with the same period in 2025 and 2024.",
    images: [
      "/market-reports/2026-wrapped/nantucket-mls-closings-2026-poster.png",
    ],
  },
};

const compactCurrency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 2,
});

export default function NantucketMlsWrapped2026Page() {
  const report = nantucketMlsWrapped2026;

  return (
    <article className="min-h-screen bg-[var(--sandstone)]">
      <section className="bg-[var(--atlantic-navy)] py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/market-pulse/reports"
            className="mb-4 inline-block text-sm text-white/50 transition-colors hover:text-white"
          >
            &larr; Market Reports
          </Link>
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.25em] text-[#8de1ff]">
            Nantucket · 2026
          </p>
          <h1 className="max-w-3xl text-3xl text-white sm:text-5xl">
            The year, wrapped
          </h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-white/65 sm:text-base">
            Every pin is one closed MLS listing. Watch the island fill in from
            January 1 through November 30.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-[minmax(0,560px)_1fr] lg:items-start lg:px-8">
          <div className="mx-auto w-full max-w-[560px] overflow-hidden rounded-2xl bg-[#171225] shadow-[var(--elevation-2)]">
            <video
              className="aspect-[4/5] w-full object-cover"
              controls
              playsInline
              preload="metadata"
              poster="/market-reports/2026-wrapped/nantucket-mls-closings-2026-poster.png"
              aria-label="Animated map of Nantucket MLS closings from January through November 2026"
            >
              <source
                src="/market-reports/2026-wrapped/nantucket-mls-closings-2026.mp4"
                type="video/mp4"
              />
              Your browser does not support embedded video.
            </video>
          </div>

          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--privet-green)]">
              Through November 30
            </p>
            <h2 className="mt-3 text-2xl text-[var(--atlantic-navy)] sm:text-3xl">
              {report.totalClosings.toLocaleString()} closings left a mark
            </h2>
            <p className="mt-4 text-sm leading-7 text-[var(--nantucket-gray)] sm:text-base">
              The 2026 total finished below last year’s pace, but remained ahead of
              the same January–November window in 2024. September was the busiest
              month in the period.
            </p>

            <dl className="mt-8 grid gap-4 sm:grid-cols-2">
              <Stat
                label="MLS closings"
                value={report.totalClosings.toLocaleString()}
                detail="January 1–November 30"
              />
              <Stat
                label="Recorded MLS volume"
                value={compactCurrency.format(report.recordedVolume)}
                detail="Closed-listing volume"
              />
              <Stat
                label={`Compared with ${report.previousYear.year}`}
                value={`${Math.abs(report.previousYear.percentChange).toFixed(1)}% fewer`}
                detail={`${Math.abs(report.previousYear.delta)} fewer closings`}
              />
              <Stat
                label="Busiest month"
                value={report.peakMonth.name}
                detail={`${report.peakMonth.closings} closings`}
              />
            </dl>

            <div className="mt-8 rounded-xl bg-[var(--atlantic-navy)] p-6 text-white">
              <p className="text-sm font-semibold">
                We had to join the Spotify trend.
              </p>
              <p className="mt-2 text-sm leading-6 text-white/65">
                This edition runs through November. Full-year numbers will follow
                after the holidays.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-[var(--cedar-shingle)]/15 bg-white py-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
          <h2 className="text-xl text-[var(--atlantic-navy)]">About the data</h2>
          <p className="mt-3 text-sm leading-7 text-[var(--nantucket-gray)]">
            This report uses sold listings from the Odin MLS feed with closing dates
            from January 1 through November 30 for each comparison year. It is not an
            assessor-deed count. Each mapped pin represents a distinct MLS record;
            coincident records are retained rather than silently combined.
          </p>
          <p className="mt-3 text-xs leading-6 text-[var(--nantucket-gray)]">
            2026: {report.totalClosings} closings. {report.previousYear.year}:{" "}
            {report.previousYear.closings} closings. {report.twoYearsPrior.year}:{" "}
            {report.twoYearsPrior.closings} closings.
          </p>
        </div>
      </section>
    </article>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="brand-surface p-5">
      <dt className="text-xs font-semibold uppercase tracking-[0.16em] text-[var(--nantucket-gray)]">
        {label}
      </dt>
      <dd className="mt-2 text-2xl font-semibold text-[var(--atlantic-navy)]">
        {value}
      </dd>
      <dd className="mt-1 text-xs text-[var(--nantucket-gray)]">{detail}</dd>
    </div>
  );
}
