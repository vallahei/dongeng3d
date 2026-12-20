import React from 'react';
import {Composition, type CalculateMetadataFunction} from 'remotion';
import '@fontsource/baloo-2/800.css';
import '@fontsource/amiri/400.css';
import '@fontsource/amiri/700.css';
import type {PropsVideo} from '../shared/tipe';
import {VideoCerita, Thumbnail} from './VideoCerita';
import {propsDemo} from './demo';

const meta: CalculateMetadataFunction<PropsVideo> = ({props}) => ({
  durationInFrames: Math.max(1, props.totalFrame),
  fps: props.storyboard.fps,
  width: props.storyboard.lebar,
  height: props.storyboard.tinggi,
});

export const Root: React.FC = () => (
  <>
    <Composition id="VideoCerita" component={VideoCerita} defaultProps={propsDemo} calculateMetadata={meta} durationInFrames={150} fps={30} width={1080} height={1920} />
    <Composition
      id="Thumbnail"
      component={Thumbnail}
      defaultProps={propsDemo}
      calculateMetadata={({props}) => ({width: props.storyboard.lebar, height: props.storyboard.tinggi})}
      durationInFrames={1}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
