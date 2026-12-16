const STORAGE_KEY = 'python-escape-tutorial:p1';

export interface TutorialProgress {
  /** 푼 연습 id */
  solved: string[];
  /** 연습별로 작성하던 코드 */
  code: Record<string, string>;
}

export function loadTutorialProgress(): TutorialProgress {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<TutorialProgress>;
    return { solved: Array.isArray(raw.solved) ? raw.solved : [], code: raw.code ?? {} };
  } catch {
    return { solved: [], code: {} };
  }
}

export function saveTutorialProgress(progress: TutorialProgress): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
  } catch {
    // 저장이 막힌 브라우저에서도 학습은 계속할 수 있습니다
  }
}
