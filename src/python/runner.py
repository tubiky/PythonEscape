import ast
import base64
import builtins
import io
import json
import os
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
            "text": (e.text or "").rstrip("\n"),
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
