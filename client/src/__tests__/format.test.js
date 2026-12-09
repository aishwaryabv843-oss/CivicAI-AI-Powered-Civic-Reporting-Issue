import { describe, it, expect } from 'vitest';
import { timeAgo, formatDate } from '../utils/format';

describe('timeAgo', () => {
  it('returns "just now" for a date less than 60 seconds ago', () => {
    const recent = new Date(Date.now() - 10_000).toISOString();
    expect(timeAgo(recent)).toBe('just now');
  });

  it('returns minutes ago for a date ~2 minutes ago', () => {
    const twoMinAgo = new Date(Date.now() - 2 * 60 * 1000).toISOString();
    expect(timeAgo(twoMinAgo)).toBe('2 minutes ago');
  });

  it('returns "1 minute ago" (singular) for exactly 1 minute ago', () => {
    const oneMinAgo = new Date(Date.now() - 65 * 1000).toISOString();
    expect(timeAgo(oneMinAgo)).toBe('1 minute ago');
  });

  it('returns hours ago for a date ~3 hours ago', () => {
    const threeHoursAgo = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    expect(timeAgo(threeHoursAgo)).toBe('3 hours ago');
  });

  it('returns days ago for a date ~2 days ago', () => {
    const twoDaysAgo = new Date(Date.now() - 2 * 86400 * 1000).toISOString();
    expect(timeAgo(twoDaysAgo)).toBe('2 days ago');
  });

  it('returns months ago for a date ~2 months ago', () => {
    const twoMonthsAgo = new Date(Date.now() - 2 * 2592000 * 1000).toISOString();
    expect(timeAgo(twoMonthsAgo)).toBe('2 months ago');
  });

  it('returns years ago for a date ~2 years ago', () => {
    const twoYearsAgo = new Date(Date.now() - 2 * 31536000 * 1000).toISOString();
    expect(timeAgo(twoYearsAgo)).toBe('2 years ago');
  });

  it('handles "1 year ago" singular', () => {
    const oneYearAgo = new Date(Date.now() - 400 * 86400 * 1000).toISOString();
    expect(timeAgo(oneYearAgo)).toBe('1 year ago');
  });
});

describe('formatDate', () => {
  it('returns a non-empty string for a valid ISO date', () => {
    const result = formatDate('2024-01-15T10:30:00.000Z');
    expect(typeof result).toBe('string');
    expect(result.length).toBeGreaterThan(0);
  });

  it('contains the year for a known date', () => {
    const result = formatDate('2024-06-20T08:00:00.000Z');
    expect(result).toContain('2024');
  });

  it('contains the day number for a known date', () => {
    const result = formatDate('2024-06-20T08:00:00.000Z');
    expect(result).toMatch(/20/);
  });
});
