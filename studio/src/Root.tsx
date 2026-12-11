import React from "react";
import { Composition, Still } from "remotion";
import {
  GenesisFlyover,
  StillContinentOverview,
  StillGoldenHour,
  StillHarborDelta,
  StillHarborPort,
  StillOreHighlands,
  StillPlainsWindmill,
  StillTownGolden,
  StillTownTwilight,
  StillTwilight,
  TownLifeFlyover,
} from "./compositions/GenesisFlyover";
import {
  EpisodeThumbnail,
  MindDiveShort,
  MindWorldEpisode,
  getEpisodeDurationFrames,
  getShortDurationFrames,
} from "./compositions/MindWorldEpisode";
import { StillBenchLeaderboard, StillBenchPareto } from "./compositions/BenchCharts";
import { BenchEpisode, getBenchEpisodeDurationFrames } from "./compositions/BenchEpisode";
import { BenchShort, getBenchShortDurationFrames } from "./compositions/BenchShort";
import { BenchThumbnail } from "./compositions/BenchThumbnail";
import { Ep3Astra63, getEp3DurationFrames } from "./compositions/Ep3Astra63";
import { Ep3Short, getEp3ShortDurationFrames } from "./compositions/Ep3Short";
import { Ep3Thumbnail } from "./compositions/Ep3Thumbnail";

export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Composition
        id="Ep3Astra63"
        component={Ep3Astra63}
        durationInFrames={getEp3DurationFrames()}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="Ep3Short"
        component={Ep3Short}
        durationInFrames={getEp3ShortDurationFrames(0)}
        calculateMetadata={({ props }) => ({
          durationInFrames: getEp3ShortDurationFrames(Number(props.shortIndex ?? 0)),
        })}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ shortIndex: 0 }}
      />
      <Still
        id="Ep3Thumbnail"
        component={Ep3Thumbnail}
        width={1280}
        height={720}
      />
      <Composition
        id="BenchEpisode"
        component={BenchEpisode}
        durationInFrames={getBenchEpisodeDurationFrames()}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="BenchShort"
        component={BenchShort}
        durationInFrames={getBenchShortDurationFrames(0)}
        calculateMetadata={({ props }) => ({
          durationInFrames: getBenchShortDurationFrames(Number(props.shortIndex ?? 0)),
        })}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ shortIndex: 0 }}
      />
      <Still
        id="BenchThumbnail"
        component={BenchThumbnail}
        width={1280}
        height={720}
      />
      <Composition
        id="MindWorldEpisode"
        component={MindWorldEpisode}
        durationInFrames={getEpisodeDurationFrames()}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="MindDiveShort"
        component={MindDiveShort}
        durationInFrames={getShortDurationFrames(0)}
        calculateMetadata={({ props }) => ({
          durationInFrames: getShortDurationFrames(Number(props.diveIndex ?? 0)),
        })}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={{ diveIndex: 0 }}
      />
      <Still
        id="EpisodeThumbnail"
        component={EpisodeThumbnail}
        width={1280}
        height={720}
      />
      <Composition
        id="TownLifeFlyover"
        component={TownLifeFlyover}
        durationInFrames={300}
        fps={30}
        width={1920}
        height={1080}
      />
      <Composition
        id="GenesisFlyover"
        component={GenesisFlyover}
        durationInFrames={360}
        fps={30}
        width={1920}
        height={1080}
      />
      <Still
        id="StillTownGolden"
        component={StillTownGolden}
        width={1920}
        height={1080}
      />
      <Still
        id="StillTownTwilight"
        component={StillTownTwilight}
        width={1920}
        height={1080}
      />
      <Still
        id="StillHarborPort"
        component={StillHarborPort}
        width={1920}
        height={1080}
      />
      <Still
        id="StillPlainsWindmill"
        component={StillPlainsWindmill}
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
      <Still
        id="StillBenchLeaderboard"
        component={StillBenchLeaderboard}
        width={1920}
        height={1080}
      />
      <Still
        id="StillBenchPareto"
        component={StillBenchPareto}
        width={1920}
        height={1080}
      />
    </>
  );
};
