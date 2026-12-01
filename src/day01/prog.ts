import { flow, pipe } from "fp-ts/function";
import { concatAll } from "fp-ts/Monoid";
import * as N from "fp-ts/number";
import * as Ord from "fp-ts/Ord";
import * as RA from "fp-ts/ReadonlyArray";
import * as RM from "fp-ts/ReadonlyMap";
import * as RTup from "fp-ts/ReadonlyTuple";
import { applyUnless, runDay, toNumbers } from "../common.ts";
import realInput from "./real.input" with { type: "text" };
import testInput from "./test.input" with { type: "text" };

const solve = (ord: Ord.Ord<number>) =>
  flow(
    toNumbers,
    RA.map((n) => [n, 1] as const),
    RM.fromFoldable(N.Eq, N.SemigroupSum, RA.Foldable),
    RM.toReadonlyArray(N.Ord),
    RA.sort(Ord.contramap(RTup.snd)(ord)),
    RA.takeLeft(3),
    RA.map(RTup.fst),
    concatAll(N.MonoidProduct),
  );

const getOrd = (part2: boolean) => pipe(N.Ord, applyUnless(Ord.reverse)(part2));

export const solver = flow(getOrd, solve);

if (import.meta.main) runDay(testInput, realInput, solver);
