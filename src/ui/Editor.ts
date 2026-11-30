import { basicSetup } from 'codemirror';
import { autocompletion, type CompletionContext, type CompletionResult } from '@codemirror/autocomplete';
import { indentWithTab } from '@codemirror/commands';
import { globalCompletion, localCompletionSource, python } from '@codemirror/lang-python';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view';
import { StateEffect, StateField } from '@codemirror/state';
import { tags as t } from '@lezer/highlight';
import type { CompletionList } from '../python/protocol';

const highlight = HighlightStyle.define([
  { tag: t.keyword, color: '#ff9e64', fontWeight: '600' },
  { tag: [t.string, t.special(t.string)], color: '#a8e08a' },
  { tag: t.number, color: '#f7c76a' },
  { tag: t.comment, color: '#8d9a8f', fontStyle: 'italic' },
  { tag: [t.function(t.variableName), t.function(t.propertyName)], color: '#7dc8ff' },
  { tag: t.definition(t.variableName), color: '#e8e4da' },
  { tag: [t.bool, t.null], color: '#f08da0' },
  { tag: t.operator, color: '#d9c8a6' },
]);

const theme = EditorView.theme(
  {
    '&': { backgroundColor: '#1d2321', color: '#e8e4da', height: '100%', fontSize: '15px' },
    '.cm-content': { fontFamily: 'var(--mono)', caretColor: '#ffd27a', padding: '10px 0' },
    '.cm-gutters': { backgroundColor: '#171c1a', color: '#5f6d66', border: 'none' },
    '.cm-activeLine': { backgroundColor: 'rgba(255,255,255,0.04)' },
    '.cm-activeLineGutter': { backgroundColor: 'rgba(255,255,255,0.06)', color: '#c8d0cb' },
    '&.cm-focused .cm-cursor': { borderLeftColor: '#ffd27a', borderLeftWidth: '2px' },
    '&.cm-focused .cm-selectionBackground, ::selection': { backgroundColor: 'rgba(255,210,122,0.25)' },
    '.cm-selectionBackground': { backgroundColor: 'rgba(255,210,122,0.18)' },
    '.cm-error-line': { backgroundColor: 'rgba(230,80,70,0.22)' },
    '.cm-scroller': { lineHeight: '1.6' },
    '.cm-tooltip.cm-tooltip-autocomplete': {
      backgroundColor: '#232a27',
      border: '1px solid #3a4440',
      borderRadius: '6px',
      boxShadow: '0 6px 18px rgba(0,0,0,0.35)',
    },
    '.cm-tooltip-autocomplete > ul': { fontFamily: 'var(--mono)', maxHeight: '14em' },
    '.cm-tooltip-autocomplete > ul > li': { padding: '2px 10px 2px 4px', color: '#e8e4da' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected]': { backgroundColor: '#ffd27a', color: '#1d2321' },
    '.cm-completionDetail': { fontStyle: 'normal', color: '#8d9a8f', marginLeft: '0.75em' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected] .cm-completionDetail': { color: '#4a4030' },
    '.cm-completionMatchedText': { textDecoration: 'none', fontWeight: '700', color: '#ffd27a' },
    '.cm-tooltip-autocomplete > ul > li[aria-selected] .cm-completionMatchedText': { color: '#1d2321' },
  },
  { dark: true },
);

const setErrorLine = StateEffect.define<number | null>();
const errorLineField = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(value, tr) {
    for (const effect of tr.effects) {
      if (effect.is(setErrorLine)) {
        if (effect.value === null || effect.value < 1 || effect.value > tr.state.doc.lines) return Decoration.none;
        const line = tr.state.doc.line(effect.value);
        return Decoration.set([Decoration.line({ class: 'cm-error-line' }).range(line.from)]);
      }
    }
    return tr.docChanged ? Decoration.none : value.map(tr.changes);
  },
  provide: (field) => EditorView.decorations.from(field),
});

/** 코드 전체와 커서 위치(줄은 1부터, 칸은 0부터)를 받아 후보를 돌려줍니다. null이면 기본 자동완성을 씁니다. */
export type Completer = (code: string, line: number, column: number) => Promise<CompletionList | null>;

