/**
 * @jest-environment node
 */

import { faker } from '@faker-js/faker';
import axios, { AxiosError } from 'axios';
import { StatusCodes } from 'http-status-codes';

import * as applicationApi from '../../../../../lib/gateways/applications-api';
import * as requestAuth from '../../../../../lib/utils/requestAuth';
import endpoint from '../../../../../pages/api/applications/[id]/note';
import { generateMockRequestResponseWithStaffSession } from '../../../../../testUtils/apiHelper';
import {
  UserRole,
  generateSignedTokenByRole,
} from '../../../../../testUtils/userHelper';

jest.mock('axios', () => {
  const actualAxios = jest.requireActual('axios');
  return { ...actualAxios, isAxiosError: jest.fn() };
});
const mockAxiosInstance = axios as jest.Mocked<typeof axios>;

const applicationId = faker.string.uuid();

describe('authorization', () => {
  //claims in the token don't matter in these tests, it just need to exist
  const { signedToken } = generateSignedTokenByRole(UserRole.Officer);
  jest.spyOn(applicationApi, 'addNoteToHistory').mockResolvedValue(null);

  it('returns status code 403 and error message when access is forbidden', async () => {
    jest
      .spyOn(requestAuth, 'getStaffWriteAccess')
      .mockResolvedValue('forbidden');

    const { req, res } = generateMockRequestResponseWithStaffSession({
      sessionToken: signedToken,
      requestBody: undefined,
      method: 'POST',
    });

    req.query.id = applicationId;

    await endpoint(req, res);

    expect(res.statusCode).toBe(StatusCodes.FORBIDDEN);
    expect(res._getJSONData()).toStrictEqual({ message: 'Access denied' });
  });

  it('returns status code 200 when access is allowed', async () => {
    jest.spyOn(requestAuth, 'getStaffWriteAccess').mockResolvedValue('allowed');

    const { req, res } = generateMockRequestResponseWithStaffSession({
      sessionToken: signedToken,
      requestBody: undefined,
      method: 'POST',
    });

    req.query.id = applicationId;

    await endpoint(req, res);

    expect(res.statusCode).toBe(StatusCodes.OK);
  });

  it.each([
    ['forbidden', StatusCodes.FORBIDDEN],
    ['unauthenticated', StatusCodes.UNAUTHORIZED],
  ] as const)(
    'returns the %s status without parsing the body when access is denied and the body is malformed',
    async (access, expectedStatus) => {
      jest.spyOn(requestAuth, 'getStaffWriteAccess').mockResolvedValue(access);
      const parse = jest.spyOn(JSON, 'parse');
      const consoleError = jest
        .spyOn(console, 'error')
        .mockImplementation(() => undefined);
      const addNote = jest.spyOn(applicationApi, 'addNoteToHistory');
      addNote.mockClear();

      const { req, res } = generateMockRequestResponseWithStaffSession({
        sessionToken: signedToken,
        requestBody: 'not-json',
        method: 'POST',
      });
      req.query.id = applicationId;

      await endpoint(req, res);

      expect(res.statusCode).toBe(expectedStatus);
      expect(parse).not.toHaveBeenCalledWith('not-json');
      expect(consoleError).not.toHaveBeenCalled();
      expect(addNote).not.toHaveBeenCalled();
    },
  );

  it('returns 400 when access is allowed but the request body cannot be parsed', async () => {
    const getStaffWriteAccessSpy = jest
      .spyOn(requestAuth, 'getStaffWriteAccess')
      .mockResolvedValue('allowed');
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    const { req, res } = generateMockRequestResponseWithStaffSession({
      sessionToken: signedToken,
      requestBody: 'not-json',
      method: 'POST',
    });

    req.query.id = applicationId;

    await endpoint(req, res);

    expect(getStaffWriteAccessSpy).toHaveBeenCalled();
    expect(res.statusCode).toBe(StatusCodes.BAD_REQUEST);
    expect(res._getJSONData()).toStrictEqual({
      message: 'Unable to parse request',
    });
  });

  it('forwards the backend status and body when addNoteToHistory fails with an axios error', async () => {
    jest.spyOn(requestAuth, 'getStaffWriteAccess').mockResolvedValue('allowed');

    const axiosErrorStatusCode = StatusCodes.BAD_GATEWAY;
    const axiosErrorData = { message: 'upstream failure' };
    const mockAxiosError = {
      response: { status: axiosErrorStatusCode, data: axiosErrorData },
    } as AxiosError;

    jest
      .spyOn(applicationApi, 'addNoteToHistory')
      .mockImplementationOnce(() => {
        throw mockAxiosError;
      });
    mockAxiosInstance.isAxiosError.mockReturnValueOnce(true);

    const { req, res } = generateMockRequestResponseWithStaffSession({
      sessionToken: signedToken,
      requestBody: undefined,
      method: 'POST',
    });

    req.query.id = applicationId;

    await endpoint(req, res);

    expect(res.statusCode).toBe(axiosErrorStatusCode);
    expect(res._getJSONData()).toStrictEqual(axiosErrorData);
  });

  it('returns 405 for methods other than POST', async () => {
    const { req, res } = generateMockRequestResponseWithStaffSession({
      sessionToken: signedToken,
      method: 'GET',
    });

    await endpoint(req, res);

    expect(res.statusCode).toBe(StatusCodes.METHOD_NOT_ALLOWED);
    expect(res.getHeader('Allow')).toBe('POST');
    expect(res._getJSONData()).toStrictEqual({ message: 'Method not allowed' });
  });
});
