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


def _prepare_matplotlib():
    try:
        import matplotlib

        matplotlib.use("Agg")
        import matplotlib.pyplot as plt

        plt.close("all")
        plt.show = lambda *args, **kwargs: None
        return plt
    except Exception:
        return None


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
