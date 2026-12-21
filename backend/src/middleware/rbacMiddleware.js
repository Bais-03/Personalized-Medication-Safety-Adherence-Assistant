import mongoose from 'mongoose';
import { authenticateUser } from './authMiddleware.js';
import { PatientProfile } from '../models/PatientProfile.js';
import { Caregiver } from '../models/Caregiver.js';
import { logAuditEvent } from '../services/auditService.js';

export const ROLES = Object.freeze({
  PATIENT: 'patient',
  CAREGIVER: 'caregiver',
  CLINICIAN: 'clinician',
  ADMIN: 'admin',
});

const deny = (res, message = 'Access denied') =>
  res.status(403).json({ success: false, message });

export { authenticateUser };

/**
 * Deny-by-default role gate.
 */
export const authorizeRoles = (...allowedRoles) => {
  const normalizedAllowed = allowedRoles.map((r) => String(r).toLowerCase());

  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const userRole = String(req.user.role || '').toLowerCase();
    if (!normalizedAllowed.includes(userRole)) {
      return deny(res, 'Insufficient role permissions');
    }

    return next();
  };
};

/**
 * Enforces that an authenticated PATIENT owns the target PatientProfile.
 * Prevents IDOR by never trusting frontend-supplied userId/patientId without DB verification.
 */
export const requirePatientOwnership = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (String(req.user.role).toLowerCase() !== ROLES.PATIENT) {
      return deny(res, 'Only patients can perform this action');
    }

    if (req.body?.userId && String(req.body.userId) !== String(req.user._id)) {
      return deny(res, 'Cannot act on behalf of another user');
    }

    const requestedPatientId =
      req.params?.patientId || req.body?.patientId || req.query?.patientId;

    let profile;
    if (requestedPatientId) {
      if (!mongoose.Types.ObjectId.isValid(requestedPatientId)) {
        return res.status(400).json({ success: false, message: 'Invalid patientId' });
      }
      profile = await PatientProfile.findById(requestedPatientId);
      if (!profile) {
        return res.status(404).json({ success: false, message: 'Patient profile not found' });
      }
      if (String(profile.userId) !== String(req.user._id)) {
        return deny(res, 'Access denied: you do not own this patient record');
      }
    } else {
      profile = await PatientProfile.findOne({ userId: req.user._id });
      if (!profile) {
        return res.status(404).json({ success: false, message: 'Patient profile not found' });
      }
    }

    req.patientProfile = profile;
    return next();
  } catch (error) {
    return next(error);
  }
};

const LEGACY_PERMISSION_MAP = {
  shareMedications: 'viewMedicationList',
  shareAdherence: 'viewAdherenceReports',
  shareMissedDose: 'receiveMissedDoseNotifications',
  shareSafetyAlerts: 'viewSafetyAlerts',
};

/**
 * Enforces that an authenticated CAREGIVER has accepted access, an active relationship,
 * and the specific consent permission for the requested patientId.
 */
export const requireCaregiverPermission = (permissionKey) => async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (String(req.user.role).toLowerCase() !== ROLES.CAREGIVER) {
      return deny(res, 'Only caregivers can access this resource');
    }

    const patientId = req.params?.patientId || req.query?.patientId;
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ success: false, message: 'Valid patientId is required' });
    }

    const caregiver = await Caregiver.findOne({
      patientId,
      caregiverUserId: req.user._id,
      invitationStatus: 'accepted',
    });

    if (!caregiver || caregiver.active === false) {
      return deny(res, 'Access denied: no active caregiver consent for this patient');
    }

    if (permissionKey) {
      const canonicalKey = LEGACY_PERMISSION_MAP[permissionKey] || permissionKey;
      const granted =
        caregiver.permissions?.[canonicalKey] === true ||
        caregiver.permissions?.[permissionKey] === true;
      if (!granted) {
        return deny(res, `Access denied: patient has not granted ${permissionKey} permission`);
      }
    }

    req.caregiverAccess = caregiver;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Enforces that an authenticated CLINICIAN has a verified professional account
 * AND has been explicitly authorized by the target patient.
 */
export const requireClinicianAccess = async (req, res, next) => {
  try {
    if (!req.user) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    if (String(req.user.role).toLowerCase() !== ROLES.CLINICIAN) {
      return deny(res, 'Only clinicians can access this resource');
    }

    if (req.user.clinicianVerification?.status !== 'verified') {
      return deny(res, 'Clinician professional account is not verified');
    }

    const patientId = req.params?.patientId || req.query?.patientId;
    if (!patientId || !mongoose.Types.ObjectId.isValid(patientId)) {
      return res.status(400).json({ success: false, message: 'Valid patientId is required' });
    }

    const profile = await PatientProfile.findById(patientId);
    if (!profile) {
      return res.status(404).json({ success: false, message: 'Patient profile not found' });
    }

    const isAuthorized = (profile.authorizedClinicians || []).some(
      (entry) =>
        String(entry.clinicianUserId) === String(req.user._id) &&
        entry.status === 'active'
    );

    if (!isAuthorized) {
      return deny(res, 'Access denied: patient has not authorized this clinician');
    }

    req.patientProfile = profile;
    return next();
  } catch (error) {
    return next(error);
  }
};

/**
 * Enforces ADMIN role and records an audit log entry for privileged operations.
 * Admins do not gain unrestricted access to patient medical records by default.
 */
export const requireAdmin = async (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }

  if (String(req.user.role).toLowerCase() !== ROLES.ADMIN) {
    return deny(res, 'Admin privileges required');
  }

  await logAuditEvent({
    actorId: req.user._id,
    action: `ADMIN_${req.method}_${req.baseUrl || ''}${req.path || ''}`.toUpperCase(),
    resourceType: 'AdminOperation',
    resourceId: req.params?.id && mongoose.Types.ObjectId.isValid(req.params.id)
      ? req.params.id
      : null,
    metadata: {
      method: req.method,
      originalUrl: req.originalUrl,
    },
  });

  return next();
};
