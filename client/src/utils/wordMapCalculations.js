/**
 * Unified Archipelago Path layout:
 * Semantically chained words flow downward along a swaying trail of organic
 * mini-islands (1 to 10 words each), combining bird's-eye clustering with
 * clear top-to-bottom path progression.
 */

function partitionIntoMiniIslands(wordList) {
  const islands = [];
  let i = 0;

  while (i < wordList.length) {
    const startWord = wordList[i];
    // Deterministic organic target size (1..10) weighted toward cozy 3–8 word islands
    // with occasional 1–2 word stepping stones and 9–10 word larger islands.
    const hash = ((startWord.id * 2654435761 + i * 40503) >>> 0) % 100;
    let targetSize;
    if (i === 0) {
      // Friendly starter island at the Trailhead (3–5 words)
      targetSize = 3 + (hash % 3);
    } else if (hash < 12) {
      targetSize = 1; // solo stepping-stone islet
    } else if (hash < 28) {
      targetSize = 2 + (hash % 2); // 2–3 word islet
    } else if (hash < 76) {
      targetSize = 4 + (hash % 4); // 4–7 word island
    } else {
      targetSize = 8 + (hash % 3); // 8–10 word major island
    }

    const maxEnd = Math.min(wordList.length, i + Math.min(10, targetSize));
    const islandIndices = [i];
    const baseCluster = startWord.cluster || '';
    i += 1;

    while (i < maxEnd) {
      const nextWord = wordList[i];
      // If semantic cluster shifts after we already have a cozy island (>=3), break naturally
      if (
        baseCluster &&
        nextWord.cluster &&
        nextWord.cluster !== baseCluster &&
        islandIndices.length >= 3
      ) {
        break;
      }
      islandIndices.push(i);
      i += 1;
    }

    islands.push(islandIndices);
  }

  return islands;
}

