import React from "react";
import { Composition, Still } from "remotion";
import {
  GenesisFlyover,
  StillGoldenHour,
  StillRiverCloseup,
  StillTwilight,
} from "./compositions/GenesisFlyover";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GenesisFlyover"
        component={GenesisFlyover}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
      />
      <Still
        id="StillGoldenHour"
        component={StillGoldenHour}
        width={1920}
        height={1080}
      />
      <Still
        id="StillRiverCloseup"
        component={StillRiverCloseup}
        width={1920}
        height={1080}
      />
      <Still
        id="StillTwilight"
        component={StillTwilight}
        width={1920}
        height={1080}
      />
    </>
  );
};
