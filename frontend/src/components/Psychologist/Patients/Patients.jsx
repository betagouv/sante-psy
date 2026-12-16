import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { observer } from 'mobx-react';
import classNames from 'classnames';
import { Table } from '@codegouvfr/react-dsfr/Table';
import { Select } from '@codegouvfr/react-dsfr/Select';
import { Input } from '@codegouvfr/react-dsfr/Input';
import { Button } from '@codegouvfr/react-dsfr/Button';
import { CallOut } from '@codegouvfr/react-dsfr/CallOut';

import agent from 'services/agent';
import { currentUnivYear } from 'services/univYears';
import { useStore } from 'stores/';
import getBadgeInfos from 'src/utils/badges';
import styles from './patients.cssmodule.scss';
import Badges from '../../Badges/Badges';
import { Tooltip } from 'components/Tooltip/Tooltip';
import { MAX_APPOINTMENT } from '../Appointments/NewAppointment';
import {
  getConventionTooOldHistoryTriggerDate,
  NB_MONTHS_CONVENTION_HISTORY,
} from 'services/conventions';

const Patients = () => {
  const {
    commonStore: { setNotification },
    userStore: { user },
  } = useStore();
  const [patients, setPatients] = useState([]);
  const [filterBadgeValue, setFilterBadgeValue] = useState('');
  const [filteredPatients, setfilteredPatients] = useState([]);
  const [filterOptions, setfilterOptions] = useState([]);
  const [seeAppointments, setSeeAppointments] = useState(true);

  const table = useRef(null);
  const navigate = useNavigate();
  const currentYear = currentUnivYear();
  const badgeInfo = getBadgeInfos(true, currentYear);

  const updateAppointentsColumns = () => {
    if (table.current) {
      const { width } = table.current.getBoundingClientRect();
      if (width < 375) {
        setSeeAppointments(false);
      } else {
        setSeeAppointments(true);
      }
    }
  };

  const renderFilterOptions = () => {
    const uniqueBadges = patients
      .flatMap((patient) => patient.badges)
      .filter((value, index, array) => array.indexOf(value) === index);

    const uniqueBadgesOptions = uniqueBadges.map((badge) => ({
      label: badgeInfo[badge].text,
      value: badge,
    }));
    uniqueBadgesOptions.splice(0, 0, { label: 'Tous', value: 'all' });

    return uniqueBadgesOptions;
  };

  useEffect(() => {
    agent.Patient.get().then((response) => {
      setPatients(response);
    });

    window.addEventListener('resize', updateAppointentsColumns);
    return () => window.removeEventListener('resize', updateAppointentsColumns);
  }, []);

  useEffect(() => {
    updateAppointentsColumns();
  }, [table]);

  useEffect(() => {
    setfilterOptions(renderFilterOptions());
  }, [patients]);

  const actionOptions = [
    { label: '', value: '' },
    { label: 'Dossier', value: 'student_file' },
    { label: 'Séances', value: 'appointment_list' },
    { label: 'Déclarer', value: 'appointment_create' },
    { label: 'Supprimer', value: 'delete_student' },
  ];

  const onChangeAction = (e, patientId) => {
    e.preventDefault();
    e.stopPropagation();
    switch (e.target.value) {
      case 'student_file':
        navigate(`/psychologue/etudiant/${patientId}/#anchor-student-file`);
        break;
      case 'appointment_list':
        navigate(`/psychologue/etudiant/${patientId}/#anchor-student-file`);
        break;
      case 'appointment_create':
        navigate(`/psychologue/nouvelle-seance/${patientId}`);
        break;
      case 'delete_student':
        deletePatient(patientId);
        break;
      default:
        break;
    }
  };

  const deletePatient = (patientId) => {
    setNotification({});
    agent.Patient.delete(patientId).then((response) => {
      const newFilteredPatients = patients.filter(
        (patient) => patient.id !== patientId,
      );
      setPatients(newFilteredPatients);
      setNotification(response);
    });
  };

  const handleFilterChange = (badgeType) => {
    if (badgeType.target.value === 'all') {
      setFilterBadgeValue('');
      setfilteredPatients(patients);
      return;
    }
    setFilterBadgeValue(badgeType.target.value);
    const newFilteredPatients = patients.filter((patient) =>
      patient.badges.includes(badgeType.target.value),
    );
    setfilteredPatients(newFilteredPatients);
  };

  const handleSearch = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setFilterBadgeValue('');
    const newFilteredPatients = patients.filter(
      (patient) =>
        patient.lastName.toLowerCase().includes(e.target.value.toLowerCase()) ||
        patient.firstNames.toLowerCase().includes(e.target.value.toLowerCase()),
    );
    setfilteredPatients(newFilteredPatients);
  };
  const handleSearchClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const statusColumn = (
    <div className={styles.informationColumn}>
      Statut {currentYear}
      <Select
        label=""
        className={styles.filter}
        nativeSelectProps={{
          value: filterBadgeValue,
          onChange: handleFilterChange,
        }}
      >
        {filterOptions.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </Select>
    </div>
  );

  const nameColumn = (
    <div key="name-header">
      Étudiant
      <Input
        className={styles.filter}
        nativeInputProps={{
          onClick: handleSearchClick,
          onChange: handleSearch,
          placeholder: 'Rechercher',
        }}
      />
    </div>
  );

  const headers = [
    nameColumn,
    '', // update-etudiant-button
    statusColumn,
    `Total séances ${currentYear}`,
    'Total séances',
    'Liste des séances',
    'Déclarer une séance',
    "Supprimer l'étudiant",
  ];

  const mobileHeaders = [nameColumn, statusColumn, 'Actions'];

  const buildRows = (currentHeaders, data) =>
    data.map((patient) => {
      const tooManyAppointments =
        (parseInt(patient.countedAppointments, 10) || 0) >= MAX_APPOINTMENT;

      if (currentHeaders === mobileHeaders) {
        return [
          // name
          <Tooltip
            key={`name-${patient.id}`}
            tooltip="Dossier de l'étudiant"
            data-test-id="etudiant-name"
            onClick={() =>
              navigate(
                `/psychologue/etudiant/${patient.id}/#anchor-student-file`,
              )
            }
          >
            {patient.lastName?.toUpperCase()} {patient.firstNames}
          </Tooltip>,
          // status
          <Badges
            key={`badges-${patient.id}`}
            badges={patient.badges}
            univYear={currentYear}
          />,
          // actions select
          <select
            key={`actions-${patient.id}`}
            className={styles.selectAction}
            value=""
            onChange={(e) => onChangeAction(e, patient.id)}
          >
            {actionOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>,
        ];
      }

      return [
        // name
        <Tooltip
          key={`name-${patient.id}`}
          tooltip="Dossier de l'étudiant"
          data-test-id="etudiant-name"
          onClick={() =>
            navigate(`/psychologue/etudiant/${patient.id}/#anchor-student-file`)
          }
        >
          {patient.lastName?.toUpperCase()} {patient.firstNames}
        </Tooltip>,
        // update button
        <Tooltip key={`update-${patient.id}`} tooltip="Dossier de l'étudiant">
          <Button
            data-test-id="update-etudiant-button"
            linkProps={{
              to: `/psychologue/etudiant/${patient.id}/#anchor-student-file`,
            }}
            priority="secondary"
            size="small"
            iconId="fr-icon-folder-2-line"
            aria-label="Dossier de l'étudiant"
            style={{ minWidth: '200px' }}
          >
            Dossier de l'étudiant
          </Button>
        </Tooltip>,
        // status
        <Badges
          key={`badges-${patient.id}`}
          badges={patient.badges}
          univYear={currentYear}
        />,
        // countedAppointments
        patient.countedAppointments,
        // appointmentsCount
        patient.appointmentsCount,
        // appointments list button
        <Tooltip key={`list-${patient.id}`} tooltip="Liste des séances">
          <Button
            data-test-id="seances-etudiant-button"
            linkProps={{
              to: `/psychologue/etudiant/${patient.id}/#anchor-student-list`,
            }}
            priority="secondary"
            size="small"
            iconId="fr-icon-list-unordered"
            aria-label="Liste des séances"
            title="Liste des séances"
          />
        </Tooltip>,
        // declare appointment button
        <Tooltip
          key={`appointment-${patient.id}`}
          tooltip={
            tooManyAppointments
              ? "Nombre de séances maximum atteint pour l'année en cours. En cas d'erreur, contactez le support"
              : 'Déclarer une séance'
          }
        >
          <Button
            data-test-id="appointment-etudiant-button"
            linkProps={{
              to: `/psychologue/nouvelle-seance/${patient.id}`,
            }}
            priority="primary"
            size="small"
            iconId="fr-icon-calendar-line"
            aria-label="Déclarer une séance"
            disabled={tooManyAppointments}
          />
        </Tooltip>,
        // delete button
        <Tooltip
          key={`delete-${patient.id}`}
          tooltip={
            patient.appointmentsCount !== '0'
              ? 'Vous ne pouvez pas supprimer un étudiant avec des séances'
              : 'Supprimer'
          }
        >
          <Button
            data-test-id="delete-etudiant-button"
            onClick={() => deletePatient(patient.id)}
            disabled={patient.appointmentsCount !== '0'}
            priority="secondary"
            size="small"
            iconId="fr-icon-delete-bin-line"
            aria-label="Supprimer"
          />
        </Tooltip>,
      ];
    });

  if (!user.conventionStatus.currentConvention) {
    const lastActiveConvention = user.conventionStatus.lastActiveConvention;
    const triggerDate = getConventionTooOldHistoryTriggerDate();
    if (
      lastActiveConvention &&
      new Date(lastActiveConvention.end_date) <= triggerDate
    ) {
      return (
        <CallOut
          title={`Plus de convention active depuis plus de ${NB_MONTHS_CONVENTION_HISTORY} mois`}
        >
          Vous n'avez plus de convention active depuis plus de{' '}
          {NB_MONTHS_CONVENTION_HISTORY} mois, donc vous ne pouvez plus avoir
          accès à votre historique. Contactez votre université ou le support en
          cas de besoin.
        </CallOut>
      );
    }
  }

  return (
    <>
      <div className="fr-my-2w">
        <Button
          data-test-id="new-student-button"
          id="new-student-button"
          linkProps={{ to: '/psychologue/nouvel-etudiant' }}
          iconId="fr-icon-add-line"
        >
          Nouvel étudiant
        </Button>
      </div>
      <div
        ref={table}
        id="students-table"
        data-test-id="etudiant-table"
        className={classNames('fr-table', styles.table)}
      >
        {patients.length > 0 ? (
          <Table
            data={buildRows(
              seeAppointments ? headers : mobileHeaders,
              filteredPatients.length > 0 ? filteredPatients : patients,
            )}
            headers={seeAppointments ? headers : mobileHeaders}
          />
        ) : (
          <span>Vous n&lsquo;avez pas encore déclaré d&lsquo;étudiants.</span>
        )}
      </div>
    </>
  );
};

export default observer(Patients);
