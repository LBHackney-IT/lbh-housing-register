import { StatusCodes } from 'http-status-codes';
import type { NextApiHandler, NextApiRequest, NextApiResponse } from 'next';
import { approveNovaletExport } from '../../../../../lib/gateways/applications-api';
import { requireApiStaffGroup } from '../../../../../lib/auth/api';

const endpoint: NextApiHandler = async (
  req: NextApiRequest,
  res: NextApiResponse,
) => {
  if (req.method !== 'POST') {
    res
      .setHeader('Allow', 'POST')
      .status(StatusCodes.METHOD_NOT_ALLOWED)
      .json({ message: 'Method not allowed' });
    return;
  }

  if (
    !(await requireApiStaffGroup(
      req,
      res,
      process.env.AUTHORISED_MANAGER_GROUP as string,
    ))
  ) {
    return;
  }

  try {
    const rawFileName = req.query.fileName;
    if (
      typeof rawFileName !== 'string' ||
      !/^[A-Za-z0-9._-]+$/.test(rawFileName)
    ) {
      res
        .status(StatusCodes.BAD_REQUEST)
        .json({ message: 'Invalid file name' });
      return;
    }
    const fileName = rawFileName;
    const response = await approveNovaletExport(fileName, req);

    if (response) {
      res.status(response.status);

      if (response.status == StatusCodes.OK) {
        res.send({
          message: 'Export file approved successfully',
        });
      } else {
        // Status tells you where to look: 4xx = request/auth, 5xx = upstream.
        console.error(`Unable to approve export file (${response.status})`);
        res.send({
          message: 'Unable to approve export file',
        });
      }
    } else {
      // Previously fell through here with no response ever written,
      // leaving the caller's request to hang.
      console.error('Unable to approve export file: empty response');
      res
        .status(StatusCodes.INTERNAL_SERVER_ERROR)
        .json({ message: 'Unable to approve export file' });
    }
  } catch (error) {
    console.error('Unable to approve export file', error);
    res
      .status(StatusCodes.INTERNAL_SERVER_ERROR)
      .json({ message: 'Unable to approve export file' });
  }
};

export default endpoint;
