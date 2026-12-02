/** @jest-environment node */

import { createRequest } from 'node-mocks-http';

import { getCognitoIdToken } from '../auth/staff';
import { authenticatedHousingAxios } from './axiosClients';

jest.mock('../auth/staff', () => ({
  getCognitoIdToken: jest.fn(),
}));

const getCognitoIdTokenMock = getCognitoIdToken as jest.MockedFunction<
  typeof getCognitoIdToken
>;

describe('authenticatedHousingAxios', () => {
  beforeEach(() => {
    process.env.HOUSING_REGISTER_API = 'https://housing-api.example/api/';
    process.env.HOUSING_REGISTER_KEY = 'server-api-key';
  });

  it('forwards only the server-recovered Cognito ID token', async () => {
    getCognitoIdTokenMock.mockResolvedValue('cognito-id-token');

    const client = await authenticatedHousingAxios(createRequest());

    expect(client.defaults.headers.common.Authorization).toBe(
      'Bearer cognito-id-token',
    );
    expect(client.defaults.timeout).toBe(20_000);
  });

  it('does not create an Authorization header without a staff session', async () => {
    getCognitoIdTokenMock.mockResolvedValue(undefined);

    const client = await authenticatedHousingAxios(createRequest());

    expect(client.defaults.headers.common.Authorization).toBeUndefined();
  });

  it('forwards the resident token from the housing_user cookie in X-Resident-Token', async () => {
    getCognitoIdTokenMock.mockResolvedValue(undefined);

    const client = await authenticatedHousingAxios(
      createRequest({ headers: { cookie: 'housing_user=resident.jwt.token' } }),
    );

    expect(client.defaults.headers.common['X-Resident-Token']).toBe(
      'resident.jwt.token',
    );
    expect(client.defaults.headers.common.Authorization).toBeUndefined();
  });

  it('forwards both credentials when a request carries both', async () => {
    getCognitoIdTokenMock.mockResolvedValue('cognito-id-token');

    const client = await authenticatedHousingAxios(
      createRequest({ headers: { cookie: 'housing_user=resident.jwt.token' } }),
    );

    expect(client.defaults.headers.common.Authorization).toBe(
      'Bearer cognito-id-token',
    );
    expect(client.defaults.headers.common['X-Resident-Token']).toBe(
      'resident.jwt.token',
    );
  });

  it('does not send an X-Resident-Token header when there is no resident cookie', async () => {
    getCognitoIdTokenMock.mockResolvedValue('cognito-id-token');

    const client = await authenticatedHousingAxios(createRequest());

    expect(client.defaults.headers.common['X-Resident-Token']).toBeUndefined();
  });
});
