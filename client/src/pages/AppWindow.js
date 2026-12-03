import React from 'react';
import { WordMapProvider } from '../contexts/WordMapContext';
import WordMap from '../components/WordMap';
import ContentWindow from '../components/ContentWindow';

export const AppWindow = () => {
  return (
    <div id="AppWindow" className="min-h-dvh w-full overflow-hidden">
      <WordMapProvider>
        <WordMap />
        <ContentWindow />
      </WordMapProvider>
    </div>
  );
};
