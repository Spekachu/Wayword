/**
 * Collision-free elliptical golden-angle constellation layout
 */
export function calculateWordPositions(wordList, wordRefs, mapRef) {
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

  const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~2.39996 rad
  const nodes = wordList.map((_, index) => {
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

  // Fast AABB collision relaxation so pills pack snugly with zero overlap
  const padX = 14;
  const padY = 11;
  for (let iter = 0; iter < 42; iter++) {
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

  let maxAbsX = 400;
  let maxAbsY = 300;
  const newPositions = nodes.map((n, idx) => {
    const hw = newWordDimensions[idx].width / 2;
    const hh = newWordDimensions[idx].height / 2;
    maxAbsX = Math.max(maxAbsX, Math.abs(n.x) + hw + 120);
    maxAbsY = Math.max(maxAbsY, Math.abs(n.y) + hh + 120);
    return {
      centerX: Math.round(n.x),
      centerY: Math.round(n.y),
    };
  });

  if (mapRef.current) {
    mapRef.current.style.width = `${Math.round(maxAbsX * 2)}px`;
    mapRef.current.style.height = `${Math.round(maxAbsY * 2)}px`;
  }

  // Build subtle constellation edges (connect each node to its 2 closest neighbors)
  const edgeSet = new Set();
  const edges = [];
  for (let i = 0; i < newPositions.length; i++) {
    const dists = [];
    for (let j = 0; j < newPositions.length; j++) {
      if (i === j) continue;
      const d = Math.hypot(
        newPositions[i].centerX - newPositions[j].centerX,
        newPositions[i].centerY - newPositions[j].centerY
      );
      if (d < 420) dists.push({ j, d });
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

  return { positions: newPositions, wordDimensions: newWordDimensions, edges };
}

export function calculateZoom(zoomDelta, currentZoom, zoomMin, zoomMax) {
  return Number(Math.min(Math.max(currentZoom + zoomDelta, zoomMin), zoomMax).toFixed(2));
}

export function calculatePan(deltaX, deltaY, currentOffset, mapRect) {
  const halfW = Math.max((mapRect?.width || 1200) * 0.55, 500);
  const halfH = Math.max((mapRect?.height || 900) * 0.55, 400);

  return {
    x: Math.max(-halfW, Math.min(halfW, currentOffset.x + deltaX)),
    y: Math.max(-halfH, Math.min(halfH, currentOffset.y + deltaY)),
  };
}
