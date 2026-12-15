import React from 'react';
import styles from './univSection.cssmodule.scss';
import { Badge } from '@codegouvfr/react-dsfr/Badge';
import { fr } from '@codegouvfr/react-dsfr';
import { formatStringToDDMMYYYY, getFirstDayOfLastMonth } from 'services/date';
import ButtonsGroup from '@codegouvfr/react-dsfr/ButtonsGroup';

const ConventionDetails = ({ conventionStatus }) => {
  const currentOrLastConvention =
    conventionStatus.currentConvention || conventionStatus.lastActiveConvention;

  if (!currentOrLastConvention) {
    return null;
  }

  const university = currentOrLastConvention.university;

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
  // active convention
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

  // no convention
  if (!conventionStatus.lastActiveConvention) {
    return (
      <>
        <Badge>Aucune convention</Badge>
        <ConventionBadgeHint>
          Aucune convention n'est enregistrée avec votre université. Vous ne
          pouvez pas déclarer de séances. Contactez votre université pour en
          établir une ou le support en cas de questions.
        </ConventionBadgeHint>
      </>
    );
  }

  // last convention
  const lastActiveConvention = conventionStatus.lastActiveConvention;
  const isSuspended = lastActiveConvention.termination_reason === 'suspension';
  const isLastActiveConventionTooOld =
    new Date(lastActiveConvention.end_date) < getFirstDayOfLastMonth();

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
        {isLastActiveConventionTooOld
          ? ' et la date limite de déclaration est dépassée'
          : ''}
        .{' '}
        {isLastActiveConventionTooOld
          ? 'Vous ne pouvez plus déclarer de séances sur cette période'
          : 'Vous pouvez déclarer les séances réalisées avant cette date'}
        . Contactez votre université pour la renouveler ou le support en cas de
        questions.
      </ConventionBadgeHint>
    </>
  );
};

const ConventionContacts = ({ conventionStatus }) => {
  const currentOrLastConvention =
    conventionStatus.currentConvention || conventionStatus.lastActiveConvention;

  if (!currentOrLastConvention) {
    return null;
  }

  const university = currentOrLastConvention.university;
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

const UnivContact = ({ conventionStatus }) => (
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

export default UnivContact;
