import React from 'react';
import styles from './univSection.cssmodule.scss';
import { Badge } from '@codegouvfr/react-dsfr/Badge';
import { fr } from '@codegouvfr/react-dsfr';
import { formatStringToDDMMYYYY } from 'services/date';
import ButtonsGroup from '@codegouvfr/react-dsfr/ButtonsGroup';

const ConventionDetails = ({ conventionStatus }) => {
  if (
    !conventionStatus.currentConvention &&
    conventionStatus.activePeriods.length === 0
  ) {
    return <></>;
  }

  const university =
    conventionStatus.currentConvention?.university ||
    conventionStatus.activePeriods[0].university;

  return (
    <p>
      Université : <b>{university.name}</b>
    </p>
  );
};

const ConventionBadgeHint = ({ children }) => (
  <p
    style={{
      fontSize: '0.75rem',
      lineHeight: '1rem',
      color: fr.colors.decisions.text.mention.grey.default,
    }}
  >
    {children}
  </p>
);

const ConventionBadge = ({ conventionStatus }) => {
  if (
    !conventionStatus.currentConvention &&
    conventionStatus.activePeriods.length === 0
  ) {
    return (
      <>
        <Badge>Aucune convention</Badge>
        <ConventionBadgeHint>
          Aucune convention n'est enregistrée avec votre université. Vous ne
          pouvez pas déclarer de séances. Contactez votre université pour en
          établir une.
        </ConventionBadgeHint>
      </>
    );
  }

  if (conventionStatus.currentConvention) {
    return (
      <>
        <Badge severity="success">Active</Badge>
        <ConventionBadgeHint>
          Convention active jusqu'au{' '}
          {formatStringToDDMMYYYY(
            new Date(conventionStatus.currentConvention.end_date),
          )}
          . Vous pouvez déclarer les séances réalisées pendant cette période.
        </ConventionBadgeHint>
      </>
    );
  }

  if (
    !conventionStatus.currentConvention &&
    conventionStatus.activePeriods[0]
  ) {
    const lastConvention = conventionStatus.activePeriods[0];
    const isSuspended = lastConvention.termination_reason === 'suspension';
    return (
      <>
        <Badge severity="warning">
          {isSuspended ? 'Suspendue' : 'Terminée'}{' '}
        </Badge>
        <ConventionBadgeHint>
          Votre convention {isSuspended ? 'est suspendue depuis' : 'a pris fin'}{' '}
          le{' '}
          {formatStringToDDMMYYYY(
            new Date(conventionStatus.activePeriods[0].end_date),
          )}
          . Vous pouvez déclarer les séances réalisées avant cette date, mais
          pas celles qui lui sont postérieures. Contactez votre université pour
          la renouveler.
        </ConventionBadgeHint>
      </>
    );
  }
};

const ConventionContacts = ({ conventionStatus }) => {
  if (
    !conventionStatus.currentConvention &&
    conventionStatus.activePeriods.length === 0
  ) {
    return <></>;
  }

  const university =
    conventionStatus.currentConvention?.university ||
    conventionStatus.activePeriods[0].university;

  return (
    <ButtonsGroup
      inlineLayoutWhen="md and up"
      buttons={[
        {
          iconId: 'fr-icon-mail-line',
          iconPosition: 'left',
          size: 'small',
          priority: 'secondary',
          linkProps: { to: `mailto:${university.billingEmail}` },
          children: 'Contact facturation',
        },
        {
          iconId: 'fr-icon-mail-line',
          iconPosition: 'left',
          size: 'small',
          priority: 'secondary',
          linkProps: { to: `mailto:${university.emailSSU}` },
          children: 'Contact université',
        },
      ]}
    />
  );
};

const UnivContact = ({ conventionStatus }) => {
  return (
    <section className={styles.univBillingCard}>
      <div>
        <h2>Ma Convention</h2>
        <ConventionDetails conventionStatus={conventionStatus} />
        <p>
          <b>Statut de la convention</b>
        </p>
        <div>
          <ConventionBadge conventionStatus={conventionStatus} />
        </div>
        <div>
          <ConventionContacts conventionStatus={conventionStatus} />
        </div>
      </div>
    </section>
  );
};

export default UnivContact;
