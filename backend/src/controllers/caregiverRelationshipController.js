import * as relationshipService from '../services/notifications/caregiverRelationshipService.js';

export const invite = async (req, res, next) => {
  try {
    const relationship = await relationshipService.inviteCaregiver({
      patientProfile: req.patientProfile,
      actorUser: req.user,
      payload: req.body,
    });
    return res.status(201).json({
      success: true,
      message: 'Caregiver invitation sent.',
      data: { relationship },
    });
  } catch (error) {
    return next(error);
  }
};

export const getInvitations = async (req, res, next) => {
  try {
    const role = String(req.user.role || '').toLowerCase();
    const invitations =
      role === 'patient'
        ? await relationshipService.listPatientInvitations(req.patientProfile._id)
        : await relationshipService.listCaregiverInvitations(req.user);

    return res.status(200).json({
      success: true,
      data: { invitations },
    });
  } catch (error) {
    return next(error);
  }
};

export const acceptInvitation = async (req, res, next) => {
  try {
    const relationship = await relationshipService.acceptInvitation(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      message: 'Caregiver invitation accepted.',
      data: { relationship },
    });
  } catch (error) {
    return next(error);
  }
};

export const rejectInvitation = async (req, res, next) => {
  try {
    const relationship = await relationshipService.rejectInvitation(req.params.id, req.user);
    return res.status(200).json({
      success: true,
      message: 'Caregiver invitation rejected.',
      data: { relationship },
    });
  } catch (error) {
    return next(error);
  }
};

export const getConnectedPatients = async (req, res, next) => {
  try {
    const patients = await relationshipService.listConnectedPatients(req.user);
    return res.status(200).json({
      success: true,
      data: { patients },
    });
  } catch (error) {
    return next(error);
  }
};

export const updatePermissions = async (req, res, next) => {
  try {
    const relationship = await relationshipService.updateRelationshipPermissions({
      relationshipId: req.params.id,
      patientProfile: req.patientProfile,
      actorUserId: req.user._id,
      payload: req.body,
    });
    return res.status(200).json({
      success: true,
      message: 'Caregiver permissions updated.',
      data: { relationship },
    });
  } catch (error) {
    return next(error);
  }
};

export const revokeOrDisconnect = async (req, res, next) => {
  try {
    const relationship = await relationshipService.revokeOrDisconnectRelationship({
      relationshipId: req.params.id,
      actorUser: req.user,
    });
    return res.status(200).json({
      success: true,
      message:
        req.user.role === 'patient'
          ? 'Caregiver access revoked.'
          : 'Disconnected from patient.',
      data: { relationship },
    });
  } catch (error) {
    return next(error);
  }
};
