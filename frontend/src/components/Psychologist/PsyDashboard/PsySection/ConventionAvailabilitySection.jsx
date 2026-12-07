import React from 'react';
import { Button } from '@codegouvfr/react-dsfr/Button';

import { formatStringToDDMMYYYY } from 'services/date';
import styles from './psySection.cssmodule.scss';

const ConventionAvailabilitySection = ({ user }) => {
  const greenCircleIcon = '/images/icons/icon-available-psy.svg';
  const orangeCircleIcon = '/images/icons/icon-unavailable-psy.svg';
  const redCircleIcon = '/images/icons/icon-invisible-psy.svg';

  const renderPsychologistAvailability = () => {
    if (user.inactiveUntil) {
      const isAlwaysInactive = user.inactiveUntil.startsWith('9999');
      return (
        <section className={styles.psyDashboardCard}>
          <img
            src={isAlwaysInactive ? redCircleIcon : orangeCircleIcon}
            alt="inactive icon"
          />
          <span className={styles.inactiveTexts}>
            <p>Invisible dans l&apos;annuaire</p>
            <p className={styles.inactiveSubtext}>
              {isAlwaysInactive
                ? "Les étudiants ne peuvent plus vous voir dans l'annuaire"
                : `Date de fin : ${formatStringToDDMMYYYY(user.inactiveUntil)}`}
            </p>
          </span>
        </section>
      );
    }

    return (
      <span>
        <img src={greenCircleIcon} alt="green circle" />
        <p>
          <b>Disponible</b> dans l&apos;annuaire
        </p>
      </span>
    );
  };

  return (
    <section className={styles.psyDashboardCard}>
      <Button
        priority="secondary"
        className={styles.psyDashboardAvailability}
        linkProps={{
          to: '/psychologue/ma-disponibilite/',
        }}
        iconId="fr-icon-edit-line"
        iconPosition="right"
        id="show-availability-form"
        data-test-id="show-availability-form"
      >
        {renderPsychologistAvailability()}
      </Button>
    </section>
  );
};

export default ConventionAvailabilitySection;
