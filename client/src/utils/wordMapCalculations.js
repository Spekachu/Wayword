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
    const milestoneExtraGap = 36;
    const swayAmplitude = 240;
    const startY = -Math.min(260, Math.max(90, (wordList.length - 1) * 24));

    let currentY = startY;
    nodes = wordList.map((_, index) => {
      if (index === 0) {
        return { x: 0, y: startY };
      }
      const isMilestone = (index + 1) % 10 === 0;
      currentY += stepY + (isMilestone ? milestoneExtraGap : 0);
      const waveX = Math.sin(index * 0.62) * swayAmplitude;
      const zigX = (index % 2 === 0 ? -1 : 1) * 44;
      return {
        x: waveX + zigX,
        y: currentY,
      };
    });
  } else {
    // Classic tight elliptical golden-angle island
    const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~2.39996 rad
    nodes = wordList.map((_, index) => {
      if (index === 0) {
        return { x: 0, y: 0 };
      }
      const radiusStep = Math.sqrt(index);
      const angle = index * goldenAngle;
      return {
        x: Math.cos(angle) * radiusStep * 104,
        y: Math.sin(angle) * radiusStep * 66,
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
    // Subtle constellation mesh (connect each node to its 2 closest neighbors)
    const edgeSet = new Set();
    for (let i = 0; i < newPositions.length; i++) {
      const dists = [];
      for (let j = 0; j < newPositions.length; j++) {
        if (i === j) continue;
        const d = Math.hypot(
          newPositions[i].centerX - newPositions[j].centerX,
          newPositions[i].centerY - newPositions[j].centerY
        );
        if (d < 440) dists.push({ j, d });
      }
      dists
        .sort((a, b) => a.d - b.d)
        .slice(0, 2)
        .forEach(({ j }) => {
          const key = i < j ? `${i}-${j}` : `${j}-${i}`;
          if (!edgeSet.has(key)) {
            edgeSet.add(key);
            edges.push([i, j]);
          }
        });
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

  // Side-card mode: popup occupies ~432px + 20px right margin on the right edge
  const cardFootprint = 452;
  const safeLeft = 80;
  const safeRight = Math.max(200, vw - cardFootprint - 32);
  const safeTop = vw >= 1024 ? 128 : 88;
  const safeBottom = vh - 96;

  const screenX = vw / 2 + panOffset.x + pos.centerX * zoomLevel;
  const screenY = vh / 2 + panOffset.y + pos.centerY * zoomLevel;

  const isTabletOrTouch =
    vw <= 1366 ||
    (typeof window !== 'undefined' &&
      Boolean(window.matchMedia?.('(pointer: coarse)').matches));

  const needsPan =
    centerAlways ||
    isTabletOrTouch ||
    screenX < safeLeft ||
    screenX > safeRight ||
    screenY < safeTop ||
    screenY > safeBottom;

  if (!needsPan) {
    return panOffset;
  }

  const availCenterX = Math.max(130, (vw - cardFootprint) / 2);
  const availCenterY = (safeTop + vh - 64) / 2;

  return {
    x: Math.round(-pos.centerX * zoomLevel + (availCenterX - vw / 2)),
    y: Math.round(-pos.centerY * zoomLevel + (availCenterY - vh / 2)),
  };
}

