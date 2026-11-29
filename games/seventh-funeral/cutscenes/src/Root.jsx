import React from 'react';
import {Composition} from 'remotion';
import {Opening, OPENING_FRAMES} from './Opening';
import {SurfaceEnding, SURFACE_FRAMES, TrueEnding, TRUE_FRAMES} from './Endings';

export const FPS = 30;

export const Root = () => (
  <>
    <Composition id="Opening" component={Opening} durationInFrames={OPENING_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="SurfaceEnding" component={SurfaceEnding} durationInFrames={SURFACE_FRAMES} fps={FPS} width={1920} height={1080} />
    <Composition id="TrueEnding" component={TrueEnding} durationInFrames={TRUE_FRAMES} fps={FPS} width={1920} height={1080} />
  </>
);
