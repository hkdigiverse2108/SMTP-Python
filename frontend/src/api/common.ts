import api from './client';

export const getList = (endpoint: string, params = {}) =>
  api.get(endpoint, { params });

export const getAll = (endpoint: string) =>
  api.get(endpoint, { params: { all: true } });

export const getById = (endpoint: string, id: string) =>
  api.get(`${endpoint}/${id}`);

export const create = (endpoint: string, data: unknown) =>
  api.post(endpoint, data);

export const update = (endpoint: string, id: string, data: unknown) =>
  api.put(`${endpoint}/${id}`, data);

export const remove = (endpoint: string, id: string) =>
  api.delete(`${endpoint}/${id}`);
