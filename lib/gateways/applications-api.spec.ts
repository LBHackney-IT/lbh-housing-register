/** @jest-environment node */

import { createRequest } from 'node-mocks-http';

import {
  activityAxios,
  authenticatedHousingAxios,
  housingAxios,
} from '../utils/axiosClients';
import {
  addNoteToHistory,
  approveNovaletExport,
  completeApplication,
  confirmVerifyCode,
  createEvidenceRequest,
  createVerifyCode,
  getApplication,
  getApplicationHistory,
  getApplications,
  getApplicationsByStatus,
  listNovaletExports,
  searchAllApplications,
  updateApplication,
} from './applications-api';

jest.mock('../utils/axiosClients', () => ({
  activityAxios: jest.fn(),
  authenticatedHousingAxios: jest.fn(),
  housingAxios: jest.fn(),
}));

const housingAxiosMock = housingAxios as jest.MockedFunction<
  typeof housingAxios
>;
const authenticatedHousingAxiosMock =
  authenticatedHousingAxios as jest.MockedFunction<
    typeof authenticatedHousingAxios
  >;
const activityAxiosMock = activityAxios as jest.MockedFunction<
  typeof activityAxios
>;

describe('application gateway', () => {
  const id = 'https://attacker.example/../applications?admin=true#fragment';
  const encodedId = encodeURIComponent(id);
  const httpRequest = createRequest();
  const get = jest.fn();
  const post = jest.fn();
  const patch = jest.fn();

  beforeEach(() => {
    jest.clearAllMocks();
    get.mockResolvedValue({ data: {} });
    post.mockResolvedValue({ data: {} });
    patch.mockResolvedValue({ data: {} });
    housingAxiosMock.mockReturnValue({ get, post } as never);
    authenticatedHousingAxiosMock.mockResolvedValue({
      get,
      post,
      patch,
    } as never);
    activityAxiosMock.mockResolvedValue({ get } as never);
  });

  describe('calls to protected routes go through the authenticated client with the request', () => {
    it('reads an application', async () => {
      await getApplication(id, httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
      expect(get).toHaveBeenCalledWith(`applications/${encodedId}`);
    });

    it('lists applications for the register', async () => {
      await getApplications('1', '10', httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
      expect(get).toHaveBeenCalledWith('applications', expect.any(Object));
    });

    it('lists applications by status', async () => {
      await getApplicationsByStatus('Submitted', '1', '10', httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('searches applications', async () => {
      await searchAllApplications('smith', '1', '10', httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
      expect(post).toHaveBeenCalledWith(
        'applications/search',
        expect.any(Object),
      );
    });

    it('lists Novalet exports', async () => {
      await listNovaletExports(30, httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('approves a Novalet export', async () => {
      await approveNovaletExport('report.csv', httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('updates an application', async () => {
      await updateApplication({ id }, id, httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('completes an application', async () => {
      await completeApplication(id, httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('requests evidence', async () => {
      await createEvidenceRequest(
        id,
        {} as Parameters<typeof createEvidenceRequest>[1],
        httpRequest,
      );

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });

    it('adds a note', async () => {
      await addNoteToHistory(id, { Note: 'A note' }, httpRequest);

      expect(authenticatedHousingAxiosMock).toHaveBeenCalledWith(httpRequest);
    });
  });

  describe('public sign-in routes stay on the plain client', () => {
    it('requests a verify code', async () => {
      await createVerifyCode({} as Parameters<typeof createVerifyCode>[0]);

      expect(authenticatedHousingAxiosMock).not.toHaveBeenCalled();
      expect(housingAxiosMock).toHaveBeenCalled();
    });

    it('confirms a verify code', async () => {
      await confirmVerifyCode({} as Parameters<typeof confirmVerifyCode>[0]);

      expect(authenticatedHousingAxiosMock).not.toHaveBeenCalled();
      expect(housingAxiosMock).toHaveBeenCalled();
    });
  });

  it('encodes an application ID used in a read path', async () => {
    await getApplication(id, httpRequest);

    expect(get).toHaveBeenCalledWith(`applications/${encodedId}`);
  });

  it('encodes an application ID used in an update path', async () => {
    const application = { id };

    await updateApplication(application, id, httpRequest);

    expect(patch).toHaveBeenCalledWith(
      `applications/${encodedId}`,
      application,
    );
  });

  it('encodes an application ID used in a completion path', async () => {
    await completeApplication(id, httpRequest);

    expect(patch).toHaveBeenCalledWith(
      `applications/${encodedId}/complete`,
      null,
    );
  });

  it('encodes an application ID used in an evidence path', async () => {
    const evidenceRequestBody = {} as Parameters<
      typeof createEvidenceRequest
    >[1];

    await createEvidenceRequest(id, evidenceRequestBody, httpRequest);

    expect(post).toHaveBeenCalledWith(
      `applications/${encodedId}/evidence`,
      evidenceRequestBody,
    );
  });

  it('encodes an application ID used in a note path', async () => {
    const note = { Note: 'A note' };

    await addNoteToHistory(id, note, httpRequest);

    expect(post).toHaveBeenCalledWith(`applications/${encodedId}/note`, note);
  });

  it('passes an activity-history ID as an encoded query parameter', async () => {
    await getApplicationHistory(id, httpRequest);

    expect(get).toHaveBeenCalledWith('activityhistory', {
      params: { targetId: id, pageSize: 100 },
    });
  });
});
