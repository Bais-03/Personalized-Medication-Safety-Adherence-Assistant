import mongoose from 'mongoose';
import { Caregiver, RELATIONSHIP_TYPES, INVITATION_STATUSES } from '../src/models/Caregiver.js';

const oid = () => new mongoose.Types.ObjectId();

describe('Caregiver Relationship Model & Constraints', () => {
  it('supports all valid relationship types and rejects invalid ones', () => {
    for (const rel of RELATIONSHIP_TYPES) {
      const cg = new Caregiver({
        patientId: oid(),
        name: 'Test Caregiver',
        email: 'cg@example.com',
        relationship: rel,
      });
      expect(cg.validateSync()).toBeUndefined();
    }

    const invalid = new Caregiver({
      patientId: oid(),
      name: 'Test Caregiver',
      email: 'cg@example.com',
      relationship: 'neighbor',
    });
    expect(invalid.validateSync().errors.relationship).toBeDefined();
  });

  it('supports all valid invitation statuses and rejects invalid ones', () => {
    for (const status of INVITATION_STATUSES) {
      const cg = new Caregiver({
        patientId: oid(),
        name: 'Test Caregiver',
        email: 'cg@example.com',
        relationship: 'spouse',
        invitationStatus: status,
      });
      expect(cg.validateSync()).toBeUndefined();
    }

    const invalid = new Caregiver({
      patientId: oid(),
      name: 'Test Caregiver',
      email: 'cg@example.com',
      relationship: 'spouse',
      invitationStatus: 'expired',
    });
    expect(invalid.validateSync().errors.invitationStatus).toBeDefined();
  });

  it('exposes all 7 configurable permissions with secure defaults', () => {
    const cg = new Caregiver({
      patientId: oid(),
      name: 'Neha Sharma',
      email: 'neha@example.com',
      relationship: 'child',
    });

    expect(cg.permissions.viewMedicationList).toBe(true);
    expect(cg.permissions.viewMedicationSchedule).toBe(true);
    expect(cg.permissions.viewDoseStatus).toBe(true);
    expect(cg.permissions.viewSafetyAlerts).toBe(false);
    expect(cg.permissions.viewAdherenceReports).toBe(true);
    expect(cg.permissions.receiveUpcomingDoseNotifications).toBe(true);
    expect(cg.permissions.receiveMissedDoseNotifications).toBe(true);
  });

  it('denies access when pending, rejected, paused, or revoked, and grants only after acceptance', () => {
    const caregiverUserId = oid();
    const cg = new Caregiver({
      patientId: oid(),
      name: 'Neha Sharma',
      email: 'neha@example.com',
      relationship: 'child',
      permissions: {
        viewMedicationList: true,
        viewSafetyAlerts: false,
      },
    });

    // Pending: must deny
    expect(cg.isAccessActive()).toBe(false);
    expect(cg.hasPermission('viewMedicationList')).toBe(false);

    // Accept: must allow granted permissions and deny ungranted ones
    cg.acceptInvitation(caregiverUserId);
    expect(cg.invitationStatus).toBe('accepted');
    expect(cg.acceptedAt).toBeInstanceOf(Date);
    expect(String(cg.caregiverUserId)).toBe(String(caregiverUserId));
    expect(cg.isAccessActive()).toBe(true);
    expect(cg.hasPermission('viewMedicationList')).toBe(true);
    expect(cg.hasPermission('viewSafetyAlerts')).toBe(false);

    // Pause relationship (active = false): must immediately deny
    cg.active = false;
    expect(cg.isAccessActive()).toBe(false);
    expect(cg.hasPermission('viewMedicationList')).toBe(false);

    // Resume & then revoke: must immediately deny and prevent re-acceptance
    cg.active = true;
    expect(cg.hasPermission('viewMedicationList')).toBe(true);

    cg.revokeRelationship();
    expect(cg.invitationStatus).toBe('revoked');
    expect(cg.active).toBe(false);
    expect(cg.revokedAt).toBeInstanceOf(Date);
    expect(cg.isAccessActive()).toBe(false);
    expect(cg.hasPermission('viewMedicationList')).toBe(false);
    expect(() => cg.acceptInvitation(caregiverUserId)).toThrow(/revoked/i);
  });

  it('defines partial unique indexes preventing duplicate active/pending relationships', () => {
    const indexes = Caregiver.schema.indexes();
    const emailIdx = indexes.find(
      ([fields]) => fields.patientId === 1 && fields.email === 1
    );
    const userIdx = indexes.find(
      ([fields]) => fields.patientId === 1 && fields.caregiverUserId === 1
    );

    expect(emailIdx).toBeDefined();
    expect(emailIdx[1].unique).toBe(true);
    expect(emailIdx[1].partialFilterExpression.invitationStatus.$in).toEqual([
      'pending',
      'accepted',
    ]);

    expect(userIdx).toBeDefined();
    expect(userIdx[1].unique).toBe(true);
    expect(userIdx[1].partialFilterExpression.invitationStatus.$in).toEqual([
      'pending',
      'accepted',
    ]);
  });

  it('does not contain password or auth token fields', () => {
    const paths = Object.keys(Caregiver.schema.paths);
    expect(paths.some((p) => /password|token|secret/i.test(p))).toBe(false);
  });
});
