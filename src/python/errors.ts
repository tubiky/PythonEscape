import type { PyError } from './protocol';

export interface ExplainedError {
  title: string;
  detail: string;
  line: number | null;
  original: string;
}

/** Python 오류를 처음 배우는 학생용 한국어 설명으로 바꿉니다. */
export function explainError(error: PyError): ExplainedError {
  const { type, message } = error;
  const original = `${type}: ${message}`;
  const line = error.line;
  const explain = (title: string, detail: string): ExplainedError => ({ title, detail, line, original });

  if (type === 'Timeout') {
    return explain(
      '시간 초과 — 무한 반복일 수 있어요',
      '`while` 조건이 언젠가 거짓이 되는지, 반복문 안에서 변수 값이 바뀌는지 확인하세요.',
    );
  }
  if (type === 'OutputLimitError') {
    return explain('출력이 너무 많아요', '`print()`가 반복문 안에서 끝없이 실행되고 있지 않은지 확인하세요.');
  }
  if (type === 'IndentationError' || type === 'TabError') {
    if (/expected an indented block/.test(message)) {
      return explain('들여쓰기가 필요해요', '`:`로 끝나는 줄(if, for, while, def) 다음 줄은 스페이스 4칸 들여써야 해요.');
    }
    if (/unexpected indent/.test(message)) {
      return explain('필요 없는 들여쓰기', '이 줄 앞에 불필요한 공백이 있어요. 위 줄과 들여쓰기를 맞추세요.');
    }
    return explain('들여쓰기 오류', '같은 블록에 있는 줄들은 들여쓰기 칸 수가 같아야 해요.');
  }
  if (type === 'SyntaxError') {
    if (/was never closed|unexpected EOF/.test(message)) {
      return explain('괄호를 닫지 않았어요', '여는 괄호 `(`, `[`, `{` 와 닫는 괄호의 짝이 맞는지 확인하세요.');
    }
    if (/unterminated string|EOL while scanning/.test(message)) {
      return explain('따옴표를 닫지 않았어요', '문자열은 `"글자"`처럼 따옴표로 열고 닫아야 해요.');
    }
    if (/expected ':'/.test(message)) {
      return explain('콜론(:)이 빠졌어요', '`if`, `elif`, `else`, `for`, `while`, `def` 줄 끝에는 `:`이 필요해요.');
    }
    if (/forgot a comma/.test(message)) {
      return explain('쉼표가 빠진 것 같아요', '값을 여러 개 나열할 때는 쉼표(,)로 구분해요.');
    }
    if (/'=' |cannot assign|Maybe you meant '=='/.test(message)) {
      return explain('= 와 == 를 확인하세요', '같은지 비교할 때는 `==`, 값을 저장할 때는 `=` 를 써요.');
    }
    if (/unmatched/.test(message)) {
      return explain('괄호 짝이 맞지 않아요', '닫는 괄호가 여는 괄호보다 많아요.');
    }
    if (/invalid character/.test(message)) {
      return explain('사용할 수 없는 글자가 있어요', '한글 따옴표(“ ”)나 전각 기호 대신 키보드의 " 와 ( ) 를 쓰세요.');
    }
    return explain('문법 오류', 'Python이 이 줄을 이해하지 못했어요. 철자, 괄호, 따옴표, 콜론을 확인하세요.');
  }
  if (type === 'NameError') {
    const name = /name '(.+?)' is not defined/.exec(message)?.[1];
    return explain(
      name ? `'${name}'이라는 이름이 없어요` : '없는 이름을 사용했어요',
      '오타가 있는지, 문자열에 따옴표를 빠뜨리지 않았는지, 변수를 먼저 만들었는지 확인하세요. 종이의 변수라면 먼저 방에서 수집해야 해요.',
    );
  }
  if (type === 'TypeError') {
    if (/can only concatenate str|must be str, not int|unsupported operand type.*'str'.*'int'|'int'.*'str'/.test(message)) {
      return explain('문자열과 숫자를 섞었어요', '문자열과 숫자는 `+`로 바로 합칠 수 없어요. `str(숫자)` 또는 `int(문자열)`로 바꾸거나 `print(a, b)`처럼 쉼표를 쓰세요.');
    }
    if (/not callable/.test(message)) {
      return explain('함수가 아닌 것을 호출했어요', '변수 이름 뒤에 괄호 `()`를 붙였거나, 함수 이름과 같은 변수를 만들었는지 확인하세요.');
    }
    if (/not subscriptable/.test(message)) {
      return explain('대괄호를 쓸 수 없는 값이에요', '`[ ]` 인덱싱은 문자열, 리스트, 딕셔너리에서만 쓸 수 있어요.');
    }
    if (/not iterable/.test(message)) {
      return explain('반복할 수 없는 값이에요', '`for x in 값:` 의 값은 리스트, 문자열, `range()` 등이어야 해요. 숫자만큼 반복하려면 `range(숫자)`.');
    }
    if (/missing \d+ required positional argument|takes \d+ positional argument/.test(message)) {
      return explain('함수에 넘기는 값의 개수가 달라요', '함수를 정의할 때의 매개변수 개수와 호출할 때 넣는 값의 개수를 맞추세요.');
    }
    return explain('자료형 오류', '이 연산에 사용할 수 없는 종류의 값이 쓰였어요.');
  }
  if (type === 'ValueError') {
    if (/truth value of a (Series|DataFrame) is ambiguous/.test(message)) {
      return explain(
        'pandas 조건에는 and / or를 쓸 수 없어요',
        '여러 조건은 `(조건1) & (조건2)`, `(조건1) | (조건2)`처럼 각 조건을 괄호로 감싸고 `&`, `|`로 묶으세요. `if 시리즈:`처럼 Series를 바로 조건에 넣어도 이 오류가 나요.',
      );
    }
    if (/cannot convert float NaN to integer|Cannot convert non-finite values/.test(message)) {
      return explain('빈 값(NaN)은 정수로 바꿀 수 없어요', '`fillna()`로 빈칸을 먼저 채운 뒤 `int()`나 `astype(int)`를 쓰세요.');
    }
    if (/Length of values|Length mismatch|must be the same length|shape mismatch/.test(message)) {
      return explain('데이터 길이가 맞지 않아요', 'x와 y, 또는 열에 넣는 값의 개수가 같은지 확인하세요.');
    }
    if (/could not convert string to float/.test(message)) {
      return explain('숫자로 바꿀 수 없는 글자예요', '`astype(float)`나 `float()`에 숫자가 아닌 글자가 들어갔어요. 문자열을 `split()`으로 제대로 나눴는지 확인하세요.');
    }
    if (/invalid literal for int/.test(message)) {
      return explain('숫자로 바꿀 수 없는 글자예요', '`int()` 안의 문자열에 숫자가 아닌 글자(예: "-", 영문)가 섞여 있어요. 슬라이싱 범위를 확인하세요.');
    }
    return explain('값 오류', '함수에 알맞지 않은 값이 들어갔어요.');
  }
  if (type === 'IndexError') {
    return explain('인덱스 범위를 벗어났어요', '인덱스는 0부터 (길이 - 1)까지예요. `len()`으로 길이를 확인하세요.');
  }
  if (type === 'KeyError') {
    return explain(
      `${message} 이(가) 없어요`,
      '딕셔너리라면 키 이름을, DataFrame이라면 열 이름의 철자를 확인하세요. 열 이름 목록은 `print(df.columns)`로 볼 수 있어요.',
    );
  }
  if (type === 'MergeError') {
    return explain('표를 합칠 수 없어요', '`merge(…, on="열 이름")`의 열이 두 표에 모두 있는지 확인하세요.');
  }
  if (type === 'ZeroDivisionError') {
    return explain('0으로 나눌 수 없어요', '나누는 값이 0이 되지 않는지 확인하세요.');
  }
  if (type === 'AttributeError') {
    if (/'(Series|DataFrame)' object has no attribute '(\w+)'/.test(message)) {
      const name = /has no attribute '(\w+)'/.exec(message)?.[1];
      return explain(
        `pandas에 '${name}' 기능이 없어요`,
        '메서드 이름 철자를 확인하세요. 열 이름이라면 `df.열이름` 대신 `df["열이름"]`으로 쓰는 것이 안전해요. 문자열 메서드는 `.str.strip()`처럼 `.str`을 거쳐야 해요.',
      );
    }
    if (/Can only use \.str accessor|Can only use \.dt accessor/.test(message)) {
      return explain('.str / .dt를 쓸 수 없는 열이에요', '`.str`은 문자열 열, `.dt`는 날짜 열에서만 써요. 날짜는 `pd.to_datetime()`으로 먼저 바꾸세요.');
    }
    return explain('없는 기능(메서드)을 사용했어요', '점(.) 뒤의 이름이 맞는지, 그 자료형에서 쓸 수 있는 메서드인지 확인하세요.');
  }
  if (type === 'ModuleNotFoundError') {
    return explain('모듈을 찾을 수 없어요', '`import` 뒤의 이름 철자를 확인하세요.');
  }
  if (type === 'RuntimeError') {
    return explain('실행 오류', message);
  }
  if (type === 'RecursionError') {
    return explain('함수가 자기 자신을 끝없이 불러요', '함수 안에서 같은 함수를 부르고 있지 않은지 확인하세요.');
  }
  return explain(`${type} 오류`, message || '코드를 실행하는 중 문제가 생겼어요.');
}
