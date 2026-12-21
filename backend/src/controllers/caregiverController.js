import * as caregiverService from '../services/notifications/caregiverService.js';

export const getCaregiver = async (req, res, next) => {
  try {
    const result = await caregiverService.getCaregiverState(req.patientProfile._id);
    return res.status(200).json({ success: true, data: result });
  } catch (error) {
    return next(error);
  }
};

export const upsertCaregiver = async (req, res, next) => {
  try {
    const caregiver = await caregiverService.upsertCaregiver(
      req.patientProfile._id,
      req.user._id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Caregiver saved successfully.',
      data: { caregiver },
    });
  } catch (error) {
    return next(error);
  }
};

export const toggleCaregiver = async (req, res, next) => {
  try {
    const caregiver = await caregiverService.toggleCaregiverAccess(
      req.patientProfile._id,
      req.user._id
    );
    return res.status(200).json({
      success: true,
      message: caregiver.enabled ? 'Caregiver access enabled.' : 'Caregiver access paused.',
      data: { caregiver },
    });
  } catch (error) {
    return next(error);
  }
};

export const deleteCaregiver = async (req, res, next) => {
  try {
    const result = await caregiverService.removeCaregiver(
      req.patientProfile._id,
      req.user._id
    );
    return res.status(200).json({
      success: true,
      message: 'Caregiver removed.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};

export const simulateMissedCheckIn = async (req, res, next) => {
  try {
    const result = await caregiverService.recordMissedDoseCheckIn(
      req.patientProfile._id,
      req.user._id,
      req.body
    );
    return res.status(200).json({
      success: true,
      message: 'Care Circle check-in recorded.',
      data: result,
    });
  } catch (error) {
    return next(error);
  }
};
