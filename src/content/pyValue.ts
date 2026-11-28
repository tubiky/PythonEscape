import type { MissionDef, PaperDef, PyValue, RoomDef } from './types';

/** JS 값을 Python 리터럴 문자열로 바꿉니다. */
export function toPython(value: PyValue): string {
  if (value === null) return 'None';
  if (typeof value === 'boolean') return value ? 'True' : 'False';
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) throw new Error(`Python으로 바꿀 수 없는 숫자: ${value}`);
    return String(value);
  }
  if (typeof value === 'string') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(toPython).join(', ')}]`;
  const entries = Object.entries(value).map(([k, v]) => `${JSON.stringify(k)}: ${toPython(v)}`);
  return `{${entries.join(', ')}}`;
}

/** 화면 표시용: 긴 리스트는 줄바꿈해서 보여줍니다. */
export function toPythonPretty(name: string, value: PyValue): string {
  const flat = `${name} = ${toPython(value)}`;
  if (flat.length <= 72) return flat;
  if (Array.isArray(value)) {
    const items = value.map(toPython);
    const lines: string[] = [];
    let line = '';
    for (const item of items) {
      const next = line ? `${line}, ${item}` : item;
      if (next.length > 60) {
        lines.push(`    ${line},`);
        line = item;
      } else {
        line = next;
      }
    }
    if (line) lines.push(`    ${line}`);
    return `${name} = [\n${lines.join('\n')}\n]`;
  }
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).map(([k, v]) => `    ${JSON.stringify(k)}: ${toPython(v)},`);
    return `${name} = {\n${entries.join('\n')}\n}`;
  }
  return flat;
}

export function describeValue(value: PyValue): string {
  if (Array.isArray(value)) return `리스트, ${value.length}개`;
  if (value === null) return 'None';
  if (typeof value === 'object') return `딕셔너리, ${Object.keys(value).length}개`;
  if (typeof value === 'string') return '문자열';
  if (typeof value === 'number') return Number.isInteger(value) ? '정수' : '실수';
  return '불';
}

/** 미션에 필요한 종이 변수들을 모아 setup 코드를 만듭니다. */
export function buildSetup(
  room: RoomDef,
  mission: MissionDef,
  overrides: Record<string, PyValue> = {},
): string {
  const lines: string[] = [];
  for (const paperId of mission.papers) {
    const paper = room.papers.find((p) => p.id === paperId);
    if (!paper?.variables) continue;
    for (const [name, value] of Object.entries(paper.variables)) {
      const v = name in overrides ? overrides[name] : value;
      lines.push(`${name} = ${toPython(v)}`);
    }
  }
  return lines.join('\n');
}

export function paperVariables(paper: PaperDef): [string, PyValue][] {
  return Object.entries(paper.variables ?? {});
}
