// didn't write this either

import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { error, log, warn } from "fp-ts/Console";
import * as E from "fp-ts/Either";
import { pipe } from "fp-ts/function";
import * as IO from "fp-ts/IO";
import * as O from "fp-ts/Option";
import * as RA from "fp-ts/ReadonlyArray";
import * as TE from "fp-ts/TaskEither";

const YEAR = 2026;
const LAST_DAY = 12;
const PUZZLE_UTC_OFFSET_MS = -5 * 60 * 60 * 1000;

const template = `import { flow } from "fp-ts/function";
import { trim } from "fp-ts/string";
import { runDay } from "../common.ts";
import realInput from "./real.input" with { type: "text" };
import testInput from "./test.input" with { type: "text" };

export const solver = (_part2: boolean) => flow(trim);

if (import.meta.main) runDay(testInput, realInput, solver);
`;

const attempt = <A>(what: string, f: () => Promise<A>) =>
  TE.tryCatch(f, (e) => new Error(`${what}: ${String(e)}`));

const todaysPuzzle = (): O.Option<number> => {
  const now = new Date(Date.now() + PUZZLE_UTC_OFFSET_MS);
  return now.getUTCFullYear() === YEAR && now.getUTCMonth() === 11
    ? O.some(now.getUTCDate())
    : O.none;
};

const parseDay = (arg: string | undefined) =>
  pipe(
    O.fromNullable(arg),
    O.map(Number),
    O.alt(todaysPuzzle),
    E.fromOption(() => new Error("Usage: bun run new <day>")),
    E.filterOrElse(
      (day) => Number.isInteger(day) && day >= 1 && day <= LAST_DAY,
      (day) => new Error(`Day must be 1-${LAST_DAY}, got ${day}`),
    ),
  );

const isMissingOrEmpty = (path: string) =>
  attempt(path, async () => {
    const file = Bun.file(path);
    return !(await file.exists()) || file.size === 0;
  });

const writeIfMissing = (
  path: string,
  content: TE.TaskEither<Error, string>,
): TE.TaskEither<Error, string> =>
  pipe(
    isMissingOrEmpty(path),
    TE.flatMap((missing) =>
      missing
        ? pipe(
            content,
            TE.flatMap((text) => attempt(path, () => Bun.write(path, text))),
            TE.map(() => `wrote ${path}`),
          )
        : TE.right(`kept  ${path}`),
    ),
  );

const downloadInput = (session: string, day: number) => {
  const url = `https://adventofcode.com/${YEAR}/day/${day}/input`;
  return pipe(
    attempt(url, () =>
      fetch(url, {
        headers: {
          Cookie: `session=${session}`,
          "User-Agent": Bun.env.AOC_USER_AGENT ?? "aoc-day-scaffold",
        },
      }),
    ),
    TE.filterOrElse(
      (response) => response.ok,
      (response) => new Error(`${url}: HTTP ${response.status}`),
    ),
    TE.flatMap((response) => attempt(url, () => response.text())),
  );
};

const realInput = (day: number) =>
  pipe(
    O.fromNullable(Bun.env.AOC_SESSION),
    O.match(
      () =>
        pipe(
          TE.fromIO(warn("AOC_SESSION not set; real.input left empty")),
          TE.map(() => ""),
        ),
      (session) => downloadInput(session, day),
    ),
  );

const scaffold = (day: number) => {
  const dir = join(
    import.meta.dir,
    "..",
    "src",
    `day${String(day).padStart(2, "0")}`,
  );
  return pipe(
    attempt(dir, () => mkdir(dir, { recursive: true })),
    TE.flatMap(() =>
      TE.sequenceSeqArray([
        writeIfMissing(join(dir, "prog.ts"), TE.right(template)),
        writeIfMissing(join(dir, "test.input"), TE.right("")),
        writeIfMissing(join(dir, "answers.json"), TE.right("{}\n")),
        writeIfMissing(join(dir, "real.input"), realInput(day)),
      ]),
    ),
  );
};

const fail = (e: Error): IO.IO<void> =>
  pipe(
    error(e.message),
    IO.flatMap(() => () => {
      process.exitCode = 1;
    }),
  );

const report = (lines: ReadonlyArray<string>): IO.IO<void> =>
  pipe(
    lines,
    RA.traverse(IO.Applicative)(log),
    IO.map(() => undefined),
  );

await pipe(
  TE.fromEither(parseDay(Bun.argv[2])),
  TE.flatMap(scaffold),
  TE.matchE(
    (e) => TE.fromIO(fail(e)),
    (lines) => TE.fromIO(report(lines)),
  ),
)();
