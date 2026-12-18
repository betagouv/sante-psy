import React from 'react';
import { CallOut } from '@codegouvfr/react-dsfr/CallOut';

const ConventionNoRecentConventionCallout = () => (
  <CallOut title="Pas de convention active">
    Vous n'avez pas de convention active, et la date limite de déclaration est
    dépassée. Vous ne pouvez pas déclarer de séances. Contactez votre université
    ou le support pour plus d'informations.
  </CallOut>
);

export default ConventionNoRecentConventionCallout;
