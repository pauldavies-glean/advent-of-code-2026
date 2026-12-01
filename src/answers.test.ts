// yeah I didn't write any of this lol

import { describe, expect, test } from "bun:test";
import { dirname, join } from "node:path";
import * as E from "fp-ts/Either";
import { pipe } from "fp-ts/function";
import * as O from "fp-ts/Option";
import * as RA from "fp-ts/ReadonlyArray";
import * as RR from "fp-ts/ReadonlyRecord";
import * as S from "fp-ts/string";
import * as TE from "fp-ts/TaskEither";
import * as t from "io-ts";
import { failure } from "io-ts/PathReporter";

const Answer = t.union([t.number, t.string]);
const AnswerSet = t.partial({ part1: Answer, part2: Answer });
const Answers = t.partial({ test: AnswerSet, real: AnswerSet });
const DayModule = t.type({ solver: t.Function });

type Solver = (part2: boolean) => (input: string) => unknown;
type Day = {
  name: string;
  dir: string;
  answers: t.TypeOf<typeof Answers>;
  solver: Solver;
};

const kinds = RR.keys(Answers.props);
const parts = RR.keys(AnswerSet.props);
const cases = RA.comprehension([kinds, parts], (kind, part) => ({
  kind,
  part,
}));

const attempt = <A>(what: string, f: () => Promise<A>) =>
  TE.tryCatch(f, (e) => new Error(`${what}: ${String(e)}`));

const decode =
  <A>(what: string, codec: t.Decoder<unknown, A>) =>
  (u: unknown) =>
    pipe(
      codec.decode(u),
      E.mapLeft((es) => new Error(`${what}: ${failure(es).join("; ")}`)),
    );

const loadDay = (file: string): TE.TaskEither<Error, Day> => {
  const name = dirname(file);
  const dir = join(import.meta.dir, name);
  const answersPath = join(dir, "answers.json");
  const progPath = join(dir, "prog.ts");
  return pipe(
    TE.Do,
    TE.apS(
      "answers",
      pipe(
        attempt(answersPath, () => Bun.file(answersPath).json()),
        TE.flatMapEither(decode(answersPath, Answers)),
      ),
    ),
    TE.apS(
      "solver",
      pipe(
        attempt(progPath, () => import(progPath)),
        TE.flatMapEither(decode(progPath, DayModule)),
        TE.map(({ solver }) => solver as Solver),
      ),
    ),
    TE.map(({ answers, solver }) => ({ name, dir, answers, solver })),
  );
};

const registerDay = ({ name, dir, answers, solver }: Day) =>
  describe(name, () => {
    for (const { kind, part } of cases) {
      const title = `${kind} ${part}`;
      pipe(
        O.fromNullable(answers[kind]),
        O.flatMap((set) => O.fromNullable(set[part])),
        O.match(
          () => test.skip(title, () => {}),
          (expected) =>
            test(title, async () => {
              const input = await Bun.file(join(dir, `${kind}.input`)).text();
              expect(solver(part === "part2")(input)).toBe(expected);
            }),
        ),
      );
    }
  });

const answerFiles = pipe(
  Array.from(
    new Bun.Glob("day*/answers.json").scanSync({ cwd: import.meta.dir }),
  ),
  RA.sort(S.Ord),
);

pipe(
  await pipe(answerFiles, TE.traverseArray(loadDay))(),
  E.match(
    (error) =>
      test("load answers", () => {
        throw error;
      }),
    (days) => days.forEach(registerDay),
  ),
);
