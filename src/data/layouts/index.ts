/**
 * 院内のレイアウト（院の段階ごと）。
 * 家具の位置は <id>.json、画面との座標変換と家具の画像の位置は <id>.view.json（Blender が出力）。
 */
import home from './home.json';
import homeView from './home.view.json';
import own from './own.json';
import ownView from './own.view.json';
import tenant from './tenant.json';
import tenantView from './tenant.view.json';
import wide from './wide.json';
import wideView from './wide.view.json';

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
  /** この設備（UPGRADES の id）を導入すると置かれる。「staff:2」は、施術スタッフが2人以上いるとき */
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
  spots: { door: Vec; doctorStart: Vec; waiting: WaitSpot[]; counter: Vec; /** 助手の立ち位置と、話しかける場所 */ assistant?: Vec & { talk: Vec }; /** 施術スタッフの立ち位置（雇った順） */ staff?: Vec[] };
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
  home: { id: 'home', layout: home as unknown as Layout, view: homeView as RoomView },
  tenant: { id: 'tenant', layout: tenant as unknown as Layout, view: tenantView as RoomView },
  wide: { id: 'wide', layout: wide as unknown as Layout, view: wideView as RoomView },
  own: { id: 'own', layout: own as unknown as Layout, view: ownView as RoomView },
};

export const DEFAULT_ROOM = 'tenant';

export function getRoom(id: string): RoomDef {
  return ROOMS[id] ?? ROOMS[DEFAULT_ROOM];
}
