'use strict';

(async function bootstrap() {
  const canvas = document.getElementById('scene');
  const context = canvas.getContext('2d');
  const core = window.MotionCore;
  const parameters = new URLSearchParams(window.location.search);
  const durationSeconds = Number(parameters.get('duration') || 30);
  const dataUrl = parameters.get('data') || '/sales-data.json';
  const autoplay = parameters.get('autoplay') === '1';
  const payload = await fetch(dataUrl).then((response) => {
    if (!response.ok) throw new Error(`Could not load sales data (${response.status})`);
    return response.json();
  });

  if (payload.eventCount !== payload.events.length) {
    throw new Error('Export metadata does not match the event array');
  }
  if (payload.schemaVersion !== 2 || !payload.comparisons) {
    throw new Error('Wrapped renderer requires comparison-aware schema version 2');
  }

  const WIDTH = canvas.width;
  const HEIGHT = canvas.height;
  const mapViewport = { x: 54, y: 300, width: 972, height: 690 };
  const project = core.createProjector(payload.island, mapViewport);
  const palette = {
    ink: '#171225',
    cream: '#f6f0df',
    purple: '#6c3cff',
    coral: '#ff6b62',
    lime: '#ddff63',
    cyan: '#63e3e8',
    navy: '#143d4d',
    white: '#fffdf7',
    muted: '#675f70',
  };
  const scenes = {
    hero: [0, 0.11],
    map: [0.09, 0.64],
    comparison: [0.62, 0.78],
    peak: [0.76, 0.9],
    final: [0.88, 1],
  };
  const dateFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
  const monthFormatter = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    timeZone: 'UTC',
  });
  const compactMoney = new Intl.NumberFormat('en-US', {
    notation: 'compact',
    maximumFractionDigits: 2,
    style: 'currency',
    currency: 'USD',
  });

  const coordinateCounts = new Map();
  const events = payload.events.map((event) => {
    const key = `${event.longitude.toFixed(6)},${event.latitude.toFixed(6)}`;
    const coincidentIndex = coordinateCounts.get(key) || 0;
    coordinateCounts.set(key, coincidentIndex + 1);
    const projected = project(event.longitude, event.latitude);
    const offset = core.coincidentOffset(coincidentIndex);
    return {
      ...event,
      x: projected.x + offset.x,
      y: projected.y + offset.y,
      progress: core.dateProgress(event.closeDate, payload.startDate, payload.endDate),
    };
  });

  function fillBackground(color) {
    context.fillStyle = color;
    context.fillRect(0, 0, WIDTH, HEIGHT);
  }

  function circle(x, y, radius, color, alpha = 1) {
    context.save();
    context.globalAlpha *= alpha;
    context.fillStyle = color;
    context.beginPath();
    context.arc(x, y, radius, 0, Math.PI * 2);
    context.fill();
    context.restore();
  }

  function roundedRect(x, y, width, height, radius, color) {
    context.fillStyle = color;
    context.beginPath();
    context.roundRect(x, y, width, height, radius);
    context.fill();
  }

  function label(text, x, y, color, size = 24, align = 'left') {
    context.fillStyle = color;
    context.font = `700 ${size}px system-ui, sans-serif`;
    context.textAlign = align;
    context.fillText(text, x, y);
    context.textAlign = 'left';
  }

  function headline(lines, x, y, color, size, lineHeight) {
    context.fillStyle = color;
    context.font = `800 ${size}px system-ui, sans-serif`;
    context.textAlign = 'left';
    lines.forEach((line, index) => context.fillText(line, x, y + index * lineHeight));
  }

  function sourceLine(color, copy = 'ODIN MLS FEED · SOLD LISTINGS · JAN 1–NOV 30') {
    label(copy, 64, 1302, color, 15);
  }

  function drawGeometry(geometry, alpha, fill = palette.navy, stroke = palette.ink) {
    context.save();
    context.globalAlpha *= alpha;
    context.beginPath();
    function ring(points) {
      points.forEach((coordinate, index) => {
        const point = project(coordinate[0], coordinate[1]);
        if (index === 0) context.moveTo(point.x, point.y);
        else context.lineTo(point.x, point.y);
      });
      context.closePath();
    }
    if (geometry.type === 'Polygon') ring(geometry.coordinates[0]);
    else if (geometry.type === 'MultiPolygon') {
      geometry.coordinates.forEach((polygon) => ring(polygon[0]));
    } else throw new Error(`Unsupported island geometry: ${geometry.type}`);
    context.fillStyle = fill;
    context.fill('evenodd');
    context.lineWidth = 2;
    context.strokeStyle = stroke;
    context.stroke();
    context.restore();
  }

  function sceneOpacity(progress, start, end) {
    const fade = 0.018;
    const fadeIn = start === 0 ? 1 : core.clamp((progress - start) / fade, 0, 1);
    const fadeOut = end === 1 ? 1 : core.clamp((end - progress) / fade, 0, 1);
    return Math.min(fadeIn, fadeOut);
  }

  function inScene(progress, range, draw) {
    const opacity = sceneOpacity(progress, range[0], range[1]);
    if (opacity <= 0) return;
    context.save();
    context.globalAlpha = opacity;
    context.translate(0, (1 - opacity) * 34);
    draw(core.clamp((progress - range[0]) / (range[1] - range[0]), 0, 1));
    context.restore();
  }

  function drawHero(local) {
    fillBackground(palette.purple);
    circle(980, 145, 245, palette.coral);
    circle(955, 1170, 335, palette.lime);
    circle(115, 1100, 160, palette.cyan, 0.9);
    label('NANTUCKET · 2026', 64, 88, palette.white, 24);
    headline(['YOUR ISLAND', 'IN'], 64, 235, palette.white, 74, 82);
    headline([String(payload.eventCount)], 64, 520, palette.lime, 236, 236);
    headline(['MLS CLOSINGS'], 64, 645, palette.white, 70, 80);
    label('Every pin has a place. Every closing has a date.', 68, 724, palette.white, 24);
    context.save();
    context.translate(70, 410 - local * 28);
    context.scale(0.92, 0.92);
    drawGeometry(payload.island, 0.18, palette.white, palette.white);
    context.restore();
    sourceLine(palette.white);
  }

  function drawMapBackground() {
    fillBackground(palette.cream);
    circle(-70, 330, 230, palette.cyan, 0.32);
    circle(1070, 1030, 270, palette.lime, 0.28);
    context.save();
    context.globalAlpha *= 0.17;
    context.strokeStyle = palette.navy;
    context.lineWidth = 1;
    for (let y = 300; y < 1020; y += 52) {
      context.beginPath();
      for (let x = -30; x <= WIDTH + 30; x += 20) {
        const wave = y + Math.sin(x / 85 + y / 130) * 4;
        if (x === -30) context.moveTo(x, wave);
        else context.lineTo(x, wave);
      }
      context.stroke();
    }
    context.restore();
  }

  function drawPins(eventProgress) {
    for (const event of events) {
      if (event.progress > eventProgress) break;
      const age = Math.max(0, eventProgress - event.progress);
      const local = core.clamp(age / 0.018, 0, 1);
      const scale = core.easeOutBack(local);
      if (age < 0.035) {
        context.save();
        context.globalAlpha *= 1 - age / 0.035;
        context.strokeStyle = palette.lime;
        context.lineWidth = 4;
        context.beginPath();
        context.arc(event.x, event.y, 11 + age * 430, 0, Math.PI * 2);
        context.stroke();
        context.restore();
      }
      context.save();
      context.translate(event.x, event.y);
      context.scale(scale, scale);
      context.fillStyle = palette.coral;
      context.strokeStyle = palette.white;
      context.lineWidth = 2;
      context.beginPath();
      context.arc(0, 0, 5.3, 0, Math.PI * 2);
      context.fill();
      context.stroke();
      context.restore();
    }
  }

  function drawTimeline(eventProgress, currentDate) {
    const x = 66;
    const y = 1182;
    const width = 948;
    const currentX = x + width * eventProgress;
    const monthly = payload.comparisons.monthly;
    const peak = payload.comparisons.peakMonth;
    const peakValue = Math.max(...monthly.map((row) => row.closings));
    const chartBottom = 1138;
    const chartHeight = 80;

    context.save();
    context.beginPath();
    context.rect(x, chartBottom - chartHeight - 18, Math.max(0, currentX - x), chartHeight + 34);
    context.clip();
    context.beginPath();
    context.moveTo(x, chartBottom);
    monthly.forEach((row) => {
      const pointX = x + ((row.month - 0.5) / 11) * width;
      const pointY = chartBottom - (row.closings / peakValue) * chartHeight;
      context.lineTo(pointX, pointY);
    });
    context.lineTo(x + width, chartBottom);
    context.closePath();
    context.fillStyle = 'rgba(108, 60, 255, 0.18)';
    context.fill();
    context.beginPath();
    monthly.forEach((row, index) => {
      const pointX = x + ((row.month - 0.5) / 11) * width;
      const pointY = chartBottom - (row.closings / peakValue) * chartHeight;
      if (index === 0) context.moveTo(pointX, pointY);
      else context.lineTo(pointX, pointY);
    });
    context.strokeStyle = palette.purple;
    context.lineWidth = 4;
    context.lineJoin = 'round';
    context.stroke();
    context.restore();

    const peakMonthEnd = new Date(
      Date.UTC(Number(payload.startDate.slice(0, 4)), peak.month, 0)
    )
      .toISOString()
      .slice(0, 10);
    const peakProgress = core.dateProgress(peakMonthEnd, payload.startDate, payload.endDate);
    if (eventProgress >= peakProgress) {
      const peakX = x + ((peak.month - 0.5) / 11) * width;
      const peakY = chartBottom - (peak.closings / peakValue) * chartHeight;
      const peakLabel = monthFormatter
        .format(new Date(`${payload.startDate.slice(0, 4)}-${String(peak.month).padStart(2, '0')}-01T00:00:00Z`))
        .slice(0, 3)
        .toUpperCase();
      circle(peakX, peakY, 7, palette.coral);
      label(`${peakLabel} · ${peak.closings}`, peakX, peakY - 16, palette.purple, 15, 'center');
    }

    context.lineCap = 'round';
    context.lineWidth = 9;
    context.strokeStyle = '#cfc6b6';
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(x + width, y);
    context.stroke();
    context.strokeStyle = palette.purple;
    context.beginPath();
    context.moveTo(x, y);
    context.lineTo(currentX, y);
    context.stroke();
    circle(currentX, y, 12, palette.coral);
    for (let month = 0; month <= 10; month += 1) {
      const date = `2026-${String(month + 1).padStart(2, '0')}-01`;
      const progress = core.dateProgress(date, payload.startDate, payload.endDate);
      const tickX = x + progress * width;
      context.strokeStyle = palette.muted;
      context.lineWidth = 2;
      context.beginPath();
      context.moveTo(tickX, y - 13);
      context.lineTo(tickX, y + 13);
      context.stroke();
      if (month % 2 === 0 && month < 10) {
        label(
          String(monthFormatter.format(new Date(`${date}T00:00:00Z`))).slice(0, 3).toUpperCase(),
          tickX,
          y + 42,
          palette.muted,
          15,
          month === 0 ? 'left' : 'center'
        );
      }
    }
    label('NOV 30', x + width, y + 42, palette.muted, 15, 'right');
    label(
      dateFormatter.format(new Date(`${currentDate}T00:00:00Z`)).toUpperCase(),
      66,
      1035,
      palette.ink,
      25
    );
  }

  function drawMap(overall) {
    drawMapBackground();
    const eventProgress = core.clamp(
      (overall - scenes.map[0] - 0.015) / (scenes.map[1] - scenes.map[0] - 0.045),
      0,
      1
    );
    const currentDate = core.dateAtProgress(eventProgress, payload.startDate, payload.endDate);
    const count = core.visibleCount(events, currentDate);
    label('THE YEAR, PIN BY PIN', 64, 76, palette.purple, 23);
    headline(['EVERY CLOSING', 'LEFT A MARK.'], 64, 154, palette.ink, 62, 68);
    roundedRect(806, 66, 210, 132, 28, palette.purple);
    label(String(count), 985, 133, palette.white, 56, 'right');
    label('CLOSED SO FAR', 985, 168, palette.white, 16, 'right');
    drawGeometry(payload.island, 1);
    drawPins(eventProgress);
    drawTimeline(eventProgress, currentDate);
    sourceLine(palette.muted);
  }

  function drawComparison(local) {
    const previous = payload.comparisons.previousYear;
    const earlier = payload.comparisons.twoYearsPrior;
    const percent = Math.abs(previous.percentChange);
    fillBackground(palette.coral);
    circle(985, 115, 235, palette.purple);
    circle(1030, 1170, 285, palette.cyan, 0.9);
    label('THE YEAR-OVER-YEAR CHECK', 64, 82, palette.ink, 23);
    headline([`${percent.toFixed(1)}%`], 62, 350, palette.ink, 188, 190);
    headline(['FEWER CLOSINGS', `THAN ${previous.year}`], 68, 468, palette.white, 56, 62);
    label(`${Math.abs(previous.delta)} fewer, to be exact.`, 70, 610, palette.ink, 27);

    const bars = [
      { year: earlier.year, value: earlier.closings, color: palette.lime },
      { year: previous.year, value: previous.closings, color: palette.purple },
      { year: Number(payload.startDate.slice(0, 4)), value: payload.eventCount, color: palette.ink },
    ];
    const max = Math.max(...bars.map((bar) => bar.value));
    bars.forEach((bar, index) => {
      const y = 745 + index * 105;
      label(String(bar.year), 70, y + 31, palette.ink, 20);
      roundedRect(
        170,
        y,
        (bar.value / max) * 720 * core.clamp(local * 1.8, 0, 1),
        45,
        22,
        bar.color
      );
      label(String(bar.value), 925, y + 32, palette.ink, 25, 'right');
    });
    roundedRect(62, 1102, 720, 82, 40, palette.white);
    label(`STILL ${earlier.delta} MORE THAN ${earlier.year}.`, 92, 1155, palette.ink, 23);
    sourceLine(palette.ink, 'APPLES TO APPLES · JAN 1–NOV 30 · SOLD MLS LISTINGS');
  }

  function drawPeak(local) {
    const peak = payload.comparisons.peakMonth;
    const peakName = monthFormatter
      .format(new Date(Date.UTC(2026, peak.month - 1, 1)))
      .toUpperCase();
    fillBackground(palette.lime);
    circle(950, 1040, 360, palette.purple);
    circle(990, 160, 220, palette.coral);
    label('THE BUSIEST MONTH', 64, 82, palette.ink, 23);
    headline([peakName, 'HAD A', 'MOMENT.'], 62, 245, palette.ink, 96, 100);
    roundedRect(65, 615, 950, 400, 70, palette.ink);
    headline([String(peak.closings)], 115, 885, palette.cyan, 230, 230);
    headline(['MLS', 'CLOSINGS'], 535, 755, palette.white, 66, 72);
    label('More than any other month in the 2026 window.', 540, 930, palette.white, 22);
    context.save();
    context.globalAlpha *= core.clamp(local * 1.7, 0, 1);
    for (let index = 0; index < 12; index += 1) {
      circle(105 + index * 80, 1090 + Math.sin(index) * 34, 9 + (index % 3) * 4, palette.coral);
    }
    context.restore();
    sourceLine(palette.ink);
  }

  function drawFinal(local) {
    fillBackground(palette.ink);
    circle(1000, 80, 270, palette.coral);
    circle(990, 1260, 340, palette.purple);
    circle(100, 1150, 180, palette.cyan, 0.85);
    label('NANTUCKET · 2026', 64, 82, palette.lime, 23);
    headline(['THE YEAR', 'WRAPPED.'], 62, 205, palette.white, 92, 98);
    headline([String(payload.eventCount)], 62, 600, palette.lime, 230, 230);
    label('MLS CLOSINGS', 72, 690, palette.white, 34);
    headline([compactMoney.format(payload.comparisons.volume)], 62, 875, palette.cyan, 100, 105);
    label('IN RECORDED MLS VOLUME', 68, 938, palette.white, 28);
    roundedRect(62, 1012, 956, 148, 52, palette.white);
    label('THROUGH NOVEMBER. WE HAD TO JOIN THE SPOTIFY TREND.', 100, 1070, palette.ink, 21);
    label('FULL-YEAR NUMBERS AFTER THE HOLIDAYS.', 100, 1115, palette.ink, 21);
    context.save();
    context.globalAlpha *= 0.14 + local * 0.08;
    context.translate(85, 280);
    context.scale(0.9, 0.9);
    drawGeometry(payload.island, 1, palette.white, palette.white);
    context.restore();
    sourceLine(palette.white, 'ODIN MLS FEED · SOLD LISTINGS · THROUGH NOV 30, 2026');
  }

  function render(overallProgress) {
    const overall = core.clamp(overallProgress, 0, 1);
    fillBackground(palette.ink);
    inScene(overall, scenes.hero, drawHero);
    inScene(overall, scenes.map, () => drawMap(overall));
    inScene(overall, scenes.comparison, drawComparison);
    inScene(overall, scenes.peak, drawPeak);
    inScene(overall, scenes.final, drawFinal);
  }

  let animationFrame = null;
  window.__setProgress = (progress) => {
    if (animationFrame) cancelAnimationFrame(animationFrame);
    render(progress);
  };

  render(0);
  await document.fonts.ready;
  window.__MOTION_READY = true;

  if (autoplay) {
    const startedAt = performance.now();
    const animate = (now) => {
      const progress = core.clamp((now - startedAt) / (durationSeconds * 1000), 0, 1);
      render(progress);
      if (progress < 1) animationFrame = requestAnimationFrame(animate);
      else window.__MOTION_DONE = true;
    };
    animationFrame = requestAnimationFrame(animate);
  }
})();
