'use strict';

(function expose(root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.MotionCore = api;
})(typeof window !== 'undefined' ? window : globalThis, function buildCore() {
  const DAY_MS = 86_400_000;

  function parseIsoDate(value) {
    const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
    if (!match) throw new Error(`Invalid ISO date: ${value}`);
    return Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function dateProgress(date, startDate, endDate) {
    const start = parseIsoDate(startDate);
    const end = parseIsoDate(endDate);
    if (end <= start) throw new Error('Timeline end must be after its start');
    return clamp((parseIsoDate(date) - start) / (end - start), 0, 1);
  }

  function dateAtProgress(progress, startDate, endDate) {
    const start = parseIsoDate(startDate);
    const end = parseIsoDate(endDate);
    const value = start + clamp(progress, 0, 1) * (end - start);
    return new Date(Math.round(value / DAY_MS) * DAY_MS).toISOString().slice(0, 10);
  }

  function visitCoordinates(value, visit) {
    if (!Array.isArray(value)) return;
    if (
      value.length >= 2 &&
      typeof value[0] === 'number' &&
      typeof value[1] === 'number'
    ) {
      visit(value[0], value[1]);
      return;
    }
    for (const child of value) visitCoordinates(child, visit);
  }

  function geometryBounds(geometry) {
    const bounds = {
      minLongitude: Infinity,
      maxLongitude: -Infinity,
      minLatitude: Infinity,
      maxLatitude: -Infinity,
    };
    visitCoordinates(geometry.coordinates, (longitude, latitude) => {
      bounds.minLongitude = Math.min(bounds.minLongitude, longitude);
      bounds.maxLongitude = Math.max(bounds.maxLongitude, longitude);
      bounds.minLatitude = Math.min(bounds.minLatitude, latitude);
      bounds.maxLatitude = Math.max(bounds.maxLatitude, latitude);
    });
    if (!Number.isFinite(bounds.minLongitude)) throw new Error('Geometry has no coordinates');
    return bounds;
  }

  function createProjector(geometry, viewport) {
    const bounds = geometryBounds(geometry);
    const midLatitude = (bounds.minLatitude + bounds.maxLatitude) / 2;
    const longitudeScale = Math.cos((midLatitude * Math.PI) / 180);
    const worldWidth = (bounds.maxLongitude - bounds.minLongitude) * longitudeScale;
    const worldHeight = bounds.maxLatitude - bounds.minLatitude;
    const scale = Math.min(viewport.width / worldWidth, viewport.height / worldHeight);
    const projectedWidth = worldWidth * scale;
    const projectedHeight = worldHeight * scale;
    const offsetX = viewport.x + (viewport.width - projectedWidth) / 2;
    const offsetY = viewport.y + (viewport.height - projectedHeight) / 2;

    return function project(longitude, latitude) {
      return {
        x: offsetX + (longitude - bounds.minLongitude) * longitudeScale * scale,
        y: offsetY + (bounds.maxLatitude - latitude) * scale,
      };
    };
  }

  function visibleCount(events, currentDate) {
    const cutoff = parseIsoDate(currentDate);
    let count = 0;
    for (const event of events) {
      if (parseIsoDate(event.closeDate) <= cutoff) count += 1;
      else break;
    }
    return count;
  }

  function coincidentOffset(index) {
    if (index <= 0) return { x: 0, y: 0 };
    const ring = Math.ceil(index / 6);
    const angle = ((index - 1) % 6) * (Math.PI / 3) - Math.PI / 2;
    const radius = 4 * ring;
    return { x: Math.cos(angle) * radius, y: Math.sin(angle) * radius };
  }

  function easeOutBack(value) {
    const x = clamp(value, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  }

  function percentageChange(current, previous) {
    if (!Number.isFinite(current) || !Number.isFinite(previous) || previous === 0) {
      throw new Error('Percentage change requires finite values and a non-zero baseline');
    }
    return Math.round(((current - previous) / previous) * 1000) / 10;
  }

  return {
    DAY_MS,
    clamp,
    coincidentOffset,
    createProjector,
    dateAtProgress,
    dateProgress,
    easeOutBack,
    geometryBounds,
    parseIsoDate,
    percentageChange,
    visitCoordinates,
    visibleCount,
  };
});
