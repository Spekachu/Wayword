import React, {
  forwardRef,
  useContext,
  useState,
  useRef,
  useLayoutEffect,
  useImperativeHandle,
  useEffect,
} from 'react';
import { IoLocationSharp } from 'react-icons/io5';
import { AppContext } from '../contexts/AppContext';

/**
 * Isolated hover map pin driven imperatively via ref from WordMap,
 * so hovering words never triggers AppContext re-renders across MainMenu/ContentWindow.
 */
const HoverMapPin = forwardRef((_, ref) => {
  const { pinPosition } = useContext(AppContext);
  const [hoverPinPosition, setHoverPinPosition] = useState(null);
  const hideTimerRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      show(pos) {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
        setHoverPinPosition(pos);
      },
      hide() {
        if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
        hideTimerRef.current = setTimeout(() => {
          hideTimerRef.current = null;
          setHoverPinPosition(null);
        }, 160);
      },
      hideImmediate() {
        if (hideTimerRef.current) {
          clearTimeout(hideTimerRef.current);
          hideTimerRef.current = null;
        }
        setHoverPinPosition(null);
      },
    }),
    []
  );

  useEffect(() => {
    return () => {
      if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    };
  }, []);

  const isOverSelected =
    Boolean(hoverPinPosition && pinPosition) &&
    hoverPinPosition.x === pinPosition.x &&
    hoverPinPosition.y === pinPosition.y;

  const shouldShow = Boolean(hoverPinPosition && !isOverSelected);

  const [displayPos, setDisplayPos] = useState(null);
  const [visible, setVisible] = useState(false);
  const [offsetY, setOffsetY] = useState(-22);
  const [instantMove, setInstantMove] = useState(false);

  const wasShowingRef = useRef(false);
  const rafRef = useRef(null);

  useLayoutEffect(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (shouldShow && hoverPinPosition) {
      if (!wasShowingRef.current) {
        setInstantMove(true);
        setDisplayPos(hoverPinPosition);
        setOffsetY(-22);
        setVisible(false);

        rafRef.current = requestAnimationFrame(() => {
          rafRef.current = requestAnimationFrame(() => {
            setInstantMove(false);
            setOffsetY(0);
            setVisible(true);
          });
        });
      } else {
        setInstantMove(false);
        setDisplayPos(hoverPinPosition);
        setOffsetY(0);
        setVisible(true);
      }
      wasShowingRef.current = true;
    } else {
      if (wasShowingRef.current) {
        setInstantMove(false);
        setOffsetY(-18);
        setVisible(false);
      }
      wasShowingRef.current = false;
    }

    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
    };
  }, [shouldShow, hoverPinPosition]);

  if (!displayPos) return null;

  return (
    <div
      className="hidden md:block absolute z-20 text-5xl text-orange-400/55 origin-bottom drop-shadow-[1px_-1px_0_rgba(255,255,255,0.8)] pointer-events-none animate-wobble will-change-transform"
      style={{
        top: displayPos.y,
        left: displayPos.x,
        marginTop: `${offsetY}px`,
        transition: instantMove
          ? 'none'
          : `
            top 0.25s cubic-bezier(.5,2,.8,1),
            left 0.25s cubic-bezier(.4,0,.2,1),
            margin-top 0.24s cubic-bezier(.5,2,.8,1),
            opacity 0.18s ease-out
          `,
        opacity: visible ? '1' : '0',
      }}
    >
      <span className="inline-block origin-bottom">
        <IoLocationSharp />
      </span>
    </div>
  );
});

export default React.memo(HoverMapPin);
