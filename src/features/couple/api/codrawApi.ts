import { apiClient } from '../../../core/api/apiClient';
import { apiContract } from '../../../core/api/contracts/endpoints';
import { readSuccessData } from '../../../core/api/envelope';
import { readCoDrawView, type CoDrawView } from '../model/codraw';
import type { Stroke } from '../model/types';

export async function fetchCoDraw(): Promise<CoDrawView> {
  const response = await apiClient.get(apiContract.couples.coDrawView.path);
  return readCoDrawView(readSuccessData(response.data));
}

export async function addCoDrawStroke(stroke: Stroke): Promise<CoDrawView> {
  const response = await apiClient.post(apiContract.couples.coDrawStroke.path, {
    stroke: {
      id: stroke.id,
      color: stroke.color,
      width: stroke.width,
      points: stroke.points,
    },
  });
  return readCoDrawView(readSuccessData(response.data));
}

export async function undoCoDrawStroke(): Promise<CoDrawView> {
  const response = await apiClient.post(apiContract.couples.coDrawUndo.path);
  return readCoDrawView(readSuccessData(response.data));
}

export async function clearCoDraw(): Promise<CoDrawView> {
  const response = await apiClient.post(apiContract.couples.coDrawClear.path);
  return readCoDrawView(readSuccessData(response.data));
}