export function calculateWordPositions(wordList, wordRefs, mapRef) {
  if (!wordList?.length || !mapRef?.current) {
    return { positions: [], wordDimensions: [], edges: [], islandHalos: [] };
  }

  const newWordDimensions = wordList.map((_, index) => {
    const el = wordRefs.current[index];
    return {
      width: el?.offsetWidth || 160,
      height: el?.offsetHeight || 56,
    };
  });

  const padX = 36;
  const padY = 16;
  const islands = partitionIntoMiniIslands(wordList);

  const nodes = new Array(wordList.length);
  const islandOf = new Array(wordList.length);
  const edges = [];
  const edgeSet = new Set();
  const interIslandDegree = new Array(wordList.length).fill(0);
  const islandHalos = [];

  // Organic tapered row shapes (1..10 words) so each mini-island looks like a cozy
  // cluster while every word appears strictly to the side and/or below the previous word.
  const ISLAND_ROW_PATTERNS = {
    1: [1],
    2: [2],
    3: [1, 2],
    4: [2, 2],
    5: [2, 3],
    6: [2, 3, 1],
    7: [2, 3, 2],
    8: [2, 3, 3],
    9: [2, 3, 2, 2],
    10: [2, 3, 3, 2],
  };

  const STARTER_ISLAND_ROW_PATTERNS = {
    1: [1],
    2: [1, 1],
    3: [1, 2],
    4: [1, 2, 1],
    5: [1, 2, 2],
  };

  const startY = -Math.min(260, Math.max(100, (wordList.length - 1) * 18));
  let cursorY = startY;

  islands.forEach((indices, islandIdx) => {
    const k = indices.length;
    const rowPattern =
      (islandIdx === 0 && STARTER_ISLAND_ROW_PATTERNS[k]) ||
      ISLAND_ROW_PATTERNS[k] ||
      [k];
    const rowGapY = 76;
    const baseColGapX = 215;

    // 1. Place words row-by-row top-to-bottom (each word is to the side and/or below the previous)
    const local = new Array(k);
    let localCursor = 0;
    rowPattern.forEach((rowCount, rowIdx) => {
      const rowOffsetX =
        islandIdx === 0 && rowIdx === 0 ? 0 : (rowIdx % 2 === 0 ? -1 : 1) * 18;
      for (let colIdx = 0; colIdx < rowCount && localCursor < k; colIdx++) {
        const centeredCol = colIdx - (rowCount - 1) / 2;
        // Slight gentle downward step left-to-right within a row (never upward!)
        const gentleDrop = colIdx * 6;
        local[localCursor] = {
          x: centeredCol * baseColGapX + rowOffsetX,
          y: rowIdx * rowGapY + gentleDrop,
        };
        localCursor += 1;
      }
    });

    // 2. Local AABB relaxation inside the mini-island: preserve top-to-bottom order
    //    (only push horizontally or push the later word downward, never pushing a later word above an earlier one)
    for (let iter = 0; iter < 40; iter++) {
      let moved = false;
      for (let a = 0; a < k; a++) {
        for (let b = a + 1; b < k; b++) {
          const idxA = indices[a];
          const idxB = indices[b];
          const halfW = (newWordDimensions[idxA].width + newWordDimensions[idxB].width) / 2 + padX;
          const halfH = (newWordDimensions[idxA].height + newWordDimensions[idxB].height) / 2 + padY;

          let dx = local[b].x - local[a].x;
          let dy = local[b].y - local[a].y;

          if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
            moved = true;
            if (dx === 0 && dy === 0) {
              dx = 12;
            }
            const overlapX = halfW - Math.abs(dx);
            const overlapY = halfH - Math.abs(dy);
            if (overlapX < overlapY * 1.4) {
              const push = (overlapX / 2) * (dx >= 0 ? 1 : -1);
              local[a].x -= push;
              local[b].x += push;
            } else {
              // Always push the later word downward so b never moves above a
              local[b].y = Math.max(local[b].y, local[a].y + halfH);
            }
          }
        }
      }
      if (!moved) break;
    }

    // 3. Measure local bounding box and center locally around (0, 0)
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;
    for (let a = 0; a < k; a++) {
      const dims = newWordDimensions[indices[a]];
      minX = Math.min(minX, local[a].x - dims.width / 2);
      maxX = Math.max(maxX, local[a].x + dims.width / 2);
      minY = Math.min(minY, local[a].y - dims.height / 2);
      maxY = Math.max(maxY, local[a].y + dims.height / 2);
    }
    const localCenterX = (minX + maxX) / 2;
    const localCenterY = (minY + maxY) / 2;
    const islandWidth = maxX - minX;
    const islandHeight = maxY - minY;

    // 4. Swaying horizontal offset along the downward path:
    //    Keep the starter island and immediate follow-up mostly straight down before veering left/right
    const swayAmp = k >= 6 ? 115 : k >= 3 ? 175 : 210;
    const swayRamp = islandIdx <= 1 ? 0 : Math.min(1, (islandIdx - 1) * 0.45);
    const islandCenterX =
      islandIdx <= 1
        ? 0
        : Math.round(Math.sin((islandIdx - 1) * 0.95) * swayAmp * swayRamp);
    const islandCenterY =
      islandIdx === 0 ? cursorY : Math.round(cursorY + islandHeight / 2);

    for (let a = 0; a < k; a++) {
      const globalIdx = indices[a];
      islandOf[globalIdx] = islandIdx;
      nodes[globalIdx] = {
        x: islandCenterX + (local[a].x - localCenterX),
        y: islandCenterY + (local[a].y - localCenterY),
      };
    }

    if (k >= 2) {
      islandHalos.push({
        cx: Math.round(islandCenterX),
        cy: Math.round(islandCenterY),
        rx: Math.round(islandWidth / 2 + 44),
        ry: Math.round(islandHeight / 2 + 30),
      });
    }

    // Advance downward cursor past this island + starry open-water bridge gap
    const interIslandGap = k === 1 ? 74 : 96;
    cursorY = islandCenterY + islandHeight / 2 + interIslandGap;

    // 5. Intra-island constellation web edges (type: 'island')
    for (let a = 0; a < k; a++) {
      const idxA = indices[a];
      const dists = [];
      for (let b = 0; b < k; b++) {
        if (a === b) continue;
        const idxB = indices[b];
        const d = Math.hypot(nodes[idxA].x - nodes[idxB].x, nodes[idxA].y - nodes[idxB].y);
        dists.push({ idxB, d });
      }
      dists
        .sort((u, v) => u.d - v.d)
        .slice(0, Math.min(2, k - 1))
        .forEach(({ idxB }) => {
          const key = idxA < idxB ? `${idxA}-${idxB}` : `${idxB}-${idxA}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push([idxA, idxB, 'island']);
          }
        });
    }

    // 6. Inter-island trail bridge from the bottom-most word of previous island
    //    to the top-most word of this island (type: 'bridge')
    if (islandIdx > 0) {
      const prevIndices = islands[islandIdx - 1];
      let exitIdx = prevIndices[0];
      let maxPrevY = -Infinity;
      for (const pi of prevIndices) {
        if (nodes[pi].y > maxPrevY) {
          maxPrevY = nodes[pi].y;
          exitIdx = pi;
        }
      }
      let entryIdx = indices[0];
      let minCurrY = Infinity;
      for (const ci of indices) {
        if (nodes[ci].y < minCurrY) {
          minCurrY = nodes[ci].y;
          entryIdx = ci;
        }
      }
      const key = exitIdx < entryIdx ? `${exitIdx}-${entryIdx}` : `${entryIdx}-${exitIdx}`;
      if (!edgeSet.has(key)) {
        edgeSet.add(key);
        edges.push([exitIdx, entryIdx, 'bridge']);
        interIslandDegree[exitIdx] += 1;
        interIslandDegree[entryIdx] += 1;
      }
    }
  });

  // Light global safety pass: only push later nodes downward so list order never moves upward
  for (let iter = 0; iter < 8; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const halfW = (newWordDimensions[i].width + newWordDimensions[j].width) / 2 + padX;
        const halfH = (newWordDimensions[i].height + newWordDimensions[j].height) / 2 + padY;
        const dx = nodes[j].x - nodes[i].x;
        const dy = nodes[j].y - nodes[i].y;
        if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
          moved = true;
          nodes[j].y = Math.max(nodes[j].y, nodes[i].y + halfH);
        }
      }
    }
    if (!moved) break;
  }

  // 7. Additional proximity constellation lines between words in different mini-islands
  const maxInterIslandDist = 260;
  const maxInterIslandLinksPerWord = 2;
  const interIslandCandidates = [];
  for (let i = 0; i < nodes.length; i++) {
    for (let j = i + 1; j < nodes.length; j++) {
      if (islandOf[i] === islandOf[j]) continue;
      if (edgeSet.has(`${i}-${j}`)) continue;
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d <= maxInterIslandDist) {
        interIslandCandidates.push({ i, j, d });
      }
    }
  }
  interIslandCandidates.sort((a, b) => a.d - b.d);
  for (const { i, j } of interIslandCandidates) {
    if (
      interIslandDegree[i] < maxInterIslandLinksPerWord &&
      interIslandDegree[j] < maxInterIslandLinksPerWord
    ) {
      interIslandDegree[i] += 1;
      interIslandDegree[j] += 1;
      edgeSet.add(`${i}-${j}`);
      edges.push([i, j, 'bridge']);
    }
  }

  const newPositions = nodes.map((n) => ({
    centerX: Math.round(n.x),
    centerY: Math.round(n.y),
  }));

  return { positions: newPositions, wordDimensions: newWordDimensions, edges, islandHalos };
}

/**
 * Compact Bird's-Eye Summary layout:
 * Places the Trailhead Signpost at (0, 0) and packs all words almost side-by-side
 * in clean, uniform centered horizontal rows around it (leaving snug breathing room
 * for corner emoji stickers) so the whole list fits at a crisp, readable zoom level.
 */
export function calculateCompactWordPositions(wordList, wordRefs, mapRef) {
  if (!wordList?.length || !mapRef?.current) {
    return { positions: [], wordDimensions: [], edges: [], islandHalos: [] };
  }

  const newWordDimensions = wordList.map((_, index) => {
    const el = wordRefs.current[index];
    return {
      width: el?.offsetWidth || 160,
      height: el?.offsetHeight || 56,
    };
  });

  const gapX = 24;
  const rowPitchY = 82;
  const signHalfW = 160;
  const signHalfH = 84;
  const signSplitHalfSpan = signHalfW + gapX;

  const aspect =
    typeof window !== 'undefined' && window.innerHeight > 0
      ? Math.max(0.75, Math.min(1.6, window.innerWidth / window.innerHeight))
      : 1.35;

  const totalLinearW = newWordDimensions.reduce((sum, d) => sum + d.width + gapX, 0);
  // Add equivalent linear width for the 2–3 middle rows that reserve center space for the signpost
  const effectiveLinearW = totalLinearW + signSplitHalfSpan * 2 * 2.4;
  const estRows = Math.max(
    4,
    Math.round(Math.sqrt(effectiveLinearW / (rowPitchY * aspect)))
  );
  const targetRowW = Math.max(540, Math.ceil(effectiveLinearW / estRows));
  const halfWingCap = Math.max(180, (targetRowW - signSplitHalfSpan * 2) / 2);

  // Build rows outward from top to bottom; middle rows split cleanly left & right of the signpost
  const fullRows = [];
  const splitRows = []; // each entry: { left: idx[], right: idx[] }
  const splitRowCount = wordList.length >= 12 ? 3 : 2;

  let cursor = 0;
  // Reserve words for the middle split rows first so the signpost is always framed nicely
  for (let s = 0; s < splitRowCount && cursor < wordList.length; s++) {
    const left = [];
    const right = [];
    let leftW = 0;
    let rightW = 0;

    while (cursor < wordList.length) {
      const w = newWordDimensions[cursor].width;
      const canLeft = left.length === 0 || leftW + gapX + w <= halfWingCap;
      const canRight = right.length === 0 || rightW + gapX + w <= halfWingCap;
      if (!canLeft && !canRight) break;

      if (canLeft && (!canRight || leftW <= rightW)) {
        left.push(cursor);
        leftW += (left.length > 1 ? gapX : 0) + w;
      } else {
        right.push(cursor);
        rightW += (right.length > 1 ? gapX : 0) + w;
      }
      cursor += 1;
    }

    if (left.length || right.length) {
      splitRows.push({ left, right });
    }
  }

  // Pack all remaining words into uniform horizontal rows
  while (cursor < wordList.length) {
    const row = [];
    let rowW = 0;
    while (cursor < wordList.length) {
      const w = newWordDimensions[cursor].width;
      if (row.length > 0 && rowW + gapX + w > targetRowW) break;
      row.push(cursor);
      rowW += (row.length > 1 ? gapX : 0) + w;
      cursor += 1;
    }
    fullRows.push(row);
  }

  // Distribute full rows evenly above and below the middle split rows
  const topRowCount = Math.ceil(fullRows.length / 2);
  const topRows = fullRows.slice(0, topRowCount);
  const bottomRows = fullRows.slice(topRowCount);

  const nodes = new Array(wordList.length);

  // Place middle split rows symmetrically around y = 0
  const splitStartY = -((splitRows.length - 1) * rowPitchY) / 2;
  splitRows.forEach((sr, sIdx) => {
    const y = splitStartY + sIdx * rowPitchY;

    // Left wing flows leftward from -signSplitHalfSpan
    let lx = -signSplitHalfSpan;
    for (let i = sr.left.length - 1; i >= 0; i--) {
      const idx = sr.left[i];
      const w = newWordDimensions[idx].width;
      nodes[idx] = { x: lx - w / 2, y };
      lx -= w + gapX;
    }

    // Right wing flows rightward from +signSplitHalfSpan
    let rx = signSplitHalfSpan;
    for (let i = 0; i < sr.right.length; i++) {
      const idx = sr.right[i];
      const w = newWordDimensions[idx].width;
      nodes[idx] = { x: rx + w / 2, y };
      rx += w + gapX;
    }
  });

  // Ensure full rows above/below clear the signpost vertically
  const topBaseY = Math.min(
    splitStartY - rowPitchY,
    -(signHalfH + 44)
  );
  topRows.forEach((row, rIdx) => {
    const y = topBaseY - (topRows.length - 1 - rIdx) * rowPitchY;
    const totalW =
      row.reduce((sum, idx) => sum + newWordDimensions[idx].width, 0) +
      Math.max(0, row.length - 1) * gapX;
    let x = -totalW / 2;
    row.forEach((idx) => {
      const w = newWordDimensions[idx].width;
      nodes[idx] = { x: x + w / 2, y };
      x += w + gapX;
    });
  });

  const bottomBaseY = Math.max(
    splitStartY + (splitRows.length - 1) * rowPitchY + rowPitchY,
    signHalfH + 44
  );
  bottomRows.forEach((row, rIdx) => {
    const y = bottomBaseY + rIdx * rowPitchY;
    const totalW =
      row.reduce((sum, idx) => sum + newWordDimensions[idx].width, 0) +
      Math.max(0, row.length - 1) * gapX;
    let x = -totalW / 2;
    row.forEach((idx) => {
      const w = newWordDimensions[idx].width;
      nodes[idx] = { x: x + w / 2, y };
      x += w + gapX;
    });
  });

  // Subtle faint nearest-neighbor constellation threads
  const edges = [];
  const edgeSet = new Set();
  for (let i = 0; i < nodes.length; i++) {
    const dists = [];
    for (let j = 0; j < nodes.length; j++) {
      if (i === j) continue;
      const d = Math.hypot(nodes[i].x - nodes[j].x, nodes[i].y - nodes[j].y);
      if (d <= 210) dists.push({ j, d });
    }
    dists
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
      .forEach(({ j }) => {
        const key = i < j ? `${i}-${j}` : `${j}-${i}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([i, j, 'island']);
        }
      });
  }

  // Single soft radial glow behind the whole compact grid
  let maxAbsX = 240;
  let maxAbsY = 180;
  for (let i = 0; i < nodes.length; i++) {
    maxAbsX = Math.max(maxAbsX, Math.abs(nodes[i].x) + newWordDimensions[i].width / 2);
    maxAbsY = Math.max(maxAbsY, Math.abs(nodes[i].y) + newWordDimensions[i].height / 2);
  }
  const islandHalos = [
    {
      cx: 0,
      cy: 0,
      rx: Math.round(maxAbsX * 0.9),
      ry: Math.round(maxAbsY * 0.9),
    },
  ];

  const newPositions = nodes.map((n) => ({
    centerX: Math.round(n.x),
    centerY: Math.round(n.y),
  }));

  return { positions: newPositions, wordDimensions: newWordDimensions, edges, islandHalos };
}

