import React from 'react';
import { CallOut } from '@codegouvfr/react-dsfr/CallOut';

const ConventionNoRecentConventionCallout = () => {
  return (
    <CallOut title="Pas de convention active">
      Vous n'avez pas de convention active, donc vous ne pouvez pas déclarer de
      séances. Contactez votre université ou le support pour plus
      d'informations.
    </CallOut>
  );
};

export default ConventionNoRecentConventionCallout;
