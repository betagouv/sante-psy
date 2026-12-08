import { Response } from 'express';
import s3Service from '../services/s3';
import {UNIV_YEAR_REGEX} from './univYears';

const streamStudentCertificate = async (
  res: Response,
  studentId: string,
  univYear: string,
): Promise<void> => {
  // univYear is used to build the S3 key: only accept the expected format
  if (!UNIV_YEAR_REGEX.test(univYear)) {
    res.status(400).json({ message: 'Année universitaire invalide' });
    return;
  }

  try {
    const result = await s3Service.getCertificateStream(studentId, univYear);
    if (!result) {
      res.status(404).json({ message: 'Certificat non trouvé' });
      return;
    }

    res.setHeader('Content-Type', result.contentType || 'application/pdf');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    if (result.contentLength) {
      res.setHeader('Content-Length', result.contentLength.toString());
    }
    res.setHeader('Content-Disposition', 'inline; filename="certificate.pdf"');

    result.stream.pipe(res);
    result.stream.on('error', (err) => {
      console.error('[S3] stream error while sending certificate', err);
      if (!res.headersSent) res.status(500).end();
    });
  } catch (err) {
    console.error('error: ', err);
    res.status(500).json({ message: 'Une erreur est survenue.' });
  }
};

export default streamStudentCertificate;
