import * as portalService from '../services/notifications/caregiverPortalService.js';

export const getDashboard = async (req, res, next) => {
  try {
    const summary = await portalService.getDashboardSummary(req.user._id);
    return res.status(200).json({ success: true, data: summary });
  } catch (error) {
    return next(error);
  }
};

export const getPatientOverview = async (req, res, next) => {
  try {
    const overview = await portalService.getConnectedPatientOverview(req.caregiverAccess);
    return res.status(200).json({ success: true, data: overview });
  } catch (error) {
    return next(error);
  }
};

export const getPatientMedications = async (req, res, next) => {
  try {
    const result = await portalService.getPatientMedicationsForCaregiver(
      req.caregiverAccess.patientId,
      { page: req.query.page, limit: req.query.limit }
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getPatientDoses = async (req, res, next) => {
  try {
    const result = await portalService.getPatientDosesForCaregiver(
      req.caregiverAccess.patientId,
      { date: req.query.date, page: req.query.page, limit: req.query.limit }
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getPatientSafetyAlerts = async (req, res, next) => {
  try {
    const result = await portalService.getPatientSafetyAlertsForCaregiver(
      req.caregiverAccess.patientId,
      { page: req.query.page, limit: req.query.limit }
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getPatientAdherence = async (req, res, next) => {
  try {
    const result = await portalService.getPatientAdherenceForCaregiver(
      req.caregiverAccess.patientId
    );
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const result = await portalService.listCaregiverNotifications(req.user._id, {
      page: req.query.page,
      limit: req.query.limit,
    });
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const readNotification = async (req, res, next) => {
  try {
    const result = await portalService.markNotificationRead(req.params.id, req.user._id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};
