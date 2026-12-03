'use strict';

const assert = require('node:assert/strict');
const test = require('node:test');
const core = require('./motion-core.cjs');

test('maps the inclusive date window to the timeline endpoints', () => {
  assert.equal(core.dateProgress('2026-01-01', '2026-01-01', '2026-11-30'), 0);
  assert.equal(core.dateProgress('2026-11-30', '2026-01-01', '2026-11-30'), 1);
  assert.equal(core.dateAtProgress(0, '2026-01-01', '2026-11-30'), '2026-01-01');
  assert.equal(core.dateAtProgress(1, '2026-01-01', '2026-11-30'), '2026-11-30');
});

test('counts all coincident events instead of deduplicating them', () => {
  const events = [
    { closeDate: '2026-02-14' },
    { closeDate: '2026-02-14' },
    { closeDate: '2026-02-15' },
  ];
  assert.equal(core.visibleCount(events, '2026-02-14'), 2);
  assert.notDeepEqual(core.coincidentOffset(0), core.coincidentOffset(1));
});

test('projects island coordinates into the requested viewport', () => {
  const geometry = {
    type: 'Polygon',
    coordinates: [[[-70.3, 41.2], [-69.9, 41.2], [-69.9, 41.4], [-70.3, 41.2]]],
  };
  const project = core.createProjector(geometry, { x: 100, y: 200, width: 800, height: 600 });
  for (const point of [[-70.3, 41.2], [-69.9, 41.4], [-70.1, 41.3]]) {
    const projected = project(point[0], point[1]);
    assert.ok(projected.x >= 100 && projected.x <= 900);
    assert.ok(projected.y >= 200 && projected.y <= 800);
  }
});

test('calculates prior-year comparisons without rounding away the story', () => {
  assert.equal(core.percentageChange(326, 380), -14.2);
  assert.equal(core.percentageChange(326, 298), 9.4);
});
