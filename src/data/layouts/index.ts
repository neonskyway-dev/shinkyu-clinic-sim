/**
 * 院内のレイアウト（院の段階ごと）。
 * 家具の位置は <id>.json、画面との座標変換と家具の画像の位置は <id>.view.json（Blender が出力）。
 */
import tenant from './tenant.json';
import tenantView from './tenant.view.json';

export interface Vec {
  x: number;
  y: number;
}

export interface Prop {
  id: string;
  kind: string;
  x: number;
  y: number;
  w: number;
  d: number;
  h: number;
  z?: number;
  solid?: boolean;
  /** この設備（UPGRADES の id）を導入すると置かれる */
  requires?: string;
}

export interface WaitSpot extends Vec {
  /** いすに座る場所 */
  sit?: boolean;
}

export interface Layout {
  label: string;
  room: { w: number; d: number; wallH: number };
  pxPerUnit: number;
  props: Prop[];
  windows: { x: number; w: number }[];
  spots: { door: Vec; doctorStart: Vec; waiting: WaitSpot[]; counter: Vec; /** 助手の立ち位置と、話しかける場所 */ assistant?: Vec & { talk: Vec } };
}

export interface RoomView {
  imgW: number;
  imgH: number;
  originX: number;
  originY: number;
  pxPerY: number;
  pxPerZ: number;
  /** 家具ごとの画像を置く位置（背景画像の座標） */
  props: Record<string, { x: number; y: number; w: number; h: number }>;
}

export interface RoomDef {
  id: string;
  layout: Layout;
  view: RoomView;
}

export const ROOMS: Record<string, RoomDef> = {
  tenant: { id: 'tenant', layout: tenant as unknown as Layout, view: tenantView as RoomView },
};

export const DEFAULT_ROOM = 'tenant';

export function getRoom(id: string): RoomDef {
  return ROOMS[id] ?? ROOMS[DEFAULT_ROOM];
}
