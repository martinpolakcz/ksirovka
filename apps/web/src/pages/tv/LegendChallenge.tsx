import type { ScoreGameType } from "@/lib/api";
import { GAME_LABELS, ranyLabel } from "./tv-shared";

type LegendChallengeProps = {
  gameType: ScoreGameType;
  recordTotal: number | null;
  recordName: string | null;
  todayTotal: number | null;
  todayName: string | null;
};

export function LegendChallenge({
  gameType,
  recordTotal,
  recordName,
  todayTotal,
  todayName,
}: LegendChallengeProps) {
  let line = "Letošní rekord se teprve píše";
  if (recordTotal != null && recordName) {
    if (todayTotal == null) {
      line = "Dnes se na rekord ještě čeká";
    } else if (todayTotal < recordTotal) {
      line = `${todayName} přepsal letošní rekord o ${recordTotal - todayTotal} ${ranyLabel(recordTotal - todayTotal)}`;
    } else if (todayTotal === recordTotal) {
      line = `${todayName ?? recordName} drží letošní rekord`;
    } else {
      const gap = todayTotal - recordTotal;
      line = `Do letošního rekordu zbývá ${gap} ${ranyLabel(gap)}`;
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col justify-end">
      <p className="text-sm font-semibold text-teal">Letošní rekord</p>
      <p className="mt-2 font-display text-2xl font-semibold leading-tight text-ink lg:text-4xl xl:text-5xl">
        {recordName && recordTotal != null ? `${recordName} · ${recordTotal}` : "Zatím nikdo"}
      </p>
      <p className="mt-1 text-sm leading-normal text-ink/40">{GAME_LABELS[gameType]}</p>
      <p className="mt-3 font-display text-xl font-semibold leading-normal text-orange lg:mt-4 lg:text-2xl xl:text-3xl">
        {line}
      </p>
    </div>
  );
}
