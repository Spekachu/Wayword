/**
 * Collision-free constellation layouts:
 * - 'island': tight elliptical golden-angle cluster
 * - 'trail': swaying serpentine path ordered by semantic relatedness
 */
export function calculateWordPositions(wordList, wordRefs, mapRef, layoutMode = 'island') {
  if (!wordList?.length || !mapRef?.current) {
    return { positions: [], wordDimensions: [], edges: [] };
  }

  const newWordDimensions = wordList.map((_, index) => {
    const el = wordRefs.current[index];
    return {
      width: el?.offsetWidth || 160,
      height: el?.offsetHeight || 56,
    };
  });

  let nodes;

  if (layoutMode === 'trail') {
    // Serpentine swaying trail: starts in the upper-center viewport and winds downward
    // swaying smoothly left and right with breathing room for flag milestone markers.
    const stepY = 82;
    const swayAmplitude = 240;
    const startY = -Math.min(260, Math.max(90, (wordList.length - 1) * 24));

    nodes = wordList.map((_, index) => {
      if (index === 0) {
        return { x: 0, y: startY };
      }
      const waveX = Math.sin(index * 0.62) * swayAmplitude;
      const zigX = (index % 2 === 0 ? -1 : 1) * 44;
      return {
        x: waveX + zigX,
        y: startY + index * stepY,
      };
    });
  } else {
    // Semantic bird's-eye archipelago: compact serpentine rows of semantically chained words
    // (middle ground between Path's clear semantic flow and Island's compact bird's-eye overview)
    const count = wordList.length;
    const cols = Math.max(3, Math.min(6, Math.round(Math.sqrt(count * 1.15))));
    const rows = Math.ceil(count / cols);
    const colSpacing = 228;
    const rowSpacing = 88;

    nodes = wordList.map((_, index) => {
      const row = Math.floor(index / cols);
      const rawCol = index % cols;
      // Serpentine direction so the end of one row flows smoothly into the start of the next
      const col = row % 2 === 0 ? rawCol : cols - 1 - rawCol;
      const itemsInRow = row === rows - 1 ? count - row * cols : cols;
      const rowOffset = row === rows - 1 && row % 2 === 0 ? (cols - itemsInRow) / 2 : 0;
      const centeredCol = col + rowOffset - (cols - 1) / 2;
      const centeredRow = row - (rows - 1) / 2;
      const waveY = Math.sin(col * 1.15 + row * 0.9) * 14;
      const waveX = (row % 2 === 0 ? -1 : 1) * 16;

      return {
        x: centeredCol * colSpacing + waveX,
        y: centeredRow * rowSpacing + waveY,
      };
    });
  }

  // Fast AABB collision relaxation with extra horizontal clearance for left-border main emoji stickers
  const padX = layoutMode === 'trail' ? 38 : 34;
  const padY = layoutMode === 'trail' ? 16 : 13;
  const maxIter = layoutMode === 'trail' ? 32 : 52;

  for (let iter = 0; iter < maxIter; iter++) {
    let moved = false;
    for (let i = 0; i < nodes.length; i++) {
      for (let j = i + 1; j < nodes.length; j++) {
        const halfW = (newWordDimensions[i].width + newWordDimensions[j].width) / 2 + padX;
        const halfH = (newWordDimensions[i].height + newWordDimensions[j].height) / 2 + padY;

        let dx = nodes[j].x - nodes[i].x;
        let dy = nodes[j].y - nodes[i].y;

        if (Math.abs(dx) < halfW && Math.abs(dy) < halfH) {
          moved = true;
          if (dx === 0 && dy === 0) {
            dx = (j % 2 === 0 ? 1 : -1) * 4;
            dy = (j % 3 === 0 ? 1 : -1) * 4;
          }
          const overlapX = halfW - Math.abs(dx);
          const overlapY = halfH - Math.abs(dy);

          if (overlapX < overlapY) {
            const push = (overlapX / 2) * (dx >= 0 ? 1 : -1);
            if (i === 0) {
              nodes[j].x += push * 2;
            } else {
              nodes[i].x -= push;
              nodes[j].x += push;
            }
          } else {
            const push = (overlapY / 2) * (dy >= 0 ? 1 : -1);
            if (i === 0) {
              nodes[j].y += push * 2;
            } else {
              nodes[i].y -= push;
              nodes[j].y += push;
            }
          }
        }
      }
    }
    if (!moved) break;
  }

  const newPositions = nodes.map((n) => ({
    centerX: Math.round(n.x),
    centerY: Math.round(n.y),
  }));

  const edges = [];
  if (layoutMode === 'trail') {
    // Sequential stepping-stone trail edges
    for (let i = 0; i < newPositions.length - 1; i++) {
      edges.push([i, i + 1]);
    }
  } else {
    // Semantic bird's-eye constellation mesh: link sequential semantic neighbors + 1 nearby neighbor
    const edgeSet = new Set();
    for (let i = 0; i < newPositions.length - 1; i++) {
      const key = `${i}-${i + 1}`;
      edgeSet.add(key);
      edges.push([i, i + 1]);
    }
    for (let i = 0; i < newPositions.length; i++) {
      let bestJ = -1;
      let bestD = 320;
      for (let j = 0; j < newPositions.length; j++) {
        if (Math.abs(i - j) <= 1) continue;
        const d = Math.hypot(
          newPositions[i].centerX - newPositions[j].centerX,
          newPositions[i].centerY - newPositions[j].centerY
        );
        if (d < bestD) {
          bestD = d;
          bestJ = j;
        }
      }
      if (bestJ !== -1) {
        const key = i < bestJ ? `${i}-${bestJ}` : `${bestJ}-${i}`;
        if (!edgeSet.has(key)) {
          edgeSet.add(key);
          edges.push([i, bestJ]);
        }
      }
    }
  }

  return { positions: newPositions, wordDimensions: newWordDimensions, edges };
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
 * Compute a pan offset that guarantees the selected word is never covered by the popup:
 * - Bottom-sheet mode (phones & portrait tablets): centers the word in the open area above the Peek sheet.
 * - Side-card mode (landscape tablets & desktop): if the word would be covered by the right-hand popup
 *   (or outside the comfortable viewport), smoothly slides it to the center of the remaining space to the left.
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

  // Side-card mode (landscape tablets & desktop):
  // Keep the map steady if the word is already comfortably inside the open area left of the card.
  // If it's close to or past a boundary, nudge it gently back inside a comfortable margin
  // rather than yanking the entire canvas to dead-center.
  const cardFootprint = 452;
  const availLeft = 72;
  const availRight = Math.max(220, vw - cardFootprint - 36);
  const availTop = vw >= 1024 ? 128 : 88;
  const availBottom = vh - 92;

  const availW = Math.max(120, availRight - availLeft);
  const availH = Math.max(120, availBottom - availTop);

  const screenX = vw / 2 + panOffset.x + pos.centerX * zoomLevel;
  const screenY = vh / 2 + panOffset.y + pos.centerY * zoomLevel;

  const outOfBounds =
    screenX < availLeft ||
    screenX > availRight ||
    screenY < availTop ||
    screenY > availBottom;

  if (!outOfBounds && !centerAlways) {
    return panOffset;
  }

  // Target an inner comfort box so boundary taps glide gently inward instead of snapping across the screen
  const comfortX = Math.min(130, availW * 0.28);
  const comfortY = Math.min(100, availH * 0.25);
  const minTargetX = availLeft + comfortX;
  const maxTargetX = availRight - comfortX;
  const minTargetY = availTop + comfortY;
  const maxTargetY = availBottom - comfortY;

  const availCenterX = (availLeft + availRight) / 2;
  const availCenterY = (availTop + availBottom) / 2;

  let targetScreenX = screenX;
  let targetScreenY = screenY;

  if (centerAlways && outOfBounds) {
    targetScreenX = availCenterX;
    targetScreenY = availCenterY;
  } else {
    if (screenX < availLeft) targetScreenX = Math.min(availCenterX, minTargetX);
    else if (screenX > availRight) targetScreenX = Math.max(availCenterX, maxTargetX);

    if (screenY < availTop) targetScreenY = Math.min(availCenterY, minTargetY);
    else if (screenY > availBottom) targetScreenY = Math.max(availCenterY, maxTargetY);
  }

  return {
    x: Math.round(panOffset.x + (targetScreenX - screenX)),
    y: Math.round(panOffset.y + (targetScreenY - screenY)),
  };
}

