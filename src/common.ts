import { sequenceS } from "fp-ts/Apply";
import { log } from "fp-ts/Console";
import type { Endomorphism } from "fp-ts/Endomorphism";
import { flow, identity, pipe } from "fp-ts/function";
import * as IO from "fp-ts/IO";
import * as RA from "fp-ts/ReadonlyArray";
import * as S from "fp-ts/string";

const argv: IO.IO<ReadonlyArray<string>> = () => Bun.argv;

const haveCmdFlag = (flag: string) =>
  pipe(argv, IO.map(flow(RA.dropLeft(2), RA.elem(S.Eq)(flag))));

const getCmdFlags = sequenceS(IO.Apply)({
  test: haveCmdFlag("test"),
  part2: haveCmdFlag("part2"),
});

export const toNumbers = flow(S.trim, S.split("\n"), RA.map(Number));

export const runDay = <V>(
  testInput: string,
  realInput: string,
  solve: (part2: boolean) => (input: string) => V,
) =>
  pipe(
    getCmdFlags,
    IO.map(({ test, part2 }) =>
      pipe(test ? testInput : realInput, solve(part2)),
    ),
    IO.flatMap(log),
  )();

export const applyUnless =
  <A>(f: Endomorphism<A>) =>
  (b: boolean) =>
    b ? identity : f;

export const applyWhen =
  <A>(f: Endomorphism<A>) =>
  (b: boolean) =>
    b ? f : identity;
