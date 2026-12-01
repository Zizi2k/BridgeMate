import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import type { VietQrBank } from '@/lib/vietqr-bank-types';

type ApiResponse<T> = { data: T };

export const api = createApi({
  reducerPath: 'bridgeMateApi',
  baseQuery: fetchBaseQuery({
    baseUrl: '/api/',
    credentials: 'same-origin',
    prepareHeaders(headers) {
      headers.set('Cache-Control', 'no-store');
      return headers;
    },
  }),
  tagTypes: ['Session', 'Teams', 'TeamTasks', 'TeamMembers'],
  endpoints: (builder) => ({
    currentUser: builder.query<unknown, void>({
      query: () => 'auth/me',
      transformResponse: (response: ApiResponse<unknown>) => response.data,
      providesTags: ['Session'],
    }),
    teams: builder.query<unknown[], void>({
      query: () => 'teams',
      transformResponse: (response: ApiResponse<unknown[]>) => response.data,
      providesTags: ['Teams'],
    }),
    teamTasks: builder.query<unknown[], string>({
      query: (teamId) => `teams/${encodeURIComponent(teamId)}/tasks`,
      transformResponse: (response: ApiResponse<unknown[]>) => response.data,
      providesTags: (_result, _error, teamId) => [{ type: 'TeamTasks', id: teamId }],
    }),
    teamMembers: builder.query<unknown[], string>({
      query: (teamId) => `teams/${encodeURIComponent(teamId)}/members`,
      transformResponse: (response: ApiResponse<unknown[]>) => response.data,
      providesTags: (_result, _error, teamId) => [{ type: 'TeamMembers', id: teamId }],
    }),
    vietQrBanks: builder.query<VietQrBank[], void>({
      query: () => 'vietqr-banks',
      transformResponse: (response: ApiResponse<VietQrBank[]>) => response.data,
      keepUnusedDataFor: 86_400,
    }),
  }),
});

export const {
  useCurrentUserQuery,
  useTeamsQuery,
  useTeamTasksQuery,
  useTeamMembersQuery,
  useVietQrBanksQuery,
} = api;
