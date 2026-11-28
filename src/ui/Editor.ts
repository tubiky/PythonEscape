import { basicSetup } from 'codemirror';
import { indentWithTab } from '@codemirror/commands';
import { python } from '@codemirror/lang-python';
import { HighlightStyle, indentUnit, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import { Decoration, EditorView, keymap, type DecorationSet } from '@codemirror/view';
import { StateEffect, StateField } from '@codemirror/state';
import { tags as t } from '@lezer/highlight';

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

export class CodeEditor {
  readonly view: EditorView;
  private readonly readOnly = new Compartment();

  constructor(
    parent: HTMLElement,
    onChange: (code: string) => void,
    onRun: () => void,
    onSubmit: () => void,
  ) {
    const extensions: Extension[] = [
      basicSetup,
      python(),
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
