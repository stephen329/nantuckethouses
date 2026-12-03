#!/usr/bin/env node
'use strict';

const fs = require('node:fs');
const path = require('node:path');
const dotenv = require('dotenv');
const postgres = require('postgres');
const { percentageChange } = require('./motion-core.cjs');

function readArg(name, fallback) {
  const index = process.argv.indexOf(name);
  return index === -1 ? fallback : process.argv[index + 1];
}

const startDate = readArg('--start', '2026-01-01');
const endDate = readArg('--end', '2026-11-30');
const outputPath = path.resolve(
  readArg('--output', 'tmp/nantucket-sales-motion-2026/sales-data.json')
);
const envPath = path.resolve(readArg('--env', '.env.local'));

dotenv.config({ path: envPath, quiet: true });

const databaseUrl =
  process.env.PARCELS_DATABASE_URL ||
  process.env.SUPABASE_DB_URL ||
  process.env.DATABASE_URL_PARCELS;

if (!databaseUrl) {
  throw new Error(
    'No parcels database URL is configured. Set PARCELS_DATABASE_URL, SUPABASE_DB_URL, or DATABASE_URL_PARCELS.'
  );
}

const sql = postgres(databaseUrl, {
  max: 1,
  prepare: false,
  connect_timeout: 10,
  idle_timeout: 5,
});

function assertDate(value, label) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) throw new Error(`${label} must be YYYY-MM-DD`);
}

function assertFiniteCoordinate(value, label) {
  const number = Number(value);
  if (!Number.isFinite(number)) throw new Error(`${label} is not finite`);
  return number;
}

