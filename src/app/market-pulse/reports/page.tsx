import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Market Reports | Nantucket Houses",
  description:
    "Nantucket real estate reports and visual market stories grounded in MLS data.",
};

export default function MarketReportsPage() {
  return (
    <div className="min-h-screen bg-[var(--sandstone)]">
      <section className="bg-[var(--atlantic-navy)] py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/market-pulse"
            className="mb-4 inline-block text-sm text-white/50 transition-colors hover:text-white"
          >
            &larr; Market Pulse
          </Link>
          <p className="mb-2 font-sans text-xs font-semibold uppercase tracking-[0.25em] text-[#8de1ff]">
            Market Intelligence
          </p>
          <h1 className="text-3xl text-white sm:text-4xl">Market Reports</h1>
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Visual stories and periodic reports drawn from Nantucket real estate data.
          </p>
        </div>
      </section>

      <section className="py-10 sm:py-14">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Link
            href="/market-pulse/reports/2026-wrapped"
            className="brand-surface brand-surface-hover group grid overflow-hidden md:grid-cols-[280px_1fr]"
          >
            <div className="relative min-h-[340px] bg-[#6c3cff] md:min-h-[350px]">
              <Image
                src="/market-reports/2026-wrapped/nantucket-mls-closings-2026-poster.png"
                alt="Nantucket 2026 MLS closings Wrapped report cover"
                fill
                sizes="(max-width: 768px) 100vw, 280px"
                className="object-cover"
                priority
              />
            </div>
            <div className="flex flex-col justify-center p-7 sm:p-10">
              <p className="mb-3 text-xs font-semibold uppercase tracking-[0.22em] text-[var(--privet-green)]">
                January–November 2026
              </p>
              <h2 className="text-2xl text-[var(--atlantic-navy)] sm:text-3xl">
                Nantucket real estate, wrapped
              </h2>
              <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--nantucket-gray)] sm:text-base">
                Watch 326 MLS closings appear across the island, then see how the year
                compares with 2025 and 2024.
              </p>
              <span className="mt-6 text-sm font-semibold text-[var(--privet-green)]">
                Watch the report <span aria-hidden="true">&rarr;</span>
              </span>
            </div>
          </Link>

          <p className="mt-8 text-sm text-[var(--nantucket-gray)]">
            More monthly and quarterly reports are coming soon.
          </p>
        </div>
      </section>
    </div>
  );
}
