import axios, { AxiosInstance } from 'axios';
import type { GetServerSidePropsContext, NextApiRequest } from 'next';
import asssertServerOnly from './assertServerOnly';
import { getCognitoIdToken } from '../auth/staff';
import { getResidentToken } from './users';

asssertServerOnly();

export function housingAxios() {
  const apiUrlString = process.env.HOUSING_REGISTER_API as string;
  const url = new URL(apiUrlString);
  return axios.create({
    baseURL: process.env.HOUSING_REGISTER_API,
    // Leave time to turn a stuck upstream call into a JSON error. API Gateway
    // returns an empty 504 if this function is still waiting at 29 seconds.
    timeout: 20_000,
    headers: {
      'x-api-key': process.env.HOUSING_REGISTER_KEY,
      'Content-Type': 'application/json',
      Host: url.host,
    },
  });
}

type AuthenticatedRequest = NextApiRequest | GetServerSidePropsContext['req'];

/**
 * A client for any route that declares who may call it. It forwards both credentials the
 * request carries, and the API decides which one a route needs:
 * - `Authorization`: the staff Cognito ID token, when the user is signed in as staff.
 * - `X-Resident-Token`: the resident's own token from the `housing_user` cookie.
 */
export async function authenticatedHousingAxios(
  httpRequest: AuthenticatedRequest,
): Promise<AxiosInstance> {
  const client = housingAxios();

  const idToken = await getCognitoIdToken(httpRequest);
  if (idToken) {
    client.defaults.headers.common['Authorization'] = `Bearer ${idToken}`;
  }

  const residentToken = getResidentToken(httpRequest);
  if (residentToken) {
    client.defaults.headers.common['X-Resident-Token'] = residentToken;
  }

  return client;
}

export async function activityAxios(
  httpRequest: AuthenticatedRequest,
): Promise<AxiosInstance> {
  const client = axios.create({
    baseURL: process.env.ACTIVITY_HISTORY_API,
    headers: {
      'Content-Type': 'application/json',
    },
  });

  const idToken = await getCognitoIdToken(httpRequest);
  if (idToken) {
    client.defaults.headers.common['Authorization'] = `Bearer ${idToken}`;
  }

  return client;
}
