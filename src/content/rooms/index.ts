import type { RoomDef } from '../types';
import { CODE_LAB } from './codeLab';
import { DATA_LAB } from './dataLab';

/** 방 목록. 새 방을 만들면 여기에 추가하세요. 시작 화면에서 이 순서대로 고를 수 있습니다. */
export const ROOMS: RoomDef[] = [CODE_LAB, DATA_LAB];

export function findRoom(id: string | null | undefined): RoomDef {
  return ROOMS.find((room) => room.id === id) ?? ROOMS[0];
}
