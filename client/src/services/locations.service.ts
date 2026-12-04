import api from './api'
import type { ZoneLocation } from '../types/navigation.types'

export type Location = ZoneLocation

export interface CreateLocationPayload {
  name: string
  type: string
  description?: string
  /** Polígono en WKT: POLYGON((lng lat, ..., lng lat)) */
  boundary: string
}

export const getLocationsService = async (): Promise<Location[]> => {
  const { data } = await api.get<Location[]>('/locations')
  return data
}

export const createLocationService = async (
  payload: CreateLocationPayload
): Promise<Location> => {
  const { data } = await api.post<Location>('/locations', payload)
  return data
}

export const deleteLocationService = async (id: string): Promise<void> => {
  await api.delete(`/locations/${id}`)
}