async function main() {
  assertDate(startDate, '--start');
  assertDate(endDate, '--end');
  if (startDate > endDate) throw new Error('--start must not be after --end');

  await sql.unsafe('SET default_transaction_read_only = on');

  const rows = await sql.unsafe(
    `SELECT
       e.link_id::text AS id,
       e.close_date::text AS close_date,
       e.close_price::text AS close_price,
       COALESCE(
         e.lng,
         CASE WHEN p.geom IS NULL OR ST_IsEmpty(p.geom) THEN NULL
              ELSE ST_X(ST_PointOnSurface(p.geom)) END
       )::text AS longitude,
       COALESCE(
         e.lat,
         CASE WHEN p.geom IS NULL OR ST_IsEmpty(p.geom) THEN NULL
              ELSE ST_Y(ST_PointOnSurface(p.geom)) END
       )::text AS latitude
     FROM mls_listing_events e
     LEFT JOIN parcels p ON p.parcel_id = e.parcel_id
     WHERE e.status_pool = 'sold'
       AND e.close_date BETWEEN $1::date AND $2::date
     ORDER BY e.close_date, e.link_id`,
    [startDate, endDate]
  );

  const [islandRow] = await sql.unsafe(
    `SELECT ST_AsGeoJSON(
       ST_SimplifyPreserveTopology(
         ST_UnaryUnion(ST_Collect(ST_MakeValid(geom))),
         0.00004
       )
     ) AS geometry
     FROM parcels
     WHERE geom IS NOT NULL AND NOT ST_IsEmpty(geom)`
  );

  const targetYear = Number(startDate.slice(0, 4));
  const endMonth = Number(endDate.slice(5, 7));
  const endDay = Number(endDate.slice(8, 10));
  const annualRows = await sql.unsafe(
    `SELECT
       EXTRACT(YEAR FROM close_date)::int AS year_number,
       COUNT(*)::int AS closings,
       ROUND(PERCENTILE_CONT(0.5) WITHIN GROUP (ORDER BY close_price))::bigint::text AS median_price,
       ROUND(SUM(close_price))::bigint::text AS volume
     FROM mls_listing_events
     WHERE status_pool = 'sold'
       AND EXTRACT(YEAR FROM close_date) BETWEEN $1::int AND $2::int
       AND (
         EXTRACT(MONTH FROM close_date) < $3::int
         OR (
           EXTRACT(MONTH FROM close_date) = $3::int
           AND EXTRACT(DAY FROM close_date) <= $4::int
         )
       )
     GROUP BY EXTRACT(YEAR FROM close_date)
     ORDER BY year_number`,
    [targetYear - 10, targetYear, endMonth, endDay]
  );
  const monthRows = await sql.unsafe(
    `SELECT
       EXTRACT(MONTH FROM close_date)::int AS month_number,
       COUNT(*)::int AS closings
     FROM mls_listing_events
     WHERE status_pool = 'sold'
       AND close_date BETWEEN $1::date AND $2::date
     GROUP BY EXTRACT(MONTH FROM close_date)
     ORDER BY month_number`,
    [startDate, endDate]
  );

  if (!islandRow?.geometry) throw new Error('Odin returned no island geometry');
  const island = JSON.parse(islandRow.geometry);
  const seen = new Set();
  const events = rows.map((row) => {
    if (seen.has(row.id)) throw new Error(`Duplicate MLS link_id: ${row.id}`);
    seen.add(row.id);
    const longitude = assertFiniteCoordinate(row.longitude, `longitude for ${row.id}`);
    const latitude = assertFiniteCoordinate(row.latitude, `latitude for ${row.id}`);
    if (longitude < -70.5 || longitude > -69.7 || latitude < 41.1 || latitude > 41.5) {
      throw new Error(`MLS link_id ${row.id} is outside the Nantucket validation bounds`);
    }
    if (row.close_date < startDate || row.close_date > endDate) {
      throw new Error(`MLS link_id ${row.id} is outside the requested date window`);
    }
    return {
      id: row.id,
      closeDate: row.close_date,
      closePrice: Number(row.close_price),
      longitude,
      latitude,
    };
  });

  const annual = annualRows.map((row) => ({
    year: row.year_number,
    closings: row.closings,
    medianPrice: Number(row.median_price),
    volume: Number(row.volume),
  }));
  const byYear = new Map(annual.map((row) => [row.year, row]));
  const current = byYear.get(targetYear);
  const previous = byYear.get(targetYear - 1);
  const twoYearsPrior = byYear.get(targetYear - 2);
  if (!current || !previous || !twoYearsPrior) {
    throw new Error('Odin did not return the three comparison years required by the narrative');
  }
  if (current.closings !== events.length) {
    throw new Error(
      `Comparison total ${current.closings} does not match exported event count ${events.length}`
    );
  }
  const peakMonth = monthRows.reduce(
    (winner, row) => (winner == null || row.closings > winner.closings ? row : winner),
    null
  );

  const payload = {
    schemaVersion: 2,
    generatedAt: new Date().toISOString(),
    source: 'Odin mls_listing_events; status_pool=sold',
    startDate,
    endDate,
    eventCount: events.length,
    comparisons: {
      comparisonWindow: `${startDate.slice(5)} through ${endDate.slice(5)} each year`,
      annual,
      previousYear: {
        year: previous.year,
        closings: previous.closings,
        delta: current.closings - previous.closings,
        percentChange: percentageChange(current.closings, previous.closings),
      },
      twoYearsPrior: {
        year: twoYearsPrior.year,
        closings: twoYearsPrior.closings,
        delta: current.closings - twoYearsPrior.closings,
        percentChange: percentageChange(current.closings, twoYearsPrior.closings),
      },
      peakMonth: {
        month: peakMonth.month_number,
        closings: peakMonth.closings,
      },
      monthly: monthRows.map((row) => ({
        month: row.month_number,
        closings: row.closings,
      })),
      volume: current.volume,
      medianPrice: current.medianPrice,
    },
    island,
    events,
  };

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, `${JSON.stringify(payload)}\n`, { mode: 0o600 });
  console.log(`Exported ${events.length} MLS sales to ${outputPath}`);
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  })
  .finally(async () => {
    await sql.end({ timeout: 1 });
  });
