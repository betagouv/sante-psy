import React, { useEffect, useState } from 'react';
import { Alert } from '@codegouvfr/react-dsfr/Alert';
import agent from 'services/agent';

const DEFAULT_STYLE = { width: '100%', height: '80vh' };

const CertificateViewer = ({
  studentId,
  univYear,
  style,
  className,
  fetchCertificate = agent.Psychologist.seeCertificate,
}) => {
  const [certificateUrl, setCertificateUrl] = useState(null);
  const [certificateNotFound, setCertificateNotFound] = useState(false);
  useEffect(() => {
    let objectUrl = null;
    setCertificateNotFound(false);

    const loadCertificate = async () => {
      try {
        const res = await fetchCertificate(univYear, studentId);
        objectUrl = URL.createObjectURL(res); // res IS the blob directly
        setCertificateUrl(objectUrl);
      } catch (err) {
        if (err.response?.status === 404) {
          setCertificateNotFound(true);
        } else {
          console.error('Failed to load certificate', err);
        }
      }
    };

    loadCertificate();

    return () => {
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [univYear, studentId, fetchCertificate]);

  if (certificateNotFound) {
    return (
      <div style={{ alignSelf: 'flex-start' }}>
        <Alert
          severity="info"
          title="Aucun certificat n'a été trouvé"
          description=""
        />
      </div>
    );
  }

  const resolvedStyle = className ? style : { ...DEFAULT_STYLE, ...style };

  return (
    certificateUrl && (
      <embed
        src={certificateUrl}
        type="application/pdf"
        className={className}
        style={{ border: 'none', ...resolvedStyle }}
      />
    )
  );
};

export default CertificateViewer;
