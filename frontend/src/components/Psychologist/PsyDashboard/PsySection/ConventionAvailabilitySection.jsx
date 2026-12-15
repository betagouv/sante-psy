import React from 'react';
import { Button } from '@codegouvfr/react-dsfr/Button';

import { formatStringToDDMMYYYY } from 'services/date';
import styles from './psySection.cssmodule.scss';
import Badge from '@codegouvfr/react-dsfr/Badge';

const ConventionAvailabilitySection = ({ user }) => {
  const renderPsychologistAvailability = () => {
    if (user.invisibleUntil && new Date(user.invisibleUntil) > new Date()) {
      return (
        <Badge severity="warning">
          Non visible jusqu'au {formatStringToDDMMYYYY(user.invisibleUntil)}
        </Badge>
      );
    }

    return <Badge severity="success">Visible</Badge>;
  };

  return (
    <section className={styles.psyDashboardCard}>
      <div>
        <div style={{ display: 'flex', flexDirection: 'row', gap: '2rem' }}>
          <h4>Visibilité dans l'annuaire</h4>
          <Button
            priority="secondary"
            size="small"
            linkProps={{
              to: '/psychologue/ma-disponibilite/',
            }}
            iconId="fr-icon-edit-line"
            iconPosition="right"
            id="show-availability-form"
          />
        </div>
        {renderPsychologistAvailability()}
      </div>
    </section>
  );
};

export default ConventionAvailabilitySection;
