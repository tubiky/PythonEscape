import type { RoomDef } from '../types';
import { CODE_LAB } from './codeLab';
import { DATA_LAB } from './dataLab';
import { STAFF_ROOM } from './staffRoom';

/** 방 목록. 새 방을 만들면 여기에 추가하세요. 시작 화면에서 이 순서대로 고를 수 있습니다 (hidden인 방은 빼고). */
export const ROOMS: RoomDef[] = [CODE_LAB, DATA_LAB, STAFF_ROOM];

export function findRoom(id: string | null | undefined): RoomDef {
  return ROOMS.find((room) => room.id === id) ?? ROOMS[0];
}
