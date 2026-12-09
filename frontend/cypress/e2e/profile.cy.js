const { loginDefaultPsy } = require('./utils/login');
const { resetDB } = require('./utils/db');

describe('Profile', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/psychologist/*').as('getProfile');
    cy.intercept('PUT', '/api/psychologist/*').as('updateProfile');
    cy.intercept('GET', '/api/config').as('config');

    resetDB();
    loginDefaultPsy();

    cy.visit('/psychologue/tableau-de-bord');
    cy.wait('@config');
    cy.wait('@getProfile');
  });

  describe('Display profile', () => {
    it('should display profile in non edition mode when existing', () => {
      cy.get('[data-test-id="edit-profile-form"]').should('not.exist');
    });
  });

  describe('Update profile', () => {
    it('should update existing profile with website override', () => {
      cy.get('[data-test-id="show-profile-form-button"]').click();
      cy.get('[data-test-id="edit-profile-form"]').should('exist');
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('doctolib.fr');
      cy.get('[data-test-id="psy-website-input"]').blur();
      cy.get('[data-test-id="psy-website-input"]').should(
        'have.value',
        'http://doctolib.fr',
      );
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('http://doctolib.fr');
      cy.get('[data-test-id="psy-website-input"]').blur();
      cy.get('[data-test-id="psy-website-input"]').should(
        'have.value',
        'http://doctolib.fr',
      );
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('https://doctolib.fr');
      cy.get('[data-test-id="psy-website-input"]').blur();
      cy.get('[data-test-id="psy-website-input"]').should(
        'have.value',
        'https://doctolib.fr',
      );
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('   ');
      cy.get('[data-test-id="psy-website-input"]').blur();
      cy.get('[data-test-id="psy-website-input"]').should('have.value', '   ');
    });
  });

  describe('Display availability status', () => {
    it('should display psy availability status', () => {
      cy.get('[data-test-id="show-availability-form"]').should('exist');
      cy.get('[data-test-id="show-availability-form"] p').should(
        'contain.text',
        "Disponible dans l'annuaire",
      );
    });
  });

  describe('Check website url', () => {
    it('should display alert if website does not have right url', () => {
      cy.get('[data-test-id="show-profile-form-button"]').click();
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('doctolib');
      cy.get('[data-test-id="save-profile-button"]').click();
      cy.wait('@updateProfile');
      cy.get('[data-test-id="incomplete-profile-alert"]').should('exist');
      cy.get('[data-test-id="incomplete-profile-alert"]')
        // eslint-disable-next-line max-len
        .should(
          'have.text',
          'Votre profil est incompletCela n‘est pas bloquant mais pourrait empêcher les étudiants et étudiantes de vous contacter ou d‘identifier si vous répondez à leurs attentes.Votre site internet ne semble pas valide.',
        );
    });

    it('should NOT display alert if website doesnt have http or https', () => {
      cy.get('[data-test-id="show-profile-form-button"]').click();
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type('doctolib.com');
      cy.get('[data-test-id="psy-appointmentLink-input"]').clear();
      cy.get('[data-test-id="psy-appointmentLink-input"]').type(
        'docto-lib.blabla',
      );
      cy.get('[data-test-id="save-profile-button"]').click();
      cy.wait('@updateProfile');
      cy.get('[data-test-id="incomplete-profile-alert"]').should('not.exist');
    });

    it('should NOT display alert if website has right url', () => {
      cy.get('[data-test-id="show-profile-form-button"]').click();
      cy.get('[data-test-id="psy-website-input"]').clear();
      cy.get('[data-test-id="psy-website-input"]').type(
        'http://doctolib.frnet',
      );
      cy.get('[data-test-id="save-profile-button"]').click();
      cy.wait('@updateProfile');
      cy.get('[data-test-id="incomplete-profile-alert"]').should('not.exist');
    });
  });
});
