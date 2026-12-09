import React from "react";
import { Composition, Still } from "remotion";
import {
  GenesisFlyover,
  StillContinentOverview,
  StillGoldenHour,
  StillHarborDelta,
  StillOreHighlands,
  StillTwilight,
} from "./compositions/GenesisFlyover";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="GenesisFlyover"
        component={GenesisFlyover}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Still
        id="StillContinentOverview"
        component={StillContinentOverview}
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
        id="StillHarborDelta"
        component={StillHarborDelta}
        width={1920}
        height={1080}
      />
      <Still
        id="StillOreHighlands"
        component={StillOreHighlands}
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