export function calculateZoom(zoomDelta, currentZoom, zoomMin, zoomMax) {
  return Number(Math.min(Math.max(currentZoom + zoomDelta, zoomMin), zoomMax).toFixed(2));
}

export function calculatePan(deltaX, deltaY, currentOffset, mapRect) {
  const halfW = Math.max((mapRect?.width || 1200) * 0.58, 520);
  const halfH = Math.max((mapRect?.height || 900) * 0.58, 440);

  return {
    x: Math.max(-halfW, Math.min(halfW, currentOffset.x + deltaX)),
    y: Math.max(-halfH, Math.min(halfH, currentOffset.y + deltaY)),
  };
}

/**
 * Treat phones (<768px) and portrait tablets (<1024px & taller than wide, e.g. iPad Mini portrait)
 * as bottom-sheet viewports so the Peek & Pull-Up drawer never crowds the map horizontally.
 */
export function isBottomSheetViewport(
  w = typeof window !== 'undefined' ? window.innerWidth : 1280,
  h = typeof window !== 'undefined' ? window.innerHeight : 800
) {
  return w < 768 || (w < 1024 && h > w);
}

/**
 * Compute a pan offset that keeps the selected word comfortably framed:
 * - Bottom-sheet mode (phones & portrait tablets): centers the word in the open sky above the sheet.
 * - Side-card mode (desktop, landscape tablets, and large portrait tablets like iPad Pro 13"):
 *   - Portrait (vh > vw): frames into the spacious upper sky above the bottom-right popup.
 *   - Landscape: only triggers a right-side nudge when close to the bottom-right popup and pulls
 *     gently without shoving the word too far left.
 */
