import React from 'react';
import {Composition} from 'remotion';
import {Opening, OPENING_FRAMES} from './Opening';
import {SurfaceEnding, SURFACE_FRAMES, TrueEnding, TRUE_FRAMES} from './Endings';
import {StayEnding, STAY_FRAMES, AnswerEnding, ANSWER_FRAMES, YanluoFilm, YANLUO_FRAMES, CHAPTER_FRAMES, Chapter1, Chapter2, Chapter3, Chapter4, Chapter5, Chapter6} from './Story';

export const FPS = 30;
const HD = {fps: FPS, width: 1920, height: 1080};

export const Root = () => (
  <>
    <Composition id="Opening" component={Opening} durationInFrames={OPENING_FRAMES} {...HD} />
    <Composition id="SurfaceEnding" component={SurfaceEnding} durationInFrames={SURFACE_FRAMES} {...HD} />
    <Composition id="TrueEnding" component={TrueEnding} durationInFrames={TRUE_FRAMES} {...HD} />
    <Composition id="StayEnding" component={StayEnding} durationInFrames={STAY_FRAMES} {...HD} />
    <Composition id="AnswerEnding" component={AnswerEnding} durationInFrames={ANSWER_FRAMES} {...HD} />
    <Composition id="YanluoFilm" component={YanluoFilm} durationInFrames={YANLUO_FRAMES} {...HD} />
    {[Chapter1, Chapter2, Chapter3, Chapter4, Chapter5, Chapter6].map((C, i) => <Composition key={i} id={`Chapter${i + 1}`} component={C} durationInFrames={CHAPTER_FRAMES} {...HD} />)}
  </>
);