const WORD = /[\p{L}\p{N}_]*$/u;
const WORD_ONLY = /^[\p{L}\p{N}_]*$/u;

/** 기본(키워드·내장 함수·내 코드의 이름) 자동완성 */
async function basicCompletion(context: CompletionContext): Promise<CompletionResult | null> {
  const [a, b] = await Promise.all([globalCompletion(context), localCompletionSource(context)]);
  if (!a || !b) return a ?? b;
  const seen = new Set(a.options.map((o) => o.label));
  return { ...a, options: [...a.options, ...b.options.filter((o) => !seen.has(o.label))] };
}

/** Jedi 자동완성: 단어를 치거나, 점(.) 뒤, df[" 처럼 대괄호 따옴표 뒤에서 뜹니다. */
function jediSource(completer: Completer) {
  return async (context: CompletionContext): Promise<CompletionResult | null> => {
    const line = context.state.doc.lineAt(context.pos);
    const before = line.text.slice(0, context.pos - line.from);
    const word = before.match(WORD)![0];
    const head = before.slice(0, before.length - word.length);
    const trigger = /[A-Za-z_)\]]\.$/.test(head) || /\[\s*["']$/.test(head);
    if (!context.explicit && !word && !trigger) return null;
    if (/^\s*#/.test(before) || /\d\.$/.test(head)) return null;
    const result = await completer(context.state.doc.toString(), line.number, before.length);
    if (context.aborted) return null;
    if (result === null) return basicCompletion(context);
    if (!result.items.length) return null;
    return {
      from: context.pos - word.length,
      options: result.items.map((item, i) => ({
        label: item.label,
        type: item.type,
        detail: item.detail,
        // Jedi가 준 순서(이름순, 밑줄 이름은 뒤)를 유지
        boost: -Math.min(i, 99),
      })),
      // 잘린 목록이면 글자를 칠 때마다 다시 묻고, 아니면 받은 목록 안에서 거릅니다.
      validFor: result.truncated ? undefined : WORD_ONLY,
    };
  };
}

export class CodeEditor {
  readonly view: EditorView;
  private readonly readOnly = new Compartment();

  constructor(
    parent: HTMLElement,
    onChange: (code: string) => void,
    onRun: () => void,
    onSubmit: () => void,
    completer?: Completer,
  ) {
    const extensions: Extension[] = [
      basicSetup,
      python(),
      completer ? autocompletion({ override: [jediSource(completer)], icons: true }) : [],
      indentUnit.of('    '),
      EditorState.tabSize.of(4),
      keymap.of([
        { key: 'Mod-Enter', run: () => { onRun(); return true; } },
        { key: 'Shift-Enter', run: () => { onSubmit(); return true; } },
        indentWithTab,
      ]),
      syntaxHighlighting(highlight),
      theme,
      errorLineField,
      this.readOnly.of(EditorState.readOnly.of(false)),
      EditorView.updateListener.of((update) => {
        if (update.docChanged) onChange(update.state.doc.toString());
      }),
      EditorView.contentAttributes.of({ 'aria-label': 'Python 코드 편집기', spellcheck: 'false', autocapitalize: 'off' }),
    ];
    this.view = new EditorView({ parent, state: EditorState.create({ doc: '', extensions }) });
  }

  get code(): string {
    return this.view.state.doc.toString();
  }

  setCode(code: string): void {
    this.view.dispatch({
      changes: { from: 0, to: this.view.state.doc.length, insert: code },
      effects: setErrorLine.of(null),
    });
  }

  markErrorLine(line: number | null): void {
    this.view.dispatch({ effects: setErrorLine.of(line) });
    if (line && line <= this.view.state.doc.lines) {
      const pos = this.view.state.doc.line(line).from;
      this.view.dispatch({ effects: EditorView.scrollIntoView(pos, { y: 'center' }) });
    }
  }

  setReadOnly(readOnly: boolean): void {
    this.view.dispatch({ effects: this.readOnly.reconfigure(EditorState.readOnly.of(readOnly)) });
  }

  focus(): void {
    this.view.focus();
  }
}
