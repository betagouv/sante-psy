import React from 'react';
import { CallOut } from '@codegouvfr/react-dsfr/CallOut';
import { NB_MONTHS_CONVENTION_HISTORY } from 'services/conventions';

const ConventionHistoryExpiredCallOut = () => {
  const duration = `${NB_MONTHS_CONVENTION_HISTORY} mois`;

  return (
    <CallOut title={`Plus de convention active depuis plus de ${duration}`}>
      Vous n'avez plus de convention active depuis plus de {duration}, donc vous
      ne pouvez plus avoir accès à votre historique. Contactez votre université
      ou le support en cas de besoin.
    </CallOut>
  );
};

export default ConventionHistoryExpiredCallOut;
