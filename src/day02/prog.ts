import { flow } from "fp-ts/function";
import { concatAll } from "fp-ts/Monoid";
import * as N from "fp-ts/number";
import * as RA from "fp-ts/ReadonlyArray";
import { split, trim } from "fp-ts/string";
import { runDay } from "../common.ts";
import realInput from "./real.input" with { type: "text" };
import testInput from "./test.input" with { type: "text" };

const ring = "roygbv";
const distance = (a: string, b: string) =>
  ((ring.indexOf(b) - ring.indexOf(a) + 5) % 6) + 1;

export const solver = (_part2: boolean) =>
  flow(
    trim,
    split(""),
    RA.prepend("r"),
    (cs) => RA.zipWith(cs, RA.dropLeft(1)(cs), distance),
    concatAll(N.MonoidSum),
  );

if (import.meta.main) runDay(testInput, realInput, solver);
