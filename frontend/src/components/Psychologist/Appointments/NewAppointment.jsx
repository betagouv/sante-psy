import React, { useEffect, useMemo, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { HashLink } from 'react-router-hash-link';
import { Checkbox } from '@codegouvfr/react-dsfr/Checkbox';
import { Alert } from '@codegouvfr/react-dsfr/Alert';
import { Button } from '@codegouvfr/react-dsfr/Button';

import agent from 'services/agent';
import { formatMonth, parseDateForm } from 'services/date';

import { useStore } from 'stores/';
import { observer } from 'mobx-react';

import 'react-datepicker/dist/react-datepicker.css';
import PatientAppointments from '../Patients/PatientAppointments';
import styles from './newAppointment.cssmodule.scss';
import { getUnivYear } from 'services/univYears';
import NewAppointmentDatePicker from './NewAppointmentDatePicker';
import NewAppointmentPatientsList from './NewAppointmentPatientsList';
import CertificateViewer from 'components/Certificate/CertificateViewer';
import {
  StatusIncompleteProfile,
  StatusNoStudentAccount,
  StatusNotEligible,
  StatusPendingEligibility,
} from '../Patients/PatientStatus';


const NewAppointment = () => {
  const { search, state } = useLocation();
  const {
    userStore: { user },
  } = useStore();
  // TODO understand why we use this url param
  const queryDate = new URLSearchParams(search).get('date');
  const [date, setDate] = useState();
  const params = useParams();
  const [patientId, setPatientId] = useState(
    state?.patientId || params.patientId,
  );
  const [patients, setPatients] = useState([]);
  const [appointmentsRefreshKey, setAppointmentsRefreshKey] = useState(0);
  const [hasChangedInput, setHasChangedInput] = useState(true);
  const [checkCertifIdentity, setCheckCertifIdentity] = useState(false);
  const [checkCertifValidity, setCheckCertifValidity] = useState(false);
  const [serverError, setServerError] = useState(false);
  const [eligibilityInfo, setEligibilityInfo] = useState(null);
  const [monthAppointmentsCount, setMonthAppointmentsCount] = useState(null);

  const {
    commonStore: { setNotification, config },
  } = useStore();
  const {
    maxAppointmentsByUnivYear,
    maxAppointmentsByMonth,
    maxAppointmentsByMonthStartDate,
  } = config;

  useEffect(() => {
    setHasChangedInput(true);
    setServerError(false);
  }, [date, patientId]);

  useEffect(() => {
    if (queryDate) {
      const parsedDate = parseDateForm(queryDate);
      if (parsedDate instanceof Date && !Number.isNaN(parsedDate)) {
        setDate(parsedDate);
      }
    }
    // TODO : pas besoin de remonter toutes les infos du patient, juste nom prénom wesh, puis après getOne quand j'en sélectionne un
    agent.Patient.get().then(setPatients);
  }, []);

  useEffect(() => {
    setCheckCertifIdentity(false);
    setCheckCertifValidity(false);
    setDate(undefined);
  }, [patientId]);

  const selectedUnivYear = useMemo(
    () => (date ? getUnivYear(date, '-') : ''),
    [date],
  );
  const patient = useMemo(
    () => patients?.find((p) => p.id === patientId),
    [patients, patientId],
  );
  const tooManyAppointments = useMemo(
    () =>
      patient &&
      Number(patient.countedAppointments) >= maxAppointmentsByUnivYear,
    [patient, maxAppointmentsByUnivYear],
  );

  const isFirstAppointmentEver = useMemo(
    () => eligibilityInfo && !eligibilityInfo.hadAnAppointmentWithPsy,
    [eligibilityInfo],
  );
  const isFirstAppointmentOfTheYear = useMemo(
    () => eligibilityInfo && !eligibilityInfo.hadAnAppointmentThisYear,
    [eligibilityInfo],
  );

  const isDateWithinAConvention = useMemo(
    () =>
      user.conventionStatus.activePeriods.some(
        (period) =>
          new Date(period.start_date) <= date &&
          new Date(period.end_date) >= date,
      ),
    [date],
  );

  const selectedMonth = useMemo(
    () =>
      date &&
      maxAppointmentsByMonthStartDate &&
      date >= new Date(`${maxAppointmentsByMonthStartDate}T00:00:00`)
        ? { month: date.getMonth() + 1, year: date.getFullYear() }
        : null,
    [date, maxAppointmentsByMonthStartDate],
  );

  useEffect(() => {
    if (!selectedMonth) {
      setMonthAppointmentsCount(null);
      return;
    }
    agent.Appointment.get(selectedMonth).then((res) =>
      setMonthAppointmentsCount(res.length),
    );
  }, [selectedMonth?.month, selectedMonth?.year, appointmentsRefreshKey]);

  const monthlyLimitReached = useMemo(
    () =>
      !!selectedMonth && monthAppointmentsCount >= maxAppointmentsByMonth,
    [selectedMonth, monthAppointmentsCount, maxAppointmentsByMonth],
  );

  useEffect(() => {
    if (!patient?.student || !selectedUnivYear) {
      setEligibilityInfo(null);
      return;
    }
    agent.Psychologist.checkStudentEligibility(
      selectedUnivYear,
      patient.student.id,
    )
      .then((res) => {
        setEligibilityInfo(res);
      })
      .catch(() => {
        setServerError(true);
        setEligibilityInfo(null);
      });
  }, [patient, selectedUnivYear]);

  const patientHasNoAccount = useMemo(
    () => patient && !patient.student,
    [patient],
  );

  const requiresCertificateCheck =
    isFirstAppointmentEver || isFirstAppointmentOfTheYear;
  const canConfirmPatient = useMemo(
    () =>
      !requiresCertificateCheck || (checkCertifIdentity && checkCertifValidity),
    [checkCertifIdentity, checkCertifValidity, requiresCertificateCheck],
  );

  const onUpdatePatientAppointments = () => {
    agent.Patient.get().then(setPatients);
    setAppointmentsRefreshKey((prev) => prev + 1);
  };

  const canCreateAppointment = useMemo(() => {
    if (
      !canConfirmPatient ||
      !date ||
      tooManyAppointments ||
      monthlyLimitReached ||
      !hasChangedInput
    ) {
      return false;
    }

    // at this point, we can create appointment only if patient has a student account
    // except special case 2025-2026
    if (selectedUnivYear === '2025-2026') {
      return true;
    }
    return !patientHasNoAccount;
  }, [
    date,
    tooManyAppointments,
    monthlyLimitReached,
    hasChangedInput,
    canConfirmPatient,
    patientHasNoAccount,
    selectedUnivYear,
  ]);

  const createNewAppointment = (e) => {
    e.preventDefault();
    setHasChangedInput(false);
    setNotification({});
    agent.Appointment.add(patientId, date).then((response) => {
      setNotification(response);
      onUpdatePatientAppointments();
      setCheckCertifIdentity(false);
      setCheckCertifValidity(false);
      setDate(undefined);
    });
  };

  const patientsMap = patients.map((p) => ({
    value: p.id,
    label: `${p.lastName} ${p.firstNames}`,
  }));

  const defaultString = [
    {
      value: '',
      label: '--- Selectionner un étudiant',
      disabled: true,
      hidden: true,
    },
  ];
  const allOptions = defaultString.concat(patientsMap);
  const renderButtons = () => (
    <div className={styles.submitCancelButtonsWrapper}>
      <Button
        id="new-appointment-submit"
        data-test-id="new-appointment-submit"
        nativeButtonProps={{ type: 'submit' }}
        iconId="fr-icon-add-line"
        className="fr-mt-4w"
        disabled={!canCreateAppointment}
      >
        Créer la séance
      </Button>
      <Button
        priority="secondary"
        className="fr-mt-4w"
        linkProps={{
          to: '/psychologue/mes-seances',
        }}
      >
        Annuler
      </Button>
    </div>
  );

  const renderWarningOrForm = () => {
    if (!patientId || serverError) {
      return null;
    }

    // TODO: put back after 01 October 2026 plz
    // if (patientHasNoAccount) {
    //   return (
    //     <Alert
    //       className="fr-mt-2w"
    //       type="warning"
    //       description={<>Cet étudiant n'a pas créé son compte.</>}
    //     />
    //   );
    // }

    if (tooManyAppointments) {
      return (
        <Alert
          className="fr-mt-2w"
          severity="warning"
          title=""
          description={
            <>
              Cet étudiant a atteint le nombre maximum de séances prises en
              charge pour l&apos;année scolaire en cours. Il n&apos;est pas
              possible d&apos;en déclarer de nouvelles avant la prochaine
              rentrée. Si vous constatez une erreur dans le décompte, veuillez{' '}
              <HashLink to="/contact/formulaire">contacter le support</HashLink>
              .
            </>
          }
        />
      );
    }

    const toRender = [];

    toRender.push(
      <NewAppointmentDatePicker
        key="date-picker"
        date={date}
        setDate={setDate}
      />,
    );

    if (date && !isDateWithinAConvention) {
      toRender.push(
        <Alert
          severity="warning"
          className="fr-my-3w"
          title="Pas de convention"
          description="Pas de convention active pour le jour sélectionné"
        />,
      );
      return toRender;
    }

    if (monthlyLimitReached) {
      toRender.push(
        <Alert
          key="monthly-limit-alert"
          severity="error"
          className="fr-my-3w"
          title=""
          description={`Plafond de ${maxAppointmentsByMonth} séances atteint pour le mois de ${formatMonth(selectedMonth).toLowerCase()}. Il n’est plus possible de déclarer de nouvelles séances pour ce mois.`}
        />,
      );
      return toRender;
    }

    const eligibility = eligibilityInfo ? eligibilityInfo.eligibility : null;

    if (eligibility?.status === 'NOT_ELIGIBLE') {
      toRender.push(<StatusNotEligible />);
      return toRender;
    }

    if (eligibility?.status === 'PENDING') {
      toRender.push(<StatusPendingEligibility />);
      return toRender;
    }

    if (eligibility && !eligibility.isProfileComplete) {
      toRender.push(<StatusIncompleteProfile />);
      return toRender;
    }

    if (
      patientHasNoAccount &&
      selectedUnivYear &&
      selectedUnivYear !== '2025-2026'
    ) {
      toRender.push(<StatusNoStudentAccount />);
      return toRender;
    }

    if (requiresCertificateCheck) {
      toRender.push(
        <Alert
          key="certif-check-alert"
          className="fr-my-3w"
          severity="info"
          title=""
          description={
            isFirstAppointmentEver
              ? '1ère séance avec cet étudiant - veuillez vérifier le justificatif de scolarité avant de confirmer'
              : '1ère séance avec cet étudiant pour la nouvelle année universitaire - veuillez vérifier le justificatif de scolarité avant de confirmer'
          }
        />,
      );
      toRender.push(
        <Checkbox
          key="certif-checkboxes"
          options={[
            {
              label:
                "J'ai comparé l'identité de l'étudiant avec le justificatif de scolarité",
              nativeInputProps: {
                checked: checkCertifIdentity,
                onChange: (e) => setCheckCertifIdentity(e.target.checked),
              },
            },
            {
              label:
                "J'ai vérifié que le justificatif de scolarité présenté est valable sur l'année universitaire en cours",
              nativeInputProps: {
                checked: checkCertifValidity,
                onChange: (e) => setCheckCertifValidity(e.target.checked),
              },
            },
          ]}
        />,
      );
    }

    toRender.push(
      <React.Fragment key="buttons">{renderButtons()}</React.Fragment>,
    );

    return toRender;
  };

  return (
    <div className={styles.newAppointmentWrapper}>
      <form onSubmit={createNewAppointment} className="fr-my-2w">
        <NewAppointmentPatientsList
          patientId={patientId}
          setPatientId={setPatientId}
          date={date}
          isEmpty={patients.length === 0}
          allOptions={allOptions}
          setNotification={setNotification}
        />
        {renderWarningOrForm()}
      </form>
      {patient?.student &&
      eligibilityInfo?.eligibility &&
      eligibilityInfo?.eligibility.canPsyDeclareAppointment &&
      requiresCertificateCheck &&
      selectedUnivYear ? (
        <CertificateViewer
          studentId={patient.student.id}
          univYear={selectedUnivYear}
        />
      ) : (
        patientId && (
          <PatientAppointments
            showCreateButton={false}
            patientId={patientId}
            onUpdatePatientAppointments={onUpdatePatientAppointments}
            refreshKey={appointmentsRefreshKey}
          />
        )
      )}
    </div>
  );
};

export default observer(NewAppointment);
