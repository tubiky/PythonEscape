import { buildSetup } from '../content/pyValue';
import type { MissionDef, Requirement, RoomDef } from '../content/types';
import type { PythonRunner } from './PythonRunner';
import type { RunResult } from './protocol';

export type CheckOutcome =
  | { status: 'pass'; result: RunResult }
  | { status: 'error'; result: RunResult }
  | { status: 'requirement'; result: RunResult; message: string }
  | { status: 'mismatch'; result: RunResult; lineNumber: number; got: string; expectedLines: number; gotLines: number }
  | { status: 'hidden'; result: RunResult; variant: number; errored: boolean }
  | { status: 'internal'; message: string };

export function normalizeOutput(text: string): string[] {
  const lines = text.replace(/\r\n/g, '\n').split('\n').map((line) => line.replace(/\s+$/, ''));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines;
}

export function checkRequirements(result: RunResult, requires: Requirement[] = []): string | null {
  for (const req of requires) {
    if (req.kind === 'node' && !req.nodes.some((n) => result.nodes.includes(n))) return req.message;
    if (req.kind === 'call' && !req.names.some((n) => result.calls.includes(n))) return req.message;
    if (req.kind === 'def' && !result.defs.includes(req.name)) return req.message;
  }
  return null;
}

/** 학생 코드와 정답 코드를 같은 데이터로 실행해 출력을 비교합니다. */
export async function checkMission(
  runner: PythonRunner,
  room: RoomDef,
  mission: MissionDef,
  code: string,
): Promise<CheckOutcome> {
  const harness = mission.harness ?? '';
  const setup = buildSetup(room, mission);
  const student = await runner.run(setup, code, harness);
  if (!student.ok) return { status: 'error', result: student };

  const missing = checkRequirements(student, mission.requires);
  if (missing) return { status: 'requirement', result: student, message: missing };

  const reference = await runner.run(setup, mission.solution, harness);
  if (!reference.ok) return { status: 'internal', message: `정답 코드 오류: ${reference.error?.message}` };

  const got = normalizeOutput(student.stdout);
  const expected = normalizeOutput(reference.stdout);
  const length = Math.max(got.length, expected.length);
  for (let i = 0; i < length; i += 1) {
    if (got[i] !== expected[i]) {
      return {
        status: 'mismatch',
        result: student,
        lineNumber: i + 1,
        got: got[i] ?? '(출력 없음)',
        expectedLines: expected.length,
        gotLines: got.length,
      };
    }
  }

  const variants = mission.hiddenVariants ?? [];
  for (let v = 0; v < variants.length; v += 1) {
    const hiddenSetup = buildSetup(room, mission, variants[v]);
    const hiddenStudent = await runner.run(hiddenSetup, code, harness);
    if (!hiddenStudent.ok) return { status: 'hidden', result: student, variant: v + 1, errored: true };
    const hiddenReference = await runner.run(hiddenSetup, mission.solution, harness);
    if (!hiddenReference.ok) return { status: 'internal', message: `정답 코드 오류(숨은 데이터 ${v + 1})` };
    if (normalizeOutput(hiddenStudent.stdout).join('\n') !== normalizeOutput(hiddenReference.stdout).join('\n')) {
      return { status: 'hidden', result: student, variant: v + 1, errored: false };
    }
  }

  return { status: 'pass', result: student };
}
