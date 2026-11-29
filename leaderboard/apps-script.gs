/**
 * 파이썬 방탈출 리더보드 — 구글 시트용 Apps Script
 *
 * 설치 (README의 「리더보드 설정」 참고)
 *  1. 새 구글 시트 → 확장 프로그램 → Apps Script
 *  2. 이 파일 내용을 통째로 붙여 넣고 저장
 *  3. 배포 → 새 배포 → 유형: 웹 앱
 *     - 다음 사용자로 실행: 나
 *     - 액세스 권한이 있는 사용자: 모든 사용자
 *  4. 나온 웹 앱 URL(https://script.google.com/macros/s/…/exec)을 게임에 넣습니다.
 *
 * 시트의 'records' 탭에 해결 기록이 한 줄씩 쌓입니다.
 * 부적절한 닉네임이나 잘못된 기록은 그 줄을 지우면 리더보드에서도 사라집니다.
 * 새 학기·새 반으로 초기화하려면 머리글(1행)만 남기고 모두 지우세요.
 */

var SHEET_NAME = 'records';
var HEADER = ['solvedAt', 'room', 'mission', 'nickname', 'playerId', 'attempts', 'hints'];
var ROOMS = ['code-lab', 'data-lab'];
var ID_PATTERN = /^[a-z0-9_-]{1,40}$/;
var MAX_NICKNAME = 20;
var TOP_N = 50;
var CACHE_SECONDS = 10;

function doGet(e) {
  var params = (e && e.parameter) || {};
  var room = String(params.room || '');
  if (ROOMS.indexOf(room) < 0) return json({ ok: false, error: 'room' });
  var player = String(params.player || '');

  var board = cachedBoard(room);
  var missions = {};
  Object.keys(board).forEach(function (mission) {
    var rows = board[mission];
    var mine = -1;
    for (var i = 0; i < rows.length; i++) {
      if (player && rows[i].p === player) {
        mine = i;
        break;
      }
    }
    missions[mission] = {
      total: rows.length,
      myRank: mine >= 0 ? mine + 1 : null,
      top: rows.slice(0, TOP_N).map(function (r, i) {
        return { rank: i + 1, nickname: r.n, solvedAt: r.t, attempts: r.a, hints: r.h, me: !!player && r.p === player };
      }),
    };
  });
  return json({ ok: true, room: room, missions: missions });
}

function doPost(e) {
  var body;
  try {
    body = JSON.parse((e && e.postData && e.postData.contents) || '{}');
  } catch (err) {
    return json({ ok: false, error: 'json' });
  }
  var room = String(body.room || '');
  var mission = String(body.mission || '');
  var playerId = String(body.playerId || '');
  var nickname = cleanNickname(body.nickname);
  if (ROOMS.indexOf(room) < 0 || !ID_PATTERN.test(mission) || !ID_PATTERN.test(playerId) || !nickname) {
    return json({ ok: false, error: 'invalid' });
  }
  var attempts = clampInt(body.attempts, 0, 9999);
  var hints = clampInt(body.hints, 0, 99);
  var solvedAt = clampTime(body.solvedAt);

  var lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    var sheet = getSheet();
    var rows = readRows(sheet);
    var existing = rows.filter(function (r) {
      return r.room === room && r.mission === mission && r.playerId === playerId;
    })[0];
    if (!existing) {
      sheet.appendRow([new Date(solvedAt), room, mission, safeCell(nickname), playerId, attempts, hints]);
      rows.push({ room: room, mission: mission, playerId: playerId, nickname: nickname, solvedAt: solvedAt, attempts: attempts, hints: hints });
    }
    CacheService.getScriptCache().remove('board:' + room);

    var same = rows
      .filter(function (r) {
        return r.room === room && r.mission === mission;
      })
      .sort(byTime);
    var rank = 0;
    for (var i = 0; i < same.length; i++) {
      if (same[i].playerId === playerId) {
        rank = i + 1;
        break;
      }
    }
    return json({ ok: true, duplicate: !!existing, rank: rank, total: same.length });
  } finally {
    lock.releaseLock();
  }
}

/* ───────── 내부 함수 ───────── */

function cachedBoard(room) {
  var cache = CacheService.getScriptCache();
  var key = 'board:' + room;
  var hit = cache.get(key);
  if (hit) return JSON.parse(hit);

  var board = {};
  readRows(getSheet())
    .filter(function (r) {
      return r.room === room;
    })
    .sort(byTime)
    .forEach(function (r) {
      (board[r.mission] = board[r.mission] || []).push({ n: r.nickname, p: r.playerId, t: r.solvedAt, a: r.attempts, h: r.hints });
    });
  var text = JSON.stringify(board);
  if (text.length < 90000) cache.put(key, text, CACHE_SECONDS);
  return board;
}

function getSheet() {
  var book = SpreadsheetApp.getActiveSpreadsheet();
  var sheet = book.getSheetByName(SHEET_NAME);
  if (!sheet) {
    sheet = book.insertSheet(SHEET_NAME);
    sheet.appendRow(HEADER);
    sheet.setFrozenRows(1);
  }
  return sheet;
}

function readRows(sheet) {
  var last = sheet.getLastRow();
  if (last < 2) return [];
  return sheet
    .getRange(2, 1, last - 1, HEADER.length)
    .getValues()
    .filter(function (v) {
      return v[1] && v[2] && v[4];
    })
    .map(function (v) {
      var t = v[0] instanceof Date ? v[0].getTime() : Number(new Date(v[0]));
      return {
        solvedAt: isNaN(t) ? 0 : t,
        room: String(v[1]),
        mission: String(v[2]),
        nickname: String(v[3]).replace(/^'/, ''),
        playerId: String(v[4]),
        attempts: Number(v[5]) || 0,
        hints: Number(v[6]) || 0,
      };
    });
}

function byTime(a, b) {
  return a.solvedAt - b.solvedAt;
}

function cleanNickname(value) {
  return String(value || '')
    .replace(/[\u0000-\u001f\u007f]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_NICKNAME);
}

/** =, +, -, @ 로 시작하는 글자는 시트가 수식으로 읽지 않도록 앞에 ' 를 붙입니다. */
function safeCell(text) {
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}

function clampInt(value, min, max) {
  var n = Math.floor(Number(value));
  if (isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}

/** 브라우저가 보낸 해결 시각은 최근 7일 안, 미래가 아닐 때만 믿고 그 밖에는 지금 시각을 씁니다. */
function clampTime(value) {
  var now = Date.now();
  var t = Number(value);
  if (!isFinite(t) || t > now + 2 * 60 * 1000 || t < now - 7 * 24 * 3600 * 1000) return now;
  return Math.min(t, now);
}

function json(data) {
  return ContentService.createTextOutput(JSON.stringify(data)).setMimeType(ContentService.MimeType.JSON);
}
