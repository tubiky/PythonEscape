var e=`import ast
import base64
import builtins
import io
import json
import os
import re
import sys
import traceback

os.environ.setdefault("MPLBACKEND", "Agg")

MAX_OUTPUT = 20000
USER_FILE = "<내 코드>"


class OutputLimitError(Exception):
    pass


class LimitedOutput(io.StringIO):
    def write(self, s):
        if self.tell() + len(s) > MAX_OUTPUT:
            super().write(s[: max(0, MAX_OUTPUT - self.tell())])
            raise OutputLimitError("출력이 너무 많아요")
        return super().write(s)


def _no_input(*args, **kwargs):
    raise RuntimeError("이 게임에서는 input()을 쓸 수 없어요. 수집한 종이의 변수를 사용하세요.")


def _analyze(tree):
    nodes, calls, defs = set(), set(), set()
    for node in ast.walk(tree):
        nodes.add(type(node).__name__)
        if isinstance(node, ast.Call):
            func = node.func
            if isinstance(func, ast.Name):
                calls.add(func.id)
            elif isinstance(func, ast.Attribute):
                calls.add(func.attr)
        if isinstance(node, (ast.FunctionDef, ast.AsyncFunctionDef)):
            defs.add(node.name)
    return sorted(nodes), sorted(calls), sorted(defs)


_FONT = {"path": None, "name": None}


def __escape_set_font(path):
    """한글 글꼴을 matplotlib에 등록합니다 (워커 시작 시 한 번)."""
    _FONT["path"] = path


def _apply_font(matplotlib):
    if not _FONT["path"]:
        return
    from matplotlib import font_manager

    if _FONT["name"] is None:
        font_manager.fontManager.addfont(_FONT["path"])
        _FONT["name"] = font_manager.FontProperties(fname=_FONT["path"]).get_name()
    matplotlib.rcParams["font.family"] = [_FONT["name"], "DejaVu Sans"]
    matplotlib.rcParams["axes.unicode_minus"] = False


def _prepare_matplotlib():
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        plt.close("all")
        # 이전 실행에서 바꾼 스타일이 남지 않도록 초기화
        import warnings

        with warnings.catch_warnings():
            warnings.simplefilter("ignore")
            matplotlib.rcdefaults()
        matplotlib.use("Agg")
        _apply_font(matplotlib)
        plt.show = lambda *args, **kwargs: None
        return plt
    except Exception:
        return None


def _r(v):
    try:
        f = float(v)
    except Exception:
        return str(v)
    if f != f:
        return "nan"
    f = round(f, 1)
    if f == int(f):
        return str(int(f))
    return str(f)


def _chart_summary():
    """채점용: 그래프의 구조와 데이터를 글자로 요약합니다. (색, 굵기 같은 꾸밈은 보지 않음)"""
    import matplotlib.pyplot as plt

    figs = [plt.figure(n) for n in plt.get_fignums()]
    figs = [f for f in figs if any(ax.has_data() for ax in f.axes)]
    print("=== 그래프 검사 ===")
    print(f"그래프가 있는 그림: {len(figs)}개")
    if not figs:
        return
    fig = figs[-1]
    fig.canvas.draw()
    axes = [ax for ax in fig.axes if ax.has_data()]
    print(f"그래프 칸(axes): {len(axes)}개")
    for i, ax in enumerate(axes, 1):
        print(f"[{i}번 칸] 제목 {'있음' if ax.get_title().strip() else '없음'}"
              f" · x축 이름 {'있음' if ax.get_xlabel().strip() else '없음'}"
              f" · y축 이름 {'있음' if ax.get_ylabel().strip() else '없음'}")
        lines = []
        for line in ax.get_lines():
            label = line.get_label()
            if label.startswith("_"):
                label = "(이름 없음)"
            ys = [_r(y) for y in line.get_ydata()]
            lines.append((label, ys))
        for label, ys in sorted(lines):
            print(f"  선 '{label}': 점 {len(ys)}개 y = {' '.join(ys)}")
        bars = [p for p in ax.patches if type(p).__name__ == "Rectangle"]
        if bars:
            vertical = all(abs(b.get_y()) < 1e-9 for b in bars) and not all(abs(b.get_x()) < 1e-9 for b in bars)
            if vertical:
                ticks = {round(t, 3): lab.get_text() for t, lab in zip(ax.get_xticks(), ax.get_xticklabels())}
                items = sorted(bars, key=lambda b: b.get_x())
                pos = lambda b: b.get_x() + b.get_width() / 2
                val = lambda b: b.get_height()
                kind = "세로 막대"
            else:
                ticks = {round(t, 3): lab.get_text() for t, lab in zip(ax.get_yticks(), ax.get_yticklabels())}
                items = sorted(bars, key=lambda b: b.get_y())
                pos = lambda b: b.get_y() + b.get_height() / 2
                val = lambda b: b.get_width()
                kind = "가로 막대(아래→위)"
            parts = []
            for b in items:
                name = ticks.get(round(pos(b), 3), "?")
                parts.append(f"{name}={_r(val(b))}")
            print(f"  {kind} {len(items)}개: {', '.join(parts)}")
        for coll in ax.collections:
            offsets = coll.get_offsets()
            if len(offsets) == 0:
                continue
            pts = sorted((_r(x), _r(y)) for x, y in offsets)
            print(f"  점(scatter) {len(pts)}개")
            # 점 좌표는 소수 첫째 자리까지 비교
            print("  좌표: " + " ".join(f"({x},{y})" for x, y in pts))
        legend = ax.get_legend()
        if legend:
            print("  범례: " + ", ".join(sorted(t.get_text() for t in legend.get_texts())))
        else:
            print("  범례: 없음")


def _collect_figures():
    plt = sys.modules.get("matplotlib.pyplot")
    if plt is None:
        return []
    images = []
    for num in plt.get_fignums()[:4]:
        fig = plt.figure(num)
        buf = io.BytesIO()
        fig.savefig(buf, format="png", dpi=96, bbox_inches="tight")
        images.append(base64.b64encode(buf.getvalue()).decode("ascii"))
    plt.close("all")
    return images


def __escape_run(setup, code, harness, uses_matplotlib):
    result = {
        "ok": True,
        "stdout": "",
        "error": None,
        "nodes": [],
        "calls": [],
        "defs": [],
        "figures": [],
    }
    try:
        tree = ast.parse(code, filename=USER_FILE)
    except SyntaxError as e:
        result["ok"] = False
        result["error"] = {
            "type": type(e).__name__,
            "message": e.msg,
            "line": e.lineno,
            "text": (e.text or "").rstrip("\\n"),
            "stage": "code",
        }
        return json.dumps(result, ensure_ascii=False)

    result["nodes"], result["calls"], result["defs"] = _analyze(tree)

    safe_builtins = dict(vars(builtins))
    safe_builtins["input"] = _no_input
    namespace = {"__name__": "__main__", "__builtins__": safe_builtins}
    if harness:
        namespace["__chart_summary"] = _chart_summary

    if uses_matplotlib:
        _prepare_matplotlib()

    out = LimitedOutput()
    stage = "setup"
    old_stdout = sys.stdout
    try:
        _LAST_RUN.update(setup=setup, ns=namespace)
        exec(setup, namespace)
        sys.stdout = out
        stage = "code"
        exec(compile(tree, USER_FILE, "exec"), namespace)
        if harness:
            stage = "harness"
            exec(harness, namespace)
    except BaseException as e:  # SystemExit 포함
        line = None
        for frame in traceback.extract_tb(e.__traceback__):
            if frame.filename == USER_FILE:
                line = frame.lineno
        result["ok"] = False
        result["error"] = {
            "type": type(e).__name__,
            "message": str(e),
            "line": line,
            "text": None,
            "stage": stage,
        }
    finally:
        sys.stdout = old_stdout

    result["stdout"] = out.getvalue()
    try:
        result["figures"] = _collect_figures()
    except Exception:
        result["figures"] = []
    return json.dumps(result, ensure_ascii=False)


# ───────────── 자동완성 (심화 코스) ─────────────

# 마지막 실행의 변수들. 같은 미션(같은 setup)일 때만 자동완성에 씁니다.
_LAST_RUN = {"setup": None, "ns": {}}


def _run_ns(setup):
    return _LAST_RUN["ns"] if _LAST_RUN["setup"] == setup else {}
_COMPLETE_SETUP = {"code": None, "ns": {}}
_KIND = {
    "function": "function",
    "class": "class",
    "module": "namespace",
    "keyword": "keyword",
    "property": "property",
    "param": "variable",
    "instance": "variable",
    "statement": "variable",
}
_MAX_ITEMS = 400


def __escape_complete_warmup():
    """jedi를 미리 불러오고 pandas를 한 번 분석해 두어 첫 자동완성을 빠르게 합니다."""
    import jedi

    code = "import pandas as pd\\npd.DataFrame()."
    try:
        jedi.Interpreter(code, [{}]).complete(2, len(code.split("\\n")[1]))
    except Exception:
        pass


def _setup_ns(setup):
    if _COMPLETE_SETUP["code"] != setup:
        ns = {}
        try:
            exec(setup, ns)
        except Exception:
            ns = {}
        ns.pop("__builtins__", None)
        _COMPLETE_SETUP.update(code=setup, ns=ns)
    return _COMPLETE_SETUP["ns"]


def _csv_headers(setup_ns, code):
    """코드에서 쓰는 CSV 문자열 변수의 머리글(열 이름)"""
    names = []
    for var, value in setup_ns.items():
        if isinstance(value, str) and "\\n" in value and "," in value and re.search(r"\\b%s\\b" % re.escape(var), code):
            for col in value.split("\\n", 1)[0].split(","):
                col = col.strip()
                if col and col not in names:
                    names.append(col)
    return names


def _key_items(before, setup, setup_ns, code):
    """df[" 처럼 대괄호 안 따옴표 뒤라면 열 이름(또는 딕셔너리 키)을 줍니다."""
    m = re.search(r"([A-Za-z_]\\w*)\\[\\s*([\\"'])([^\\"']*)$", before)
    if not m:
        return None
    name = m.group(1)
    obj = _run_ns(setup).get(name, setup_ns.get(name))
    if obj is None:
        keys, detail = _csv_headers(setup_ns, code), "열"
    elif isinstance(obj, dict):
        keys, detail = [k for k in obj if isinstance(k, str)], "키"
    elif not isinstance(obj, type) and hasattr(obj, "columns"):
        keys, detail = [str(c) for c in list(obj.columns)], "열"
    else:
        return None
    if not keys:
        return None
    return [{"label": k, "type": "text", "detail": detail} for k in keys[:_MAX_ITEMS]]


def _runtime_attrs(before, prefix, ns):
    """jedi가 모르는 값(예: plt.subplots()의 ax)은 마지막 실행 결과에서 찾아봅니다."""
    import inspect

    m = re.search(r"([A-Za-z_][\\w.]*)\\.(\\w*)$", before)
    if not m:
        return []
    parts = m.group(1).split(".")
    if parts[0] not in ns:
        return []
    obj = ns[parts[0]]
    try:
        for part in parts[1:]:
            obj = getattr(obj, part)  # df.tmax 처럼 열 이름으로 꺼내는 경우도 있어 getattr
    except Exception:
        return []
    items = []
    lower = prefix.lower()
    for name in sorted(dir(obj), key=lambda n: (n.startswith("_"), n.lower())):
        if name.startswith("_") and not prefix.startswith("_"):
            continue
        if not name.lower().startswith(lower):
            continue
        try:
            value = inspect.getattr_static(obj, name)
        except Exception:
            continue
        kind = "property" if isinstance(value, property) or not callable(value) else "method"
        items.append({"label": name, "type": kind})
        if len(items) >= _MAX_ITEMS:
            break
    return items


def __escape_complete(setup, code, line, column):
    lines = code.split("\\n")
    if not (1 <= line <= len(lines)):
        return json.dumps({"items": []})
    column = min(column, len(lines[line - 1]))
    before = lines[line - 1][:column]
    setup_ns = _setup_ns(setup)

    keys = _key_items(before, setup, setup_ns, code)
    if keys is not None:
        return json.dumps({"items": keys}, ensure_ascii=False)

    prefix = re.search(r"\\w*$", before).group(0)
    items = []
    try:
        import jedi

        completions = jedi.Interpreter(code, [setup_ns]).complete(line, column)
    except Exception:
        completions = []
    for c in completions:
        if c.type == "path":
            continue
        name = c.name
        if name.startswith("_") and not prefix.startswith("_"):
            continue
        items.append({"label": name, "type": _KIND.get(c.type, "variable")})
        if len(items) >= _MAX_ITEMS:
            break
    if not items and "." in before:
        items = _runtime_attrs(before, prefix, _run_ns(setup))
    # 목록을 자른 경우, 글자를 더 치면 다시 물어보도록 알려 줍니다.
    return json.dumps({"items": items, "truncated": len(items) >= _MAX_ITEMS}, ensure_ascii=False)
`;const t=`https://cdn.jsdelivr.net/pyodide/v314.0.8/full/`,n=`/home/pyodide/fonts/NanumGothic.ttf`;function r(e){self.postMessage(e)}let i;const a=new Promise(e=>i=e),o=(async()=>{let i=await a,o=await(await import(`${t}pyodide.mjs`)).loadPyodide({indexURL:t});if(o.runPython(e),i.packages.length&&(r({type:`progress`,message:`${i.packages.join(`, `)} 불러오는 중…`}),await o.loadPackage(i.packages)),i.fontUrl)try{let e=await fetch(i.fontUrl);if(!e.ok)throw Error(String(e.status));o.FS.mkdirTree(`/home/pyodide/fonts`),o.FS.writeFile(n,new Uint8Array(await e.arrayBuffer())),o.runPython(`__escape_set_font(${JSON.stringify(n)})`)}catch{}return o})();o.then(()=>r({type:`ready`}),e=>r({type:`load-error`,message:String(e)}));let s=null;Promise.all([o,a]).then(async([e,t])=>{if(t.completion)try{await e.loadPackage([`jedi`]);let t=e.globals.get(`__escape_complete_warmup`);t(),t.destroy(),s=e.globals.get(`__escape_complete`)}catch{s=null}},()=>void 0);function c(e){let t=null;if(s)try{t=JSON.parse(s(e.setup,e.code,e.line,e.column))}catch{t={items:[],truncated:!1}}r({type:`completions`,id:e.id,result:t})}self.onmessage=async e=>{let t=e.data;if(t.type===`init`){i(t);return}if(t.type===`complete`){c(t);return}let n=t;try{let e=await o,t=`${n.setup}\n${n.code}\n${n.harness}`,i=/\b(matplotlib|plt)\b/.test(t)||/\.plot\(/.test(t);await e.loadPackagesFromImports(t);let a=e.globals.get(`__escape_run`),s=a(n.setup,n.code,n.harness,i);a.destroy(),r({type:`result`,id:n.id,result:JSON.parse(s)})}catch(e){r({type:`result`,id:n.id,result:{ok:!1,stdout:``,nodes:[],calls:[],defs:[],figures:[],error:{type:`InternalError`,message:String(e),line:null,text:null,stage:`code`}}})}};