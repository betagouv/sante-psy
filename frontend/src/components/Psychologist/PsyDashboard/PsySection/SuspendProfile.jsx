import React, { useState } from 'react';
import agent from 'services/agent';

import { formatFrenchDateNoWeekday } from 'services/date';
import { useStore } from 'stores/index';
import Button from '@codegouvfr/react-dsfr/Button';
import DatePicker from 'react-datepicker';
import DateInput from 'components/Date/DateInput';

const SuspendProfile = () => {
  const {
    userStore: { user },
  } = useStore();

  const [invisibleUntil, setInvisibleUntil] = useState(user.invisibleUntil);
  const [dateInput, setDateInput] = useState(null);

  const makeVisible = () => {
    agent.Psychologist.makeVisible()
      .then(() => {
        setInvisibleUntil(null);
        setDateInput(null);
      })
      .catch(() => window.scrollTo(0, 0));
  };

  const makeInvisible = () => {
    agent.Psychologist.makeInvisible({ invisibleUntil: dateInput })
      .then(() => {
        setInvisibleUntil(dateInput);
      })
      .catch(() => window.scrollTo(0, 0));
  };

  const invisibleUntilDate = invisibleUntil ? new Date(invisibleUntil) : null;

  const isUserInvisible = invisibleUntilDate && invisibleUntilDate > new Date();

  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);

  const inThreeMonths = new Date();
  inThreeMonths.setMonth(inThreeMonths.getMonth() + 3);

  return (
    <>
      <h3>Visibilité dans l'annuaire</h3>
      {isUserInvisible && (
        <div>
          <p>
            Vous êtes invisible jusqu'au{' '}
            <b>{formatFrenchDateNoWeekday(invisibleUntilDate)}</b>.
          </p>
          <Button priority="secondary" onClick={makeVisible}>
            Je souhaite me rendre visible
          </Button>
        </div>
      )}
      {!isUserInvisible && (
        <div
          style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '2rem',
          }}
        >
          <DatePicker
            id="invisible-until-date-input"
            className="date-picker"
            selected={dateInput}
            minDate={tomorrow}
            maxDate={inThreeMonths}
            dateFormat="dd/MM/yyyy"
            showPopperArrow={false}
            customInput={<DateInput label="Me rendre invisible jusqu'au" />}
            onChange={(newDate) => setDateInput(newDate)}
            required
          />
          <Button
            priority="secondary"
            onClick={makeInvisible}
            disabled={!dateInput}
          >
            Me rendre invisible
          </Button>
        </div>
      )}

      <h3 style={{ marginTop: '2rem' }}>
        Vous souhaitez quitter le dispositif ?
      </h3>
      <Button linkProps={{ to: '/contact/formulaire' }}>
        Contactez-nous pour en parler
      </Button>
    </>
  );
};

export default SuspendProfile;
