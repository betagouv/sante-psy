import React, { useEffect } from 'react';
import { useStore } from 'stores';
import { Link } from 'react-router-dom';
import StudentHistory from './StudentHistory/StudentHistory';
import StudentCertificatePreview from './Certificate/StudentCertificatePreview';
import styles from './homepage.cssmodule.scss';
import { Alert } from '@codegouvfr/react-dsfr/Alert';
import { formatFrenchDateNoWeekday } from 'services/date';

const StudentHomepage = () => {
  const {
    userStore: { user, pullUser },
  } = useStore();

  useEffect(() => {
    pullUser();
  }, []);

  return (
    <>
      <div className={styles.header}>
        <div className={styles.headerInfo}>
          <Alert
            severity="info"
            title="Informations à transmettre à ton psychologue"
            description={
              <ul>
                {user.ine && (
                  <li>
                    INE: <b>{user.ine}</b>
                  </li>
                )}
                {user.dateOfBirth && (
                  <li>
                    Date de naissance:{' '}
                    <b>
                      {formatFrenchDateNoWeekday(new Date(user.dateOfBirth))}
                    </b>
                  </li>
                )}
              </ul>
            }
          />
          {user.needsToUploadCertificate === false && (
            <StudentCertificatePreview studentId={user.id} />
          )}
        </div>
        <div className={styles.headerProfile}>
          <div className={styles.firstNameGroup}>
            <span className="fr-icon-psychotherapy-line" aria-hidden="true" />
            <strong>{user.firstNames}</strong>
          </div>
          <Link to="/etudiant/editer-profil" className={styles.firstNameGroup}>
            <span className="fr-icon-edit-line" aria-hidden="true" />
            Mon compte
          </Link>
          <Link to="/etudiant/numeros-urgence" className={styles.ctaBtn}>
            <span className="fr-icon-phone-line" aria-hidden="true" />
            Je me sens mal
          </Link>
        </div>
      </div>

      <div className={styles.container} data-test-id="dashboard_student">
        <div className={styles.titleRow}>
          <h2>Mes RDV passés</h2>
          <Link
            to="/trouver-un-psychologue"
            target="_blank"
            rel="noopener noreferrer"
            className="fr-btn fr-btn--primary"
          >
            Trouver un psychologue
          </Link>
        </div>
        <StudentHistory />
        <Link
          to="/etudiant/numeros-urgence"
          className={`${styles.ctaBtn} ${styles.ctaBtnDown}`}
        >
          <span className="fr-icon-phone-line" aria-hidden="true" />
          Je me sens mal
        </Link>
      </div>
    </>
  );
};

export default StudentHomepage;
