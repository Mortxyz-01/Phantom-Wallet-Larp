import {Composition} from 'remotion';
import {RoleplayPromo} from './RoleplayPromo';

export const Root = () => (
  <Composition
    id="RoleplayPromo"
    component={RoleplayPromo}
    width={1080}
    height={1920}
    fps={30}
    durationInFrames={600}
  />
);
