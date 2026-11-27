import type { MapPoint } from '~/types/map'

export interface RawMapData {
  Point: MapPoint[] 
}

export function parseMapPoint(raw: MapPoint): MapPoint {
  return {
    Col: raw.Col,
    Row: raw.Row,
    PointType: raw.PointType,
    ChildIds: raw.ChildIds,
  }
}
