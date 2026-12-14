import React from 'react';
import { createModal } from '@codegouvfr/react-dsfr/Modal';
import { useIsModalOpen } from '@codegouvfr/react-dsfr/Modal/useIsModalOpen';
import { Button } from '@codegouvfr/react-dsfr/Button';
import { fr } from '@codegouvfr/react-dsfr';

import agent from 'services/agent';
import { getUnivYear } from 'services/univYears';
import CertificateViewer from 'components/Certificate/CertificateViewer';
import styles from './studentCertificatePreview.cssmodule.scss';

const certificateModal = createModal({
  id: 'student-certificate-modal',
  isOpenedByDefault: false,
});

const StudentCertificatePreview = ({ studentId }) => {
  const univYear = getUnivYear(new Date(), '-');
  const isOpen = useIsModalOpen(certificateModal);

  return (
    <>
      <div className={`${fr.cx('fr-p-2w', 'fr-mt-2w')} ${styles.box}`}>
        <span>
          <span className={fr.cx('fr-mr-1w')} aria-hidden="true" />
          Justificatif de scolarité {univYear}
        </span>
        <Button
          priority="tertiary no outline"
          nativeButtonProps={certificateModal.buttonProps}
        >
          Voir le document
        </Button>
      </div>

      <certificateModal.Component
        title={`Justificatif ${univYear}`}
        size="large"
      >
        {isOpen && (
          <CertificateViewer
            studentId={studentId}
            univYear={univYear}
            fetchCertificate={agent.Student.seeCertificate}
            className={styles.certificateViewer}
          />
        )}
      </certificateModal.Component>
    </>
  );
};

export default StudentCertificatePreview;
