import { flow } from "fp-ts/function";
import { concatAll } from "fp-ts/Monoid";
import * as N from "fp-ts/number";
import * as Ord from "fp-ts/Ord";
import * as RA from "fp-ts/ReadonlyArray";
import { split, trim } from "fp-ts/string";
import { applyWhen, runDay } from "../common.ts";
import realInput from "./real.input" with { type: "text" };
import testInput from "./test.input" with { type: "text" };

const ring = "roygbv";
const distance = (a: string, b: string) =>
  ((ring.indexOf(b) - ring.indexOf(a) + 5) % 6) + 1;

export const solve = flow(
  RA.prepend("r"),
  (cs) => RA.zipWith(cs, RA.dropLeft(1)(cs), distance),
  concatAll(N.MonoidSum),
);

const maximiseMap = Ord.contramap(
  (c: string) => (ring.length - ring.indexOf(c)) % ring.length,
)(N.Ord);

const getInput = (part2: boolean) =>
  flow(trim, split(""), applyWhen(RA.sort(maximiseMap))(part2));

export const solver = (part2: boolean) => flow(getInput(part2), solve);

if (import.meta.main) runDay(testInput, realInput, solver);
