import React, { useSyncExternalStore } from 'react';
import { FaVolumeHigh, FaSpinner } from 'react-icons/fa6';
import { getSpeechState, subscribeSpeechState } from '../utils/speech';

/**
 * Returns 'idle' | 'loading' | 'playing' for the given playKey.
 */
export function useSpeechStatus(playKey) {
  const state = useSyncExternalStore(subscribeSpeechState, getSpeechState, getSpeechState);
  if (!playKey || state.playKey !== playKey) return 'idle';
  return state.status;
}

/**
 * Drop-in speaker icon that automatically shows a loading spinner while audio
 * is fetching/initializing and a subtle pulse while speaking.
 */
const AudioIcon = ({
  playKey,
  className = '',
  loadingClassName = '',
  playingClassName = 'text-amber-300',
}) => {
  const status = useSpeechStatus(playKey);

  if (status === 'loading') {
    return (
      <FaSpinner
        className={`animate-spin ${className} ${loadingClassName}`.trim()}
        aria-hidden="true"
      />
    );
  }

  if (status === 'playing') {
    return (
      <FaVolumeHigh
        className={`animate-pulse ${className} ${playingClassName}`.trim()}
        aria-hidden="true"
      />
    );
  }

  return <FaVolumeHigh className={className} aria-hidden="true" />;
};

export default AudioIcon;
