import type { RoomDef } from '../types';
import { CODE_LAB } from './codeLab';

/** 방 목록. 새 방을 만들면 여기에 추가하세요. */
export const ROOMS: RoomDef[] = [CODE_LAB];

export function findRoom(id: string | null | undefined): RoomDef {
  return ROOMS.find((room) => room.id === id) ?? ROOMS[0];
}
