import React from 'react';
import {Composition} from 'remotion';
import {Opening, OPENING_FRAMES} from './Opening';

export const FPS = 30;

export const Root = () => (
  <>
    <Composition id="Opening" component={Opening} durationInFrames={OPENING_FRAMES} fps={FPS} width={1920} height={1080} />
  </>
);