export function computePanForSelectedWord(
  pos,
  zoomLevel,
  panOffset,
  centerAlways = false
) {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const bottomSheet = isBottomSheetViewport(vw, vh);

  if (bottomSheet) {
    const headerH = 64;
    const peekTop = vh * 0.56;
    const availCenterY = (headerH + peekTop) / 2;
    return {
      x: Math.round(-pos.centerX * zoomLevel),
      y: Math.round(-pos.centerY * zoomLevel + (availCenterY - vh / 2)),
    };
  }

  // Side-card mode (desktop, landscape tablets, and large portrait tablets like iPad Pro 13")
  const isCenteredDesktop = !isBottomSheetViewport(vw, vh) && vw >= 1180 && vh >= 760;
  const ultrawideInset = isCenteredDesktop ? Math.max(20, Math.round((vw - 1520) / 2)) : 20;
  const cardWidth = isCenteredDesktop ? 432 : 408;
  const availTop = vw >= 1024 ? 124 : 84;
  const isPortraitSideCard = vh > vw;

  const screenX = vw / 2 + panOffset.x + pos.centerX * zoomLevel;
  const screenY = vh / 2 + panOffset.y + pos.centerY * zoomLevel;

  // On landscape, reserve the inspector card's footprint on the right (and mirror the
  // centered ultrawide stage on the left) so the selected word sits comfortably beside the card.
  const availLeft = isPortraitSideCard ? 64 : Math.max(64, ultrawideInset);
  const availRight = isPortraitSideCard
    ? vw - 64
    : Math.max(240, vw - ultrawideInset - cardWidth - 28);
  const availBottom = isPortraitSideCard
    ? Math.max(availTop + 220, vh - Math.min(500, Math.round(vh * 0.42)) - 24)
    : vh - 84;

  const availW = Math.max(120, availRight - availLeft);
  const availH = Math.max(120, availBottom - availTop);
  const availCenterX = (availLeft + availRight) / 2;
  const availCenterY = (availTop + availBottom) / 2;

  const leftTriggerInset = Math.max(90, Math.min(180, availW * 0.2));
  // Keep right-edge trigger tighter in landscape so words near screen center aren't yanked left
  const rightTriggerInset = isPortraitSideCard
    ? Math.max(90, Math.min(180, availW * 0.2))
    : 72;
  const triggerInsetY = Math.max(95, Math.min(180, availH * 0.24));

  const safeMinX = Math.min(availCenterX - 30, availLeft + leftTriggerInset);
  const safeMaxX = Math.max(availCenterX + 30, availRight - rightTriggerInset);
  const safeMinY = Math.min(availCenterY - 30, availTop + triggerInsetY);
  const safeMaxY = Math.max(availCenterY + 30, availBottom - triggerInsetY);

  const needsNudgeX = screenX < safeMinX || screenX > safeMaxX;
  const needsNudgeY = screenY < safeMinY || screenY > safeMaxY;

  if (!needsNudgeX && !needsNudgeY && !centerAlways) {
    return panOffset;
  }

  // When nudging from the right in landscape, settle comfortably near the right-center of
  // the open area instead of throwing the word far to the left.
  const restTargetX =
    !isPortraitSideCard && !centerAlways && screenX > safeMaxX
      ? Math.min(safeMaxX - 110, availCenterX + availW * 0.14)
      : availCenterX;

  const pullX = centerAlways ? 1 : screenX > safeMaxX && !isPortraitSideCard ? 0.62 : 0.74;
  const pullY = centerAlways ? 1 : 0.76;
  const targetScreenX =
    needsNudgeX || centerAlways ? screenX + (restTargetX - screenX) * pullX : screenX;
  const targetScreenY =
    needsNudgeY || centerAlways ? screenY + (availCenterY - screenY) * pullY : screenY;

  return {
    x: Math.round(panOffset.x + (targetScreenX - screenX)),
    y: Math.round(panOffset.y + (targetScreenY - screenY)),
  };
}
