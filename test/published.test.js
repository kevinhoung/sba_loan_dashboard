import assert from 'node:assert/strict';
import test from 'node:test';
import { readPublishedPayload } from '../src/published.js';

const payload = readPublishedPayload();

test('the published dashboard keeps the September 2026 Clark County headline numbers', () => {
  assert.equal(payload.kpis.total_loans, 2270);
  assert.equal(payload.kpis.total_approved_usd, 1195199700);
  assert.equal(payload.kpis.median_loan_usd, 200000);
  assert.equal(payload.kpis.avg_loan_usd, 526520);
  assert.equal(payload.kpis.acquisition_loans, 174);
  assert.equal(payload.kpis.startup_loans, 263);
  assert.equal(payload.kpis.existing_business_loans, 1258);
  assert.equal(payload.kpis.avg_interest_rate, 9.08);
  assert.equal(payload.kpis.avg_term_months, 136);
  assert.equal(payload.kpis.unique_lenders, 157);
  assert.equal(payload.kpis.jobs_supported, 24640);
  assert.equal(payload.kpis.fy_range, '2020-2026 (through Sep 2026)');
  assert.equal(payload.kpis.fy_count['2026'], 341);
  assert.equal(payload.sub1m_acq.count, 108);
  assert.equal(payload.sub1m_acq.median_loan, 350000);
  assert.equal(payload.acquisitions.total, 174);
});

test('published fiscal-year, monthly, and size counts add up to the same loans', () => {
  const fy = Object.values(payload.kpis.fy_count).reduce((sum, count) => sum + count, 0);
  const months = payload.monthly_trend.reduce((sum, month) => sum + month.n, 0);
  const monthAcquisitions = payload.monthly_trend.reduce((sum, month) => sum + month.acquisitions, 0);
  const acqFy = Object.values(payload.acquisitions.by_fy).reduce((sum, count) => sum + count, 0);
  const sizes = Object.values(payload.size_distribution).reduce((sum, count) => sum + count, 0);
  const acqSizes = Object.values(payload.acq_size_distribution).reduce((sum, count) => sum + count, 0);
  assert.equal(fy, payload.kpis.total_loans);
  assert.equal(months, payload.kpis.total_loans);
  assert.equal(monthAcquisitions, payload.acquisitions.total);
  assert.equal(acqFy, payload.acquisitions.total);
  assert.equal(sizes, payload.kpis.total_loans);
  assert.equal(acqSizes, payload.acquisitions.total);
});

test('published industry rows do not include restaurants', () => {
  const codes = [
    ...payload.naics3.map((row) => row.code),
    ...payload.acq_industries.map((row) => row.code),
    ...payload.recent_acq.map((row) => row.naics),
  ];
  assert.equal(codes.some((code) => String(code).startsWith('722')), false);
});

test('published rates stay inside 0 to 100', () => {
  [...payload.sectors, ...payload.naics3].forEach((row) => {
    for (const key of ['chgoff_rate', 'distress_rate', 'pif_rate']) {
      assert.equal(row[key] >= 0 && row[key] <= 100, true, `${row.sector || row.code} ${key}`);
    }
  });
});

test('the published monthly series includes October 2025 and runs through September 2026', () => {
  const october = payload.monthly_trend.find((month) => month.ym === '2025-10');
  const last = payload.monthly_trend.at(-1);
  assert.equal(october.n, 0);
  assert.equal(october.acquisitions, 0);
  assert.equal(last.ym, '2026-09');
  assert.equal(payload.cities.some((city) => city.city === 'Orlando'), false);
  assert.equal(payload.cities.some((city) => city.city === 'Orlando, FL'), false);
  assert.equal(payload.cities.some((city) => city.city === 'Las Vegas'), true);
  assert.equal(payload.acquisitions.by_city['Orlando, FL'], 1);
  assert.equal(payload.recent_acq.length, 50);
});
