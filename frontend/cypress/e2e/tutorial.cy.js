/* eslint-disable cypress/no-unnecessary-waiting */
const { loginDefaultPsy } = require('./utils/login');
const { resetDB, resetTutorial } = require('./utils/db');

describe('Global tutorial', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/auth/connected').as('connecteduser');
    cy.intercept('PUT', '/api/psychologist/*/seeTutorial').as('seeTutorial');
    resetDB();
    loginDefaultPsy();
    resetTutorial();

    cy.visit('/psychologue/tableau-de-bord');
    cy.wait('@connecteduser');
  });

  it('should pass tuto', () => {
    cy.wait(100);
    cy.get('[data-test-id="close-tutorial"]').click();
    cy.wait('@seeTutorial').its('response.statusCode').should('eq', 200);
    cy.get('[data-test-id="next-step"]').should('not.exist');
    cy.reload();
    cy.wait('@connecteduser');
    cy.get('[data-test-id="next-step"]').should('not.exist');
  });
});

const tutorials = [
  { page: 'tableau-de-bord', steps: 3 },
  { page: 'mes-seances', steps: 3 },
  { page: 'mes-etudiants', steps: 3 },
  { page: 'mon-profil', steps: 4 },
];
describe('Other tutorials', () => {
  beforeEach(() => {
    cy.intercept('GET', '/api/auth/connected').as('connecteduser');

    resetDB();
    loginDefaultPsy();
  });
  tutorials.map((tutorial) =>
    it(`Should display tutorial for ${tutorial.page}`, () => {
      cy.visit(`/psychologue/${tutorial.page}`);
      cy.wait('@connecteduser');
      cy.get('[data-test-id="launch-tutorial"]').click();
    }),
  );

  it('should display billing tutorial when no appointments', () => {
    cy.visit('/psychologue/mes-remboursements');
    cy.wait('@connecteduser');

    cy.get('#billing-month').within(() => {
      cy.get('.monthPicker').should('be.visible');
      cy.get('.monthPicker').click();
      cy.contains('Prev').click();
      cy.contains('févr.').click();
    });

    cy.get('[data-test-id="launch-tutorial"]').click();
  });
});
