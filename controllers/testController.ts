import { Request, Response } from 'express';

import dbPsychologists from '../db/psychologists';
import dbStudents from '../db/students';
import seed from '../test/helper/fake_data';
import db from '../db/db';
import dbLoginToken from '../db/loginToken';
import loginInformations from '../services/loginInformations';
import config from '../utils/config';
import jwt, { Secret, SignOptions } from 'jsonwebtoken';

const getPsychologist = async (req: Request, res: Response): Promise<void> => {
  try {
    const psy = await dbPsychologists.getAcceptedByEmail(req.params.email);
    const xsrfToken = loginInformations.generateToken();

    const token = await dbLoginToken.getByEmail(req.params.email);

    const duration =
      typeof req.query.duration === 'string'
        ? (req.query.duration as NonNullable<SignOptions['expiresIn']>)
        : '2h';

    const jwtToken =
      token && !req.query.duration
        ? token.token
        : jwt.sign(
            {
              userId: psy.dossierNumber,
              role: 'psy',
              xsrfToken,
              psychologist: psy.dossierNumber,
            },
            config.secret as Secret,
            { expiresIn: duration },
          );

    res.json({
      user: psy,
      token: jwtToken,
      xsrfToken,
    });
  } catch (err) {
    res.status(500).json('Oops');
  }
};

const getStudent = async (req: Request, res: Response): Promise<void> => {
  try {
    const student = await dbStudents.getByEmail(req.params.email);
    const xsrfToken = loginInformations.generateToken();

    const token = await dbLoginToken.getByEmail(req.params.email);

    const duration =
      typeof req.query.duration === 'string'
        ? (req.query.duration as NonNullable<SignOptions['expiresIn']>)
        : '2h';

    const jwtToken =
      token && !req.query.duration
        ? token.token
        : jwt.sign(
            {
              userId: student.id,
              role: 'student',
              xsrfToken,
            },
            config.secret as Secret,
            { expiresIn: duration },
          );

    res.json({
      user: student,
      token: jwtToken,
      xsrfToken,
    });
  } catch (err) {
    res.status(500).json('Oops');
  }
};

const resetDB = async (req: Request, res: Response): Promise<void> => {
  const year =
    typeof req.query.year === 'string'
      ? parseInt(req.query.year, 10)
      : undefined;
  await seed(db, year, true);
  res.status(200).json('DB reset');
};

const resetTutorial = async (req: Request, res: Response): Promise<void> => {
  await dbPsychologists.resetTutorial(req.params.email);
  res.status(200).json('Tuto reseted');
};

export default {
  getPsychologist,
  getStudent,
  resetDB,
  resetTutorial,
};
